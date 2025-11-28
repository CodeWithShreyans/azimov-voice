"use client"

import {
    Conversation,
    ConversationContent,
    ConversationEmptyState,
} from "@/components/ai-elements/conversation"
import {
    Message,
    MessageContent,
    MessageAttachment,
    MessageAttachments,
} from "@/components/ai-elements/message"
import {
    Tool,
    ToolContent,
    ToolHeader,
    ToolInput,
    ToolOutput,
} from "@/components/ai-elements/tool"
import { TypingIndicator } from "@/components/typing-indicator"
import type { RealtimeItem } from "@openai/agents/realtime"
import type {
    MessageTimestamps,
    SubmittedImages,
} from "@/hooks/use-voice-session"
import type { ToolUIPart } from "ai"

type MessageItem = Extract<RealtimeItem, { type: "message" }>
type FunctionCallItem = Extract<RealtimeItem, { type: "function_call" }>

type DisplayItem =
    | { kind: "message"; item: MessageItem; text: string }
    | { kind: "function_call"; item: FunctionCallItem }

type ChatTranscriptProps = {
    history: RealtimeItem[]
    timestamps?: MessageTimestamps
    submittedImages?: SubmittedImages
    isUserTurn?: boolean
    isAgentTurn?: boolean
}

// Map realtime function_call status to ToolUIPart state
const mapStatusToState = (
    status: FunctionCallItem["status"],
): ToolUIPart["state"] => {
    switch (status) {
        case "in_progress":
            return "input-available" // Shows "Running" with animated clock
        case "completed":
            return "output-available" // Shows "Completed" with green check
        case "incomplete":
            return "output-error" // Shows "Error"
        default:
            return "input-available"
    }
}

// Parse JSON arguments string safely
const parseArguments = (args: string): unknown => {
    try {
        return JSON.parse(args)
    } catch {
        return { raw: args }
    }
}

export function ChatTranscript({
    history,
    timestamps = {},
    submittedImages = {},
    isUserTurn = false,
    isAgentTurn = false,
}: ChatTranscriptProps) {
    // Build display items preserving order from history
    const displayItems: DisplayItem[] = []

    for (const item of history) {
        if (item.type === "message") {
            // Skip system messages
            if (item.role === "system") continue

            // Extract text from message content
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
            // Only include messages with text content
            if (text.trim().length > 0) {
                displayItems.push({ kind: "message", item, text })
            }
        } else if (item.type === "function_call") {
            displayItems.push({ kind: "function_call", item })
        }
    }

    // Helper to get images for a user message (images submitted right before this message)
    const getImagesForMessage = (messageIndex: number): string[] => {
        if (messageIndex <= 0) return []

        // Look for the previous message item
        for (let i = messageIndex - 1; i >= 0; i--) {
            const prevItem = displayItems[i]
            if (prevItem?.kind === "message") {
                return submittedImages[prevItem.item.itemId] || []
            }
        }
        return []
    }

    // For latency calculation, get messages only
    const messagesWithText = displayItems
        .filter(
            (d): d is Extract<DisplayItem, { kind: "message" }> =>
                d.kind === "message",
        )
        .map((d) => d.item)

    const showTypingIndicator = isUserTurn || isAgentTurn

    return (
        <Conversation className="h-full">
            <ConversationContent>
                {displayItems.length === 0 && !showTypingIndicator ? (
                    <ConversationEmptyState
                        title="No messages yet"
                        description="Start a conversation to see messages here"
                    />
                ) : (
                    <>
                        {displayItems.map((displayItem, index) => {
                            if (displayItem.kind === "function_call") {
                                const { item } = displayItem
                                const state = mapStatusToState(item.status)
                                const parsedArgs = parseArguments(
                                    item.arguments,
                                )

                                return (
                                    <div
                                        key={item.itemId}
                                        className="px-4 py-2"
                                    >
                                        <Tool
                                            defaultOpen={
                                                item.status === "in_progress"
                                            }
                                        >
                                            <ToolHeader
                                                title={item.name}
                                                type="tool-invocation"
                                                state={state}
                                            />
                                            <ToolContent>
                                                <ToolInput input={parsedArgs} />
                                                <ToolOutput
                                                    output={item.output}
                                                    errorText={
                                                        item.status ===
                                                        "incomplete"
                                                            ? "Function call incomplete"
                                                            : undefined
                                                    }
                                                />
                                            </ToolContent>
                                        </Tool>
                                    </div>
                                )
                            }

                            // Message item
                            const { item, text } = displayItem
                            const role =
                                item.role === "user" ? "user" : "assistant"

                            // Get images for user messages
                            const messageImages =
                                role === "user"
                                    ? getImagesForMessage(index)
                                    : []

                            // Calculate latency for assistant messages
                            let latency: number | null = null
                            if (role === "assistant") {
                                const messageIndex = messagesWithText.findIndex(
                                    (m) => m.itemId === item.itemId,
                                )
                                const prevUserMessage = messagesWithText
                                    .slice(0, messageIndex)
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
                                    {messageImages.length > 0 && (
                                        <MessageAttachments>
                                            {messageImages.map((url, i) => (
                                                <MessageAttachment
                                                    key={`${item.itemId}-img-${i}`}
                                                    data={{
                                                        type: "file",
                                                        url,
                                                        mediaType: "image/*",
                                                    }}
                                                />
                                            ))}
                                        </MessageAttachments>
                                    )}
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
