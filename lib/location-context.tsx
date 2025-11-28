"use client"

import { createContext, useContext } from "react"

type LocationContextType = {
    city: string | null
    country: string | null
}

const LocationContext = createContext<LocationContextType | undefined>(
    undefined,
)

export function LocationProvider({
    children,
    city,
    country,
}: {
    children: React.ReactNode
    city: string | null
    country: string | null
}) {
    return (
        <LocationContext.Provider value={{ city, country }}>
            {children}
        </LocationContext.Provider>
    )
}

export function useLocation() {
    const context = useContext(LocationContext)
    if (context === undefined) {
        throw new Error("useLocation must be used within a LocationProvider")
    }
    return context
}
