/**
 * On-device speech recognition using the Web Speech API
 *
 * Note: The Web Speech API doesn't accept MediaStream input directly.
 * It uses the system's default microphone. The mediaStream parameter
 * is provided for API compatibility and future extensibility.
 *
 * @see https://developer.mozilla.org/en-US/docs/Web/API/Web_Speech_API/Using_the_Web_Speech_API#on-device_speech_recognition
 */

// Extend Window interface for webkit prefix and experimental features
interface WebkitWindow extends Window {
    webkitSpeechRecognition?: typeof SpeechRecognition
    SpeechRecognitionPhrase?: new (phrase: string, boost: number) => unknown
}

// Extended SpeechRecognition with experimental on-device features
interface ExtendedSpeechRecognition extends SpeechRecognition {
    processLocally?: boolean
    phrases?: unknown[]
}

interface ExtendedSpeechRecognitionStatic {
    new (): ExtendedSpeechRecognition
    available?: (options: {
        langs: string[]
        processLocally: boolean
    }) => Promise<string>
    install?: (options: {
        langs: string[]
        processLocally: boolean
    }) => Promise<boolean>
}

// Browser compatibility: handle webkit prefix
const SpeechRecognitionAPI: ExtendedSpeechRecognitionStatic | null =
    typeof window !== "undefined"
        ? (window.SpeechRecognition as ExtendedSpeechRecognitionStatic) ||
          ((window as WebkitWindow)
              .webkitSpeechRecognition as ExtendedSpeechRecognitionStatic)
        : null

export type TranscriptionResult = {
    transcript: string
    confidence: number
    isFinal: boolean
}

export type SpeechRecognitionOptions = {
    /** Language for recognition (default: "en-US") */
    lang?: string
    /** Whether to return interim results (default: true) */
    interimResults?: boolean
    /** Whether to continue listening after speech ends (default: true) */
    continuous?: boolean
    /** Number of alternative transcriptions to return (default: 1) */
    maxAlternatives?: number
    /** Use on-device processing for privacy (default: true) */
    processLocally?: boolean
    /** Phrases to boost recognition accuracy for specific words */
    phraseBoosts?: Array<{ phrase: string; boost: number }>
}

export type SpeechRecognitionCallbacks = {
    /** Called when transcription results are available */
    onResult?: (result: TranscriptionResult) => void
    /** Called when an error occurs */
    onError?: (error: string) => void
    /** Called when speech recognition ends */
    onEnd?: () => void
    /** Called when speech is detected */
    onSpeechStart?: () => void
    /** Called when speech stops being detected */
    onSpeechEnd?: () => void
    /** Called when audio capture starts */
    onAudioStart?: () => void
    /** Called when audio capture ends */
    onAudioEnd?: () => void
}

export type LanguageAvailability =
    | "available"
    | "unavailable"
    | "downloadable"
    | "downloading"

export type SpeechRecognitionController = {
    /** Start listening for speech */
    start: () => void
    /** Stop listening */
    stop: () => void
    /** Abort recognition immediately */
    abort: () => void
    /** Check if recognition is active */
    isListening: () => boolean
}

/**
 * Check if on-device speech recognition is available for a language
 */
export async function checkLanguageAvailability(
    lang = "en-US",
): Promise<LanguageAvailability> {
    if (!SpeechRecognitionAPI) {
        return "unavailable"
    }

    // Check if the browser supports the availability check
    if (SpeechRecognitionAPI.available) {
        try {
            const result = await SpeechRecognitionAPI.available({
                langs: [lang],
                processLocally: true,
            })
            return result as LanguageAvailability
        } catch {
            // Fall back to assuming it's available (older browsers)
            return "available"
        }
    }

    // Older browsers don't have availability check, assume available
    return "available"
}

/**
 * Install language pack for on-device speech recognition
 */
export async function installLanguagePack(lang = "en-US"): Promise<boolean> {
    if (!SpeechRecognitionAPI) {
        return false
    }

    if (SpeechRecognitionAPI.install) {
        try {
            const result = await SpeechRecognitionAPI.install({
                langs: [lang],
                processLocally: true,
            })
            return result === true
        } catch {
            return false
        }
    }

    // Older browsers don't need installation
    return true
}

/**
 * Check if the Web Speech API is supported in the current browser
 */
export function isSpeechRecognitionSupported(): boolean {
    return SpeechRecognitionAPI !== null
}

/**
 * Create an on-device speech recognition instance
 *
 * @param _mediaStream - MediaStream parameter for API compatibility.
 *                       Note: Web Speech API uses the system microphone directly
 *                       and does not accept custom MediaStream input.
 * @param options - Configuration options for speech recognition
 * @param callbacks - Event callbacks for transcription results
 * @returns Controller object to start/stop recognition, or null if unsupported
 */
