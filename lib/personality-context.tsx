"use client"

import { createContext, useContext } from "react"

type PersonalityContextType = {
    personality: { prompt: string; sex: string } | null
}

const PersonalityContext = createContext<PersonalityContextType | undefined>(
    undefined,
)

export function PersonalityProvider({
    children,
    personality,
}: {
    children: React.ReactNode
    personality: { prompt: string; sex: string } | null
}) {
    return (
        <PersonalityContext.Provider value={{ personality }}>
            {children}
        </PersonalityContext.Provider>
    )
}

export function usePersonality() {
    const context = useContext(PersonalityContext)
    if (context === undefined) {
        throw new Error(
            "usePersonality must be used within a PersonalityProvider",
        )
    }
    return context
}
