"use client"

import { cn } from "@/lib/utils"

type VoiceOrbProps = {
    isAgentTurn: boolean
    onClick: () => void
    className?: string
}

export function VoiceOrb({ isAgentTurn, onClick, className }: VoiceOrbProps) {
    return (
        <button
            type="button"
            onClick={onClick}
            className={cn(
                "group relative flex size-32 items-center justify-center focus-visible:outline-none",
                className,
            )}
            aria-label="End call"
        >
            {/* Outermost glow ring */}
            <div
                className={cn(
                    "absolute inset-0 rounded-full transition-all duration-700",
                    isAgentTurn
                        ? "bg-linear-to-r from-violet-500/20 via-fuchsia-500/20 to-violet-500/20 animate-[spin_8s_linear_infinite]"
                        : "bg-linear-to-r from-emerald-500/15 via-cyan-500/15 to-emerald-500/15 animate-[spin_12s_linear_infinite]",
                )}
                style={{
                    filter: "blur(20px)",
                }}
            />

            {/* Pulsing outer rings */}
            <div
                className={cn(
                    "absolute size-28 rounded-full border-2 transition-all duration-500",
                    isAgentTurn
                        ? "border-violet-400/40 animate-[voice-ring_1.5s_ease-out_infinite]"
                        : "border-emerald-400/30 animate-[voice-ring_3s_ease-out_infinite]",
                )}
            />
            <div
                className={cn(
                    "absolute size-28 rounded-full border-2 transition-all duration-500",
                    isAgentTurn
                        ? "border-fuchsia-400/30 animate-[voice-ring_1.5s_ease-out_infinite_0.5s]"
                        : "border-cyan-400/20 animate-[voice-ring_3s_ease-out_infinite_1s]",
                )}
            />
            <div
                className={cn(
                    "absolute size-28 rounded-full border transition-all duration-500",
                    isAgentTurn
                        ? "border-violet-300/20 animate-[voice-ring_1.5s_ease-out_infinite_1s]"
                        : "border-emerald-300/15 animate-[voice-ring_3s_ease-out_infinite_2s]",
                )}
            />

            {/* Middle glowing layer */}
            <div
                className={cn(
                    "absolute size-24 rounded-full transition-all duration-500",
                    isAgentTurn
                        ? "bg-linear-to-br from-violet-500/30 via-fuchsia-500/40 to-purple-600/30 animate-[voice-breathe_0.8s_ease-in-out_infinite]"
                        : "bg-linear-to-br from-emerald-500/20 via-cyan-500/25 to-teal-600/20 animate-[voice-breathe_4s_ease-in-out_infinite]",
                )}
                style={{
                    filter: "blur(8px)",
                }}
            />

            {/* Inner orb core */}
            <div
                className={cn(
                    "absolute size-20 rounded-full shadow-lg transition-all duration-500",
                    isAgentTurn
                        ? "bg-linear-to-br from-violet-400 via-fuchsia-500 to-purple-600 shadow-violet-500/50"
                        : "bg-linear-to-br from-emerald-400 via-cyan-500 to-teal-600 shadow-emerald-500/40",
                )}
            />

            {/* Core highlight */}
            <div
                className={cn(
                    "absolute size-16 rounded-full transition-all duration-500",
                    isAgentTurn
                        ? "bg-linear-to-br from-white/30 via-violet-200/20 to-transparent"
                        : "bg-linear-to-br from-white/25 via-emerald-200/15 to-transparent",
                )}
            />

            {/* Center dot - breathing effect */}
            <div
                className={cn(
                    "absolute size-4 rounded-full transition-all duration-300",
                    isAgentTurn
                        ? "bg-white/90 animate-[voice-core_0.6s_ease-in-out_infinite] shadow-[0_0_20px_rgba(255,255,255,0.8)]"
                        : "bg-white/70 animate-[voice-core_2s_ease-in-out_infinite] shadow-[0_0_10px_rgba(255,255,255,0.5)]",
                )}
            />

            {/* Sound wave lines when speaking */}
            {isAgentTurn && (
                <>
                    <div className="absolute left-1/2 top-1/2 h-8 w-0.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/60 animate-[voice-wave_0.4s_ease-in-out_infinite] origin-center" />
                    <div className="absolute left-1/2 top-1/2 h-6 w-0.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/40 animate-[voice-wave_0.4s_ease-in-out_infinite_0.1s] origin-center" />
                    <div className="absolute left-1/2 top-1/2 h-6 w-0.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/40 animate-[voice-wave_0.4s_ease-in-out_infinite_0.2s] origin-center" />
                </>
            )}

            {/* Hover effect overlay */}
            <div className="absolute inset-0 rounded-full bg-white/0 transition-all duration-300 group-hover:bg-white/5 group-active:bg-white/10" />
        </button>
    )
}
