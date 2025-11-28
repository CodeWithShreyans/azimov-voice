"use server"

import { z } from "zod"

const ExaSearchResponseSchema = z.object({
    requestId: z.string().optional(),
    context: z.string().optional(),
    results: z.array(z.any()).optional(),
    costDollars: z.any().optional(),
})

export async function getEphemeralKey() {
    const sessionConfig = {
        session: {
            type: "realtime",
            model: "gpt-realtime",
            audio: {
                output: { voice: "marin" },
            },
        },
    }

    const response = await fetch(
        "https://api.openai.com/v1/realtime/client_secrets",
        {
            method: "POST",
            headers: {
                Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
                "Content-Type": "application/json",
            },
            body: JSON.stringify(sessionConfig),
        },
    )

    if (!response.ok) {
        throw new Error("Failed to get ephemeral key", { cause: response })
    }

    const data = await response.json()
    return data
}

export async function searchWebWithExa({
    query,
    country,
}: {
    query: string
    country: string | null
}) {
    const exaApiKey = process.env.EXA_API_KEY
    if (!exaApiKey) {
        throw new Error("EXA_API_KEY environment variable is not set")
    }

    // Use /search endpoint with contents parameter to get search results and content in one call
    const searchResponse = await fetch("https://api.exa.ai/search", {
        method: "POST",
        headers: {
            "x-api-key": exaApiKey,
            "Content-Type": "application/json",
        },
        body: JSON.stringify({
            query: query,
            context: {
                maxCharacters: 20000,
            },
            contents: {
                context: {
                    maxCharacters: 20000,
                },
            },
            userLocation: country ?? undefined,
        }),
    })

    if (!searchResponse.ok) {
        const errorText = await searchResponse.text()
        throw new Error(
            `Exa search API error: ${searchResponse.status} ${errorText}`,
        )
    }

    const rawData = await searchResponse.json()
    console.log(rawData)
    const searchData = ExaSearchResponseSchema.parse(rawData)

    return searchData.context || "No results found."
}
