"use client"

import { createVoiceAgent, pickVoiceForPersonality } from "@/lib/agent"
import { getEphemeralKey } from "@/lib/actions"
import { useLocation } from "@/lib/location-context"
import { useRecentEvents } from "@/lib/recent-events-context"
import { usePersonality } from "@/lib/personality-context"
import { sessionConfig, IDLE_TIMEOUT_MS } from "@/lib/session-config"
import {
    sendStartConversation,
    sendIdleEngagementPrompt,
    deriveTurnState,
    getLastMessageId,
} from "@/lib/session-events"
import { OpenAIRealtimeWebRTC, RealtimeSession } from "@openai/agents/realtime"
import { useEffect, useRef, useState, useMemo, useCallback } from "react"
import type { RealtimeItem } from "@openai/agents/realtime"

type SessionState = "idle" | "connecting" | "connected" | "paused" | "error"

export type MessageTimestamps = Record<string, number>
export type SubmittedImages = Record<string, string[]>

// class CustomOpenAIRealtimeWebRTC extends OpenAIRealtimeWebRTC {
//     override async mute(muted: boolean) {
//         if (this.connectionState.peerConnection) {
//             const peerConnection = this.connectionState.peerConnection
//             if (muted) {
//                 peerConnection.getSenders().forEach((sender) => {
//                     if (sender.track) {
//                         sender.track.stop()
//                     }
//                 })
//             } else {
//                 const stream = await navigator.mediaDevices.getUserMedia({
//                     audio: true,
//                 })
//                 peerConnection.addTrack(stream.getAudioTracks()[0]!)
//             }
//         }
//     }
// }

export function useVoiceSession() {
    const [state, setState] = useState<SessionState>("idle")
    const [history, setHistory] = useState<RealtimeItem[]>([])
    const [timestamps, setTimestamps] = useState<MessageTimestamps>({})
    const [submittedImages, setSubmittedImages] = useState<SubmittedImages>({})

    const sessionRef = useRef<RealtimeSession | null>(null)
    const idleTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)
    const stateRef = useRef<SessionState>(state)
    const audioElementRef = useRef<HTMLAudioElement | null>(null)

    stateRef.current = state

    const { city, country } = useLocation()
    const { recentEvents } = useRecentEvents()
    const { personality } = usePersonality()

    const voice = useMemo(
        () => pickVoiceForPersonality(personality),
        [personality],
    )

    const clearIdleTimeout = useCallback(() => {
        if (idleTimeoutRef.current) {
            clearTimeout(idleTimeoutRef.current)
            idleTimeoutRef.current = null
        }
    }, [])

    const startIdleTimeout = useCallback(() => {
        clearIdleTimeout()
        idleTimeoutRef.current = setTimeout(() => {
            if (sessionRef.current && stateRef.current === "connected") {
                console.log("User idle, prompting engagement")
                sendIdleEngagementPrompt(sessionRef.current)
            }
        }, IDLE_TIMEOUT_MS)
    }, [clearIdleTimeout])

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

    const connect = useCallback(async () => {
        try {
            setState("connecting")

            const data = await getEphemeralKey()
            const ephemeralKey = data.value

            const voiceAgent = createVoiceAgent(
                city,
                country,
                recentEvents,
                personality,
                voice,
            )

            const audioElement = document.createElement("audio")
            audioElementRef.current = audioElement

            const transport = new OpenAIRealtimeWebRTC({
                apiKey: ephemeralKey,
                audioElement,
            })

            const session = new RealtimeSession(voiceAgent, {
                transport,
                historyStoreAudio: true,
                config: sessionConfig,
            })

            session.transport.on("response.done", () => {
                console.log("response done")
                startIdleTimeout()
            })

            session.transport.on("input_audio_buffer.speech_started", () => {
                console.log("speech started")
                clearIdleTimeout()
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

            sendStartConversation(session)

            sessionRef.current = session
            setState("connected")
            setHistory([...session.history])
        } catch (error) {
            console.error("Failed to connect:", error)
            setState("error")
        }
    }, [
        city,
        country,
        recentEvents,
        personality,
        voice,
        startIdleTimeout,
        clearIdleTimeout,
        updateTimestamps,
    ])

    const pause = useCallback(() => {
        if (sessionRef.current) {
            sessionRef.current.mute(true)
            setState("paused")
        }
    }, [])

    const resume = useCallback(() => {
        if (sessionRef.current) {
            sessionRef.current.mute(false)
            setState("connected")
        }
    }, [])

    const newChat = useCallback(async () => {
        clearIdleTimeout()
        if (sessionRef.current) {
            sessionRef.current.close()
            sessionRef.current = null
        }
        setHistory([])
        setTimestamps({})
        await connect()
    }, [clearIdleTimeout, connect])

    const clear = useCallback(() => {
        clearIdleTimeout()
        if (sessionRef.current) {
            sessionRef.current.close()
            sessionRef.current = null
        }
        setHistory([])
        setTimestamps({})
        setSubmittedImages({})
        setState("idle")
    }, [clearIdleTimeout])

    const interrupt = useCallback(() => {
        sessionRef.current?.interrupt()
    }, [])

    const sendMessage = useCallback((text: string) => {
        sessionRef.current?.sendMessage(text)
    }, [])

    const addImage = useCallback(
        (imageDataUrl: string, triggerResponse = true) => {
            sessionRef.current?.addImage(imageDataUrl, { triggerResponse })
        },
        [],
    )

    const storeSubmittedImages = useCallback(
        (imageUrls: string[]) => {
            const lastId = getLastMessageId(history)
            if (lastId && imageUrls.length > 0) {
                setSubmittedImages((prev) => ({
                    ...prev,
                    [lastId]: [...(prev[lastId] || []), ...imageUrls],
                }))
            }
        },
        [history],
    )

    // Cleanup on unmount
    useEffect(() => {
        return () => {
            clearIdleTimeout()
            sessionRef.current?.close()
        }
    }, [clearIdleTimeout])

    // Derived state
    const isConnected = state === "connected"
    const isPaused = state === "paused"
    const { isUserTurn, isAgentTurn } = deriveTurnState(history, isConnected)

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
