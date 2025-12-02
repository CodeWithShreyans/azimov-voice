import type { RealtimeSessionConfig } from "@openai/agents/realtime"

export const IDLE_TIMEOUT_MS = 60 * 1000

export const sessionConfig: Partial<RealtimeSessionConfig> = {
    audio: {
        input: {
            format: "pcm16",
            noiseReduction: {
                type: "near_field",
            },
            transcription: {
                model: "whisper-1",
            },
            turnDetection: {
                type: "semantic_vad",
                createResponse: true,
                interruptResponse: true,
                eagerness: "medium",
            },
        },
        output: {
            format: "pcm16",
        },
    },
} as const
