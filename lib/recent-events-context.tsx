"use client"

import { createContext, useContext } from "react"

type RecentEventsContextType = {
    recentEvents: string | null
}

const RecentEventsContext = createContext<RecentEventsContextType | undefined>(
    undefined,
)

export function RecentEventsProvider({
    children,
    recentEvents,
}: {
    children: React.ReactNode
    recentEvents: string | null
}) {
    return (
        <RecentEventsContext.Provider value={{ recentEvents }}>
            {children}
        </RecentEventsContext.Provider>
    )
}

export function useRecentEvents() {
    const context = useContext(RecentEventsContext)
    if (context === undefined) {
        throw new Error(
            "useRecentEvents must be used within a RecentEventsProvider",
        )
    }
    return context
}
