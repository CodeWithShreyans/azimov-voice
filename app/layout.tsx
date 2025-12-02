import type { Metadata } from "next"
import { Geist, Geist_Mono } from "next/font/google"
import "./globals.css"
import { headers } from "next/headers"
import { LocationProvider } from "@/lib/location-context"
import { RecentEventsProvider } from "@/lib/recent-events-context"
import { PersonalityProvider } from "@/lib/personality-context"
import { searchWebWithExa } from "@/lib/actions"
import personalities from "@/lib/personalities.json"

const geistSans = Geist({
    variable: "--font-geist-sans",
    subsets: ["latin"],
})

const geistMono = Geist_Mono({
    variable: "--font-geist-mono",
    subsets: ["latin"],
})

export const metadata: Metadata = {
    title: "Azimov Voice",
    description: "Voice chat with AI using OpenAI Realtime API",
}

export default async function RootLayout({
    children,
}: Readonly<{
    children: React.ReactNode
}>) {
    const headersList = await headers()
    const country = headersList.get("x-vercel-ip-country")
    const city = headersList.get("x-vercel-ip-city")
    const recentEvents = await searchWebWithExa({
        query: "recent events",
        country: country,
    })
    const personality =
        (personalities as { prompt: string; sex: string }[])[
            Math.floor(
                Math.random() *
                    (personalities as { prompt: string; sex: string }[]).length,
            )
        ] ?? null
    return (
        <html lang="en">
            <body
                className={`${geistSans.variable} ${geistMono.variable} antialiased`}
            >
                <LocationProvider city={city} country={country}>
                    <RecentEventsProvider recentEvents={recentEvents}>
                        <PersonalityProvider personality={personality}>
                            {children}
                        </PersonalityProvider>
                    </RecentEventsProvider>
                </LocationProvider>
            </body>
        </html>
    )
}
