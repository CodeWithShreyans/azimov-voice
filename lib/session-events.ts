import type { RealtimeSession, RealtimeItem } from "@openai/agents/realtime"

/**
 * Sends a system message to prompt the session to start the conversation
 */
export function sendStartConversation(session: RealtimeSession) {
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
}

/**
 * Sends a system message to prompt engagement after user idle
 */
export function sendIdleEngagementPrompt(session: RealtimeSession) {
    session.transport.sendEvent({
        type: "conversation.item.create",
        item: {
            type: "message",
            role: "system",
            content: [
                {
                    type: "input_text",
                    text: "The user has stopped talking for a while. Try to engage them on a new topic based on recent events included in the system prompt and your knowledge of them (if any).",
                },
            ],
        },
    })
    session.transport.sendEvent({
        type: "response.create",
    })
}

/**
 * Derives turn state from the conversation history
 */
export function deriveTurnState(history: RealtimeItem[], isConnected: boolean) {
    const messages = history.filter(
        (item): item is Extract<RealtimeItem, { type: "message" }> =>
            item.type === "message",
    )
    const lastMessage = messages[messages.length - 1]

    const isUserTurn =
        isConnected &&
        !!lastMessage &&
        lastMessage.role === "assistant" &&
        lastMessage.status === "completed"

    const isAgentTurn = isConnected && !isUserTurn

    return { lastMessage, isUserTurn, isAgentTurn }
}

/**
 * Gets the last message ID from history
 */
export function getLastMessageId(history: RealtimeItem[]): string | null {
    for (let i = history.length - 1; i >= 0; i--) {
        const item = history[i]
        if (item?.type === "message") {
            return item.itemId
        }
    }
    return null
}
