"use client";

import { cn } from "@/lib/utils";

type TypingIndicatorProps = {
    from: "user" | "assistant";
};

export function TypingIndicator({ from }: TypingIndicatorProps) {
    return (
        <div
            className={cn(
                "flex w-fit items-center gap-1 px-4 py-3 rounded-lg",
                from === "user"
                    ? "ml-auto bg-secondary"
                    : "bg-transparent"
            )}
        >
            <span
                className={cn(
                    "size-2 rounded-full animate-[typing-bounce_1.4s_ease-in-out_infinite]",
                    from === "user"
                        ? "bg-foreground/60"
                        : "bg-foreground/50"
                )}
                style={{ animationDelay: "0ms" }}
            />
            <span
                className={cn(
                    "size-2 rounded-full animate-[typing-bounce_1.4s_ease-in-out_infinite]",
                    from === "user"
                        ? "bg-foreground/60"
                        : "bg-foreground/50"
                )}
                style={{ animationDelay: "160ms" }}
            />
            <span
                className={cn(
                    "size-2 rounded-full animate-[typing-bounce_1.4s_ease-in-out_infinite]",
                    from === "user"
                        ? "bg-foreground/60"
                        : "bg-foreground/50"
                )}
                style={{ animationDelay: "320ms" }}
            />
        </div>
    );
}

