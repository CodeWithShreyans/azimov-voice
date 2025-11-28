"use client"

import { VoiceOrb } from "@/components/voice-orb"
import { MicIcon, PlayIcon, SquareStopIcon } from "lucide-react"
import { cn } from "@/lib/utils"

type VoiceControlsProps = {
    state: "idle" | "connecting" | "connected" | "paused" | "error"
    isAgentTurn: boolean
    onConnect: () => void
    onPause: () => void
    onResume: () => void
    onClear: () => void
}

export function VoiceControls({
    state,
    isAgentTurn,
    onConnect,
    onPause,
    onResume,
    onClear,
}: VoiceControlsProps) {
    const isConnected = state === "connected"
    const isConnecting = state === "connecting"
    const isPaused = state === "paused"

    return (
        <div className="flex items-center justify-center">
            <div className="absolute [position-anchor:--controls] right-[anchor(left)] top-[anchor(center)] [translate:0_-50%] mr-4 text-right">
                <p className="text-sm font-medium">
                    {isConnecting
                        ? "Connecting..."
                        : isConnected
                          ? isAgentTurn
                              ? "Speaking..."
                              : "Listening..."
                          : isPaused
                            ? "Paused"
                            : "Click to start"}
                </p>
                {isConnected && (
                    <p className="text-xs text-muted-foreground mt-1">
                        Tap orb to pause
                    </p>
                )}
                {isPaused && (
                    <p className="text-xs text-muted-foreground mt-1">
                        Resume to continue • Clear to end
                    </p>
                )}
            </div>
            {isConnected ? (
                <VoiceOrb
                    isAgentTurn={isAgentTurn}
                    onClick={onPause}
                    className="[anchor-name:--controls]"
                />
            ) : isPaused ? (
                <>
                    <button
                        type="button"
                        onClick={onResume}
                        className={cn(
                            "[anchor-name:--controls] relative flex size-24 items-center justify-center rounded-full transition-all",
                            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
                            "bg-primary text-primary-foreground hover:bg-primary/90",
                        )}
                        aria-label="Resume conversation"
                    >
                        <PlayIcon className="size-8 ml-1" />
                    </button>
                    <button
                        type="button"
                        onClick={onClear}
                        className={cn(
                            "absolute [position-anchor:--controls] left-[anchor(right)] top-[anchor(center)] [translate:0_-50%] ml-4",
                            "flex size-16 items-center justify-center rounded-full transition-all",
                            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
                            "bg-destructive text-primary-foreground hover:bg-destructive/90",
                        )}
                        aria-label="Clear conversation"
                    >
                        <SquareStopIcon className="size-6" />
                    </button>
                </>
            ) : (
                <button
                    type="button"
                    onClick={onConnect}
                    disabled={isConnecting}
                    className={cn(
                        "[anchor-name:--controls] relative flex size-24 items-center justify-center rounded-full transition-all",
                        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
                        "bg-primary text-primary-foreground hover:bg-primary/90",
                        isConnecting && "opacity-50 cursor-not-allowed",
                    )}
                    aria-label="Start call"
                >
                    <MicIcon className="size-8" />
                </button>
            )}
        </div>
    )
}
