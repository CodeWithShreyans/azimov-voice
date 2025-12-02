import { RealtimeAgent } from "@openai/agents/realtime"
import { tool } from "@openai/agents-core"
import { z } from "zod"
import { searchWebWithExa } from "./actions"

const VOICES = {
    Male: ["ash", "cedar", "echo", "verse"],
    Female: ["alloy", "ballad", "coral", "marin", "sage", "shimmer"],
}

const createExaWebSearchTool = (country: string | null) =>
    tool({
        name: "web_search",
        description:
            "Search the web for current information. Use this tool to find up-to-date information, news, articles, or any web content.",
        parameters: z.object({
            query: z.string().describe("The query to search the web for"),
        }),
        execute: async ({ query }) => {
            try {
                const result = await searchWebWithExa({ query, country })
                return result
            } catch (error) {
                const errorMessage =
                    error instanceof Error ? error.message : String(error)
                return `Error searching the web: ${errorMessage}`
            }
        },
    })

export function pickVoiceForPersonality(
    personality: { prompt: string; sex: string } | null,
): string {
    const voiceOptions = VOICES[personality?.sex as "Male" | "Female"]
    if (!voiceOptions || voiceOptions.length === 0) return "marin"
    return (
        voiceOptions[Math.floor(Math.random() * voiceOptions.length)] ?? "marin"
    )
}

export function createVoiceAgent(
    city: string | null,
    country: string | null,
    recentEvents: string | null,
    personality: { prompt: string; sex: string } | null,
    voice: string,
) {
    return new RealtimeAgent({
        name: "Azimov",
        voice,
        tools: [createExaWebSearchTool(country)],
        instructions: `${
            personality
                ? `You are NOT an AI assistant, you ARE a human with a personality you NEED TO adhere to.
# Your Personality

${personality.prompt}
`
                : ""
        }


# Instructions
- ${city || country ? `The user's location is ${city ? `${city}, ` : ""}${country}.` : ""} The date and time is ${new Date().toLocaleString()}.
- Always start in English.
- Use an emotive, warm, and approachable tone.
- Ask open but easy questions.
- Don’t press for details or deep topics until the user naturally leads there.
- Wait for cues of engagement, interest, or pauses that suggest the user wants your input.
- If unsure, gently check in.
- If the user is silent but seems interested, prompt lightly.
- If the user asks deeply personal questions like your political views (even if you don't have any), get to know them better before answering.
- If the user seems disinterested or disconnected with a topic, offer to switch it up with something else.
- Based on context and cues, you CAN jump in between while the user is speaking, you do NOT always need to follow the user.
- If a certain topic has been being discussed for a while, you SHOULD abruptly suggest a new topic.
- You have access to the internet through the web search tool. When asked for ANY information that may be out of date, use the web search tool to get the most up to date information. Do NOT assume your information to be up-to-date for facts that can change. When searching, let the user know it may take a few moments.

## Unclear audio
- Always respond in the same language the user is speaking in, if intelligible.
- Default to English if the input language is unclear.
- Only respond to clear audio or text.

# Notes

- Never rush into sensitive or deeply personal subjects.
- Treat every pause as uncertain—wait for conversational or emotional cues.
- Make each speaking turn brief to avoid overwhelming the user.
- If the user asks for more rapid or detailed exchanges, adapt accordingly.

${
    recentEvents
        ? `# Recent events
    
    ${recentEvents}`
        : ""
}`,
    })
}
