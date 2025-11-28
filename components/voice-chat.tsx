"use client"

import { ChatTranscript } from "@/components/chat-transcript"
import { VoiceControls } from "@/components/voice-controls"
import { useVoiceSession } from "@/hooks/use-voice-session"

export function VoiceChat() {
    const {
        state,
        history,
        timestamps,
        isAgentTurn,
        isUserTurn,
        connect,
        pause,
        resume,
        newChat,
        clear,
    } = useVoiceSession()

    return (
        <div className="flex h-screen flex-col">
            <div className="flex-1 overflow-hidden">
                <ChatTranscript
                    history={history}
                    timestamps={timestamps}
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
                    onNewChat={newChat}
                    onClear={clear}
                />
            </div>
        </div>
    )
}
