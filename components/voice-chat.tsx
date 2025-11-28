"use client"

import { ChatTranscript } from "@/components/chat-transcript"
import { VoiceControls } from "@/components/voice-controls"
import { useVoiceSession } from "@/hooks/use-voice-session"
import {
    PromptInput,
    PromptInputTextarea,
    PromptInputButton,
    PromptInputSubmit,
    PromptInputAttachment,
    PromptInputProvider,
    usePromptInputAttachments,
} from "@/components/ai-elements/prompt-input"
import { InputGroupAddon } from "@/components/ui/input-group"
import { ImageIcon } from "lucide-react"

function AttachImageButton() {
    const attachments = usePromptInputAttachments()

    return (
        <PromptInputButton
            type="button"
            onClick={() => attachments.openFileDialog()}
            aria-label="Attach image"
        >
            <ImageIcon className="size-4" />
        </PromptInputButton>
    )
}

function AttachmentsPreview() {
    const attachments = usePromptInputAttachments()

    if (!attachments.files.length) {
        return null
    }

    return (
        <div className="flex flex-wrap items-center gap-2">
            {attachments.files.map((file) => (
                <PromptInputAttachment key={file.id} data={file} />
            ))}
        </div>
    )
}

export function VoiceChat() {
    const {
        state,
        history,
        timestamps,
        submittedImages,
        isAgentTurn,
        isUserTurn,
        connect,
        pause,
        resume,
        clear,
        sendMessage,
        addImage,
        storeSubmittedImages,
    } = useVoiceSession()

    const isConnected = state === "connected" || state === "paused"

    const handleSubmit = async ({
        text,
        files,
    }: {
        text: string
        files: { url?: string; mediaType?: string }[]
    }) => {
        const hasText = text.trim().length > 0
        const hasImages = files.length > 0

        if (!hasText && !hasImages) return

        // Store image URLs before sending (keyed by last message ID)
        const imageUrls = files
            .map((f) => f.url)
            .filter((url): url is string => !!url)
        if (imageUrls.length > 0) {
            storeSubmittedImages(imageUrls)
        }

        // If image is submitted along with text: call addImage first with triggerResponse=false, then sendMessage
        // If just image is submitted: call addImage with triggerResponse=true
        // If just text is submitted: call sendMessage

        if (hasImages && hasText) {
            // Send all images with triggerResponse=false, then send text
            for (const file of files) {
                if (file.url) {
                    addImage(file.url, false)
                }
            }
            sendMessage(text)
        } else if (hasImages) {
            // Send images with triggerResponse=true for the last one
            for (let i = 0; i < files.length; i++) {
                const file = files[i]
                if (file?.url) {
                    const isLast = i === files.length - 1
                    addImage(file.url, isLast)
                }
            }
        } else if (hasText) {
            sendMessage(text)
        }
    }

    return (
        <div className="flex h-screen flex-col">
            <div className="flex-1 overflow-hidden">
                <ChatTranscript
                    history={history}
                    timestamps={timestamps}
                    submittedImages={submittedImages}
                    isUserTurn={isUserTurn}
                    isAgentTurn={isAgentTurn}
                />
            </div>
            <div className="border-t bg-background p-8">
                <VoiceControls
                    state={state}
                    isAgentTurn={isAgentTurn}
                    onConnect={connect}
                    onPause={pause}
                    onResume={resume}
                    onClear={clear}
                />

                {isConnected && (
                    <PromptInputProvider>
                        <div className="mt-6 max-w-2xl mx-auto space-y-2">
                            <PromptInput
                                onSubmit={handleSubmit}
                                accept="image/*"
                                multiple
                                className="rounded-xl border bg-card shadow-sm"
                            >
                                <InputGroupAddon align="inline-start">
                                    <AttachImageButton />
                                </InputGroupAddon>
                                <PromptInputTextarea
                                    placeholder="Type a message..."
                                    className="min-h-0 py-2"
                                />
                                <InputGroupAddon align="inline-end">
                                    <PromptInputSubmit />
                                </InputGroupAddon>
                            </PromptInput>
                            <AttachmentsPreview />
                        </div>
                    </PromptInputProvider>
                )}
            </div>
        </div>
    )
}
