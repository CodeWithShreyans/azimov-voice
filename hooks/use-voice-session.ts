"use client"

import { createVoiceAgent } from "@/lib/agent"
import { getEphemeralKey } from "@/lib/actions"
import { useLocation } from "@/lib/location-context"
import { OpenAIRealtimeWebRTC, RealtimeSession } from "@openai/agents/realtime"
import { useEffect, useRef, useState, useMemo, useCallback } from "react"
import type { RealtimeItem } from "@openai/agents/realtime"

type SessionState = "idle" | "connecting" | "connected" | "paused" | "error"

export type MessageTimestamps = Record<string, number>

// Maps the last message ID before image submission to the submitted image URLs
export type SubmittedImages = Record<string, string[]>

export function useVoiceSession() {
    const [state, setState] = useState<SessionState>("idle")
    const [history, setHistory] = useState<RealtimeItem[]>([])
    const [timestamps, setTimestamps] = useState<MessageTimestamps>({})
    const [submittedImages, setSubmittedImages] = useState<SubmittedImages>({})
    const sessionRef = useRef<RealtimeSession | null>(null)
    const { city, country } = useLocation()

    const updateTimestamps = useCallback((newHistory: RealtimeItem[]) => {
        const now = Date.now()
        setTimestamps((prev) => {
            const updated = { ...prev }
            for (const item of newHistory) {
                if (item.type === "message" && !updated[item.itemId]) {
                    updated[item.itemId] = now
                }
                if (
                    item.type === "message" &&
                    item.role === "assistant" &&
                    item.status === "in_progress" &&
                    !updated[`${item.itemId}_started`]
                ) {
                    updated[`${item.itemId}_started`] = now
                }
            }
            return updated
        })
    }, [])

    const connect = async () => {
        try {
            setState("connecting")

            const data = await getEphemeralKey()
            const ephemeralKey = data.value

            const voiceAgent = createVoiceAgent(city, country)

            const transport = new OpenAIRealtimeWebRTC({
                apiKey: ephemeralKey,
            })

            const session = new RealtimeSession(voiceAgent, {
                transport,
                historyStoreAudio: true,
                config: {
                    audio: {
                        input: {
                            format: "pcm16",
                            noiseReduction: null,
                            transcription: {
                                model: "whisper-1",
                            },
                            turnDetection: {
                                type: "semantic_vad",
                                createResponse: true,
                                interruptResponse: true,
                                eagerness: "high",
                            },
                        },
                        output: {
                            format: "pcm16",
                            voice: "marin",
                        },
                    },
                },
            })

            session.on("tool_approval_requested", (toolName, toolInput) => {
                console.log("tool_approval_requested", toolName, toolInput)
            })

            session.on("history_updated", (newHistory) => {
                updateTimestamps(newHistory)
                setHistory(newHistory)
            })

            session.on("error", (error) => {
                console.error("Session error:", JSON.stringify(error.error))
                setState("error")
            })

            await session.connect({ apiKey: ephemeralKey })

            session.transport.sendEvent({
                type: "conversation.item.create",
                item: {
                    type: "message",
                    role: "system",
                    content: [
                        {
                            type: "input_text",
                            text: "Start the conversation",
                        },
                    ],
                },
            })

            session.transport.sendEvent({
                type: "response.create",
            })

            // transport.connectionState.peerConnection
            //     ?.getSenders()
            //     .forEach(async (sender) => {
            //         const track = sender.track
            //         if (!track) return
            //         console.log("TRACK", track?.kind, track?.id)

            //         // @ts-ignore
            //         await window.SpeechRecognition.install({
            //             langs: ["en-US"],
            //             processLocally: true,
            //         })

            //         console.log("INSTALLED")

            //         const recognition = new window.SpeechRecognition()
            //         ;(
            //             recognition as unknown as { processLocally: boolean }
            //         ).processLocally = true
            //         ;(recognition.start as (track?: MediaStreamTrack) => void)(
            //             track,
            //         )
            //         recognition.onresult = (event) => {
            //             console.log(
            //                 "TRANSCRIPT",
            //                 event.results[0]?.[0]?.transcript,
            //             )
            //         }
            //         recognition.onerror = (event) => {
            //             console.error("ERROR", event.error)
            //         }
            //         recognition.onend = () => {
            //             console.log("END")
            //         }
            //     })

            sessionRef.current = session
            setState("connected")
            setHistory([...session.history])
        } catch (error) {
            console.error("Failed to connect:", error)
            setState("error")
        }
    }

    const pause = () => {
        if (sessionRef.current) {
            sessionRef.current.mute(true)
            setState("paused")
        }
    }

    const resume = () => {
        if (sessionRef.current) {
            sessionRef.current.mute(false)
            setState("connected")
        }
    }

    const newChat = async () => {
        if (sessionRef.current) {
            sessionRef.current.close()
            sessionRef.current = null
        }
        setHistory([])
        setTimestamps({})
        await connect()
    }

    const clear = () => {
        if (sessionRef.current) {
            sessionRef.current.close()
            sessionRef.current = null
        }
        setHistory([])
        setTimestamps({})
        setSubmittedImages({})
        setState("idle")
    }

    const interrupt = () => {
        if (sessionRef.current) {
            sessionRef.current.interrupt()
        }
    }

    const sendMessage = (text: string) => {
        if (sessionRef.current) {
            sessionRef.current.sendMessage(text)
        }
    }

    const addImage = (imageDataUrl: string, triggerResponse = true) => {
        if (sessionRef.current) {
            sessionRef.current.addImage(imageDataUrl, { triggerResponse })
        }
    }

    const getLastMessageId = useCallback(() => {
        // Find the last message in history
        for (let i = history.length - 1; i >= 0; i--) {
            const item = history[i]
            if (item?.type === "message") {
                return item.itemId
            }
        }
        return null
    }, [history])

    const storeSubmittedImages = useCallback(
        (imageUrls: string[]) => {
            const lastMessageId = getLastMessageId()
            if (lastMessageId && imageUrls.length > 0) {
                setSubmittedImages((prev) => ({
                    ...prev,
                    [lastMessageId]: [
                        ...(prev[lastMessageId] || []),
                        ...imageUrls,
                    ],
                }))
            }
        },
        [getLastMessageId],
    )

    // Cleanup on unmount
    useEffect(() => {
        return () => {
            if (sessionRef.current) {
                sessionRef.current.close()
            }
        }
    }, [])

    // Derive turn states from history
    const isConnected = state === "connected"
    const isPaused = state === "paused"

    // Get the last message from history
    const lastMessage = useMemo(() => {
        const messages = history.filter(
            (item): item is Extract<RealtimeItem, { type: "message" }> =>
                item.type === "message",
        )
        return messages[messages.length - 1]
    }, [history])

    // User turn: history empty OR last message is from assistant
    // Agent turn: last message is from user
    const isUserTurn =
        isConnected &&
        lastMessage &&
        lastMessage.role === "assistant" &&
        lastMessage.status === "completed"
    const isAgentTurn = isConnected && !isUserTurn

    console.log(history)

    return {
        state,
        history,
        timestamps,
        submittedImages,
        isAgentTurn,
        isUserTurn,
        isPaused,
        connect,
        pause,
        resume,
        newChat,
        clear,
        interrupt,
        sendMessage,
        addImage,
        storeSubmittedImages,
    }
}