export function createSpeechRecognition(
    _mediaStream: MediaStream | null,
    options: SpeechRecognitionOptions = {},
    callbacks: SpeechRecognitionCallbacks = {},
): SpeechRecognitionController | null {
    if (!SpeechRecognitionAPI) {
        callbacks.onError?.(
            "Speech recognition is not supported in this browser",
        )
        return null
    }

    const {
        lang = "en-US",
        interimResults = true,
        continuous = true,
        maxAlternatives = 1,
        processLocally = true,
        phraseBoosts = [],
    } = options

    const recognition = new SpeechRecognitionAPI()
    let isActive = false

    // Configure recognition
    recognition.lang = lang
    recognition.interimResults = interimResults
    recognition.continuous = continuous
    recognition.maxAlternatives = maxAlternatives

    // Enable on-device processing if supported
    if ("processLocally" in recognition) {
        recognition.processLocally = processLocally
    }

    // Add phrase boosts for better accuracy if supported
    if (phraseBoosts.length > 0 && "phrases" in recognition) {
        const SpeechRecognitionPhraseClass = (window as WebkitWindow)
            .SpeechRecognitionPhrase
        if (SpeechRecognitionPhraseClass) {
            recognition.phrases = phraseBoosts.map(
                (p) => new SpeechRecognitionPhraseClass(p.phrase, p.boost),
            )
        }
    }

    // Event handlers
    recognition.onresult = (event: SpeechRecognitionEvent) => {
        const resultIndex = event.resultIndex
        const result = event.results[resultIndex]

        if (result) {
            const alternative = result[0]
            callbacks.onResult?.({
                transcript: alternative.transcript,
                confidence: alternative.confidence || 0,
                isFinal: result.isFinal,
            })
        }
    }

    recognition.onerror = (event: SpeechRecognitionErrorEvent) => {
        const errorMessages: Record<string, string> = {
            "no-speech": "No speech was detected",
            "audio-capture": "Audio capture failed",
            "not-allowed": "Microphone access was denied",
            network: "Network error occurred",
            aborted: "Recognition was aborted",
            "language-not-supported": "Language is not supported",
            "service-not-allowed": "Speech recognition service not allowed",
        }

        const message =
            errorMessages[event.error] ||
            `Speech recognition error: ${event.error}`
        callbacks.onError?.(message)
    }

    recognition.onend = () => {
        isActive = false
        callbacks.onEnd?.()

        // Auto-restart if continuous mode and not explicitly stopped
        if (continuous && isActive) {
            try {
                recognition.start()
            } catch {
                // Ignore if already started
            }
        }
    }

    recognition.onspeechstart = () => {
        callbacks.onSpeechStart?.()
    }

    recognition.onspeechend = () => {
        callbacks.onSpeechEnd?.()
    }

    recognition.onaudiostart = () => {
        callbacks.onAudioStart?.()
    }

    recognition.onaudioend = () => {
        callbacks.onAudioEnd?.()
    }

    recognition.onnomatch = () => {
        callbacks.onError?.("Speech was not recognized")
    }

    return {
        start: () => {
            if (!isActive) {
                isActive = true
                try {
                    recognition.start()
                } catch {
                    callbacks.onError?.("Failed to start speech recognition")
                    isActive = false
                }
            }
        },
        stop: () => {
            isActive = false
            recognition.stop()
        },
        abort: () => {
            isActive = false
            recognition.abort()
        },
        isListening: () => isActive,
    }
}

/**
 * High-level async generator for streaming transcriptions
 *
 * @param _mediaStream - MediaStream for API compatibility (not used by Web Speech API)
 * @param options - Configuration options
 * @yields TranscriptionResult objects as speech is recognized
 */
export async function* streamTranscription(
    _mediaStream: MediaStream | null,
    options: SpeechRecognitionOptions = {},
): AsyncGenerator<TranscriptionResult, void, unknown> {
    if (!SpeechRecognitionAPI) {
        throw new Error("Speech recognition is not supported in this browser")
    }

    // Check and install language pack if needed
    const availability = await checkLanguageAvailability(options.lang)

    if (availability === "unavailable") {
        throw new Error(
            `Language ${options.lang} is not available for on-device recognition`,
        )
    }

    if (availability === "downloadable" || availability === "downloading") {
        const installed = await installLanguagePack(options.lang)
        if (!installed) {
            throw new Error(
                `Failed to install language pack for ${options.lang}`,
            )
        }
    }

    // Create a queue for results
    const resultQueue: TranscriptionResult[] = []
    let resolveNext:
        | ((value: IteratorResult<TranscriptionResult, void>) => void)
        | null = null
    let isDone = false
    let error: Error | null = null

    const controller = createSpeechRecognition(_mediaStream, options, {
        onResult: (result) => {
            if (resolveNext) {
                resolveNext({ value: result, done: false })
                resolveNext = null
            } else {
                resultQueue.push(result)
            }
        },
        onError: (message) => {
            error = new Error(message)
            if (resolveNext) {
                resolveNext({
                    value: undefined as unknown as TranscriptionResult,
                    done: true,
                })
                resolveNext = null
            }
        },
        onEnd: () => {
            isDone = true
            if (resolveNext) {
                resolveNext({
                    value: undefined as unknown as TranscriptionResult,
                    done: true,
                })
                resolveNext = null
            }
        },
    })

    if (!controller) {
        throw new Error("Failed to create speech recognition controller")
    }

    controller.start()

    try {
        while (!isDone && !error) {
            const nextResult = resultQueue.shift()
            if (nextResult) {
                yield nextResult
            } else {
                const result = await new Promise<
                    IteratorResult<TranscriptionResult, void>
                >((resolve) => {
                    resolveNext = resolve
                })
                if (result.done) break
                yield result.value
            }
        }

        if (error) {
            throw error
        }
    } finally {
        controller.stop()
    }
}
