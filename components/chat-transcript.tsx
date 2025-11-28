"use client"

import {
    Conversation,
    ConversationContent,
    ConversationEmptyState,
} from "@/components/ai-elements/conversation"
import { Message, MessageContent } from "@/components/ai-elements/message"
import { TypingIndicator } from "@/components/typing-indicator"
import type { RealtimeItem } from "@openai/agents/realtime"
import type { MessageTimestamps } from "@/hooks/use-voice-session"

type ChatTranscriptProps = {
    history: RealtimeItem[]
    timestamps?: MessageTimestamps
    isUserTurn?: boolean
    isAgentTurn?: boolean
}

export function ChatTranscript({
    history,
    timestamps = {},
    isUserTurn = false,
    isAgentTurn = false,
}: ChatTranscriptProps) {
    const messages = history.filter(
        (item): item is Extract<RealtimeItem, { type: "message" }> =>
            item.type === "message",
    )

    // Filter out messages without text content
    const messagesWithText = messages.filter((item) => {
        let text = ""
        for (const c of item.content || []) {
            if (c.type === "input_text" || c.type === "output_text") {
                text += c.text
            } else if (c.type === "input_audio" && c.transcript) {
                text += c.transcript
            } else if (c.type === "output_audio" && c.transcript) {
                text += c.transcript
            }
        }
        return text.trim().length > 0
    })

    const showTypingIndicator = isUserTurn || isAgentTurn

    return (
        <Conversation className="h-full">
            <ConversationContent>
                {messagesWithText.length === 0 && !showTypingIndicator ? (
                    <ConversationEmptyState
                        title="No messages yet"
                        description="Start a conversation to see messages here"
                    />
                ) : (
                    <>
                        {messagesWithText.map((item, index) => {
                            const role =
                                item.role === "user" ? "user" : "assistant"

                            // Extract text from content
                            let text = ""
                            for (const c of item.content || []) {
                                if (
                                    c.type === "input_text" ||
                                    c.type === "output_text"
                                ) {
                                    text += c.text
                                } else if (
                                    c.type === "input_audio" &&
                                    c.transcript
                                ) {
                                    text += c.transcript
                                } else if (
                                    c.type === "output_audio" &&
                                    c.transcript
                                ) {
                                    text += c.transcript
                                }
                            }

                            // Calculate latency for assistant messages (time until response started)
                            let latency: number | null = null
                            if (role === "assistant") {
                                // Find the preceding user message
                                const prevUserMessage = messagesWithText
                                    .slice(0, index)
                                    .reverse()
                                    .find((m) => m.role === "user")

                                if (prevUserMessage) {
                                    const userTimestamp =
                                        timestamps[prevUserMessage.itemId]
                                    const assistantStarted =
                                        timestamps[`${item.itemId}_started`]

                                    if (userTimestamp && assistantStarted) {
                                        latency =
                                            assistantStarted - userTimestamp
                                    }
                                }
                            }

                            return (
                                <Message key={item.itemId} from={role}>
                                    <span
                                        className={`text-xs font-medium text-muted-foreground mb-1 block ${role === "user" ? "text-right" : ""}`}
                                    >
                                        {role === "user" ? "You" : "Assistant"}
                                    </span>
                                    <MessageContent>{text}</MessageContent>
                                    {latency !== null && (
                                        <span className="text-[10px] text-muted-foreground/60 mt-1 block">
                                            Latency: {latency} ms
                                        </span>
                                    )}
                                </Message>
                            )
                        })}
                        {isUserTurn && (
                            <Message key="typing-user" from="user">
                                <span className="text-xs font-medium text-muted-foreground mb-1 block text-right">
                                    You
                                </span>
                                <TypingIndicator from="user" />
                            </Message>
                        )}
                        {isAgentTurn && (
                            <Message key="typing-assistant" from="assistant">
                                <span className="text-xs font-medium text-muted-foreground mb-1 block">
                                    Assistant
                                </span>
                                <TypingIndicator from="assistant" />
                            </Message>
                        )}
                    </>
                )}
            </ConversationContent>
        </Conversation>
    )
}
