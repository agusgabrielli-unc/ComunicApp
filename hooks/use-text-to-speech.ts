"use client"

import { useState, useEffect, useRef, useCallback } from "react"

export const RATE_MIN = 0.1
export const RATE_MAX = 2.0

export function segmentOriginal(text: string): string[] {
  // Normalize spaces and trim
  const normalized = text.trim().replace(/\s+/g, " ")

  if (!normalized) return []

  // Split by sentence-ending punctuation
  const sentenceRegex = /([.!?…]+)\s+/g
  const sentences: string[] = []
  let lastIndex = 0
  let match: RegExpExecArray | null

  while ((match = sentenceRegex.exec(normalized)) !== null) {
    const sentence = normalized.slice(lastIndex, match.index + match[0].length).trim()
    if (sentence) {
      sentences.push(sentence)
    }
    lastIndex = match.index + match[0].length
  }

  // Add remaining text
  const remaining = normalized.slice(lastIndex).trim()
  if (remaining) {
    sentences.push(remaining)
  }

  // If no sentences found, fallback to chunking by length
  if (sentences.length === 0) {
    const chunkSize = 150
    for (let i = 0; i < normalized.length; i += chunkSize) {
      const chunk = normalized.slice(i, i + chunkSize).trim()
      if (chunk) {
        sentences.push(chunk)
      }
    }
  }

  console.log(`[TTS] segmentOriginal: ${sentences.length} phrases from ${normalized.length} chars`)
  return sentences
}

export interface SpeakOptions {
  rateOverride?: number
}

interface WalterOptions {
  interWordPauseMs?: number
  interPhrasePauseMs?: number
}

export function useTextToSpeech() {
  const [isSupported, setIsSupported] = useState(false)
  const [isSpeaking, setIsSpeaking] = useState(false)
  const [isPaused, setIsPaused] = useState(false)
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([])
  const [selectedVoice, setSelectedVoice] = useState<SpeechSynthesisVoice | null>(null)
  const [rate, setRate] = useState(0.5)
  const [femaleVoice, setFemaleVoice] = useState<SpeechSynthesisVoice | null>(null)
  const [voiceMessage, setVoiceMessage] = useState<string | null>(null)
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null)

  const rateRef = useRef(rate)
  useEffect(() => {
    rateRef.current = rate
  }, [rate])

  const [isWalterMode, setIsWalterMode] = useState(false)
  const walterQueueRef = useRef<string[]>([])
  const walterIndexRef = useRef(0)
  const walterTimeoutRef = useRef<NodeJS.Timeout | null>(null)

  const [interWordPauseMs, setInterWordPauseMs] = useState(350)
  const [interPhrasePauseMs, setInterPhrasePauseMs] = useState(1000)
  const interWordPauseMsRef = useRef(interWordPauseMs)
  const interPhrasePauseMsRef = useRef(interPhrasePauseMs)

  useEffect(() => {
    interWordPauseMsRef.current = interWordPauseMs
  }, [interWordPauseMs])

  useEffect(() => {
    interPhrasePauseMsRef.current = interPhrasePauseMs
  }, [interPhrasePauseMs])

  const updateInterWordPauseMs = useCallback((value: number) => {
    setInterWordPauseMs(value)
  }, [])

  const updateInterPhrasePauseMs = useCallback((value: number) => {
    setInterPhrasePauseMs(value)
  }, [])

  useEffect(() => {
    const savedRate = localStorage.getItem("audioapp-tts-rate")

    if (savedRate) {
      setRate(Number.parseFloat(savedRate))
    }

    try {
      localStorage.removeItem("syllablesEnabled")
      localStorage.removeItem("interSyllablePauseMs")
      localStorage.removeItem("syllableSeparator")
      localStorage.removeItem("audioapp-walter-syllables")
      localStorage.removeItem("audioapp-walter-inter-syllable")
    } catch {
      // Silent cleanup
    }
  }, [])

  useEffect(() => {
    localStorage.setItem("audioapp-tts-rate", rate.toString())
  }, [rate])

  useEffect(() => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      setIsSupported(true)

      const loadVoices = () => {
        const availableVoices = speechSynthesis.getVoices()
        setVoices(availableVoices)

        const spanishVoices = availableVoices.filter(
          (voice) => voice.lang.includes("es-419") || voice.lang.includes("es-ES") || voice.lang.startsWith("es"),
        )

        const femaleVoices = spanishVoices.filter((voice) => {
          const name = voice.name.toLowerCase()
          return (
            name.includes("female") ||
            name.includes("femenin") ||
            name.includes("mujer") ||
            name.includes("maria") ||
            name.includes("carmen") ||
            name.includes("lucia") ||
            name.includes("sofia") ||
            name.includes("ana") ||
            (!name.includes("male") && !name.includes("masculin") && !name.includes("hombre"))
          )
        })

        const bestFemaleVoice =
          femaleVoices.find((voice) => voice.lang.includes("es-419")) ||
          femaleVoices.find((voice) => voice.lang.includes("es-ES")) ||
          femaleVoices[0] ||
          spanishVoices[0]

        setFemaleVoice(bestFemaleVoice)
        setSelectedVoice(bestFemaleVoice)

        if (!bestFemaleVoice || !femaleVoices.length) {
          setVoiceMessage(
            "No se encontró voz femenina disponible en tu navegador, se usará la mejor alternativa en español.",
          )
        } else {
          setVoiceMessage(null)
        }
      }

      loadVoices()
      speechSynthesis.onvoiceschanged = loadVoices

      return () => {
        speechSynthesis.onvoiceschanged = null
      }
    }
  }, [])

  const updateRateRealTime = useCallback(
    (newRate: number) => {
      setRate(newRate)

      if (isSpeaking && utteranceRef.current) {
        const wasPlaying = !isPaused

        if (wasPlaying) {
          speechSynthesis.pause()
        }

        utteranceRef.current.rate = newRate

        if (wasPlaying) {
          speechSynthesis.resume()
        }
      }
    },
    [isSpeaking, isPaused],
  )

  const speakClassic = useCallback(
    (text: string, opts?: SpeakOptions) => {
      if (!isSupported || !text.trim()) return

      speechSynthesis.cancel()

      const effectiveRate = opts?.rateOverride ?? rateRef.current
      const isOverride = opts?.rateOverride !== undefined
      console.log(`[TTS] create utterance with rate=${effectiveRate} (override=${isOverride})`)

      const utterance = new SpeechSynthesisUtterance(text)
      utterance.rate = effectiveRate
      utterance.lang = selectedVoice?.lang || "es-ES"

      if (selectedVoice) {
        utterance.voice = selectedVoice
      }

      utterance.onstart = () => {
        setIsSpeaking(true)
        setIsPaused(false)
      }

      utterance.onend = () => {
        setIsSpeaking(false)
        setIsPaused(false)
      }

      utterance.onerror = () => {
        setIsSpeaking(false)
        setIsPaused(false)
      }

      utteranceRef.current = utterance
      speechSynthesis.speak(utterance)
    },
    [isSupported, selectedVoice],
  )

  const speakWalter = useCallback(
    (text: string, options: WalterOptions = {}) => {
      const defaultInterWordPauseMs = options.interWordPauseMs || 350
      const defaultInterPhrasePauseMs = options.interPhrasePauseMs || 1000

      if (!isSupported || !text.trim()) return

      console.log(`[TTS/WALTER] Starting Walter mode playback`)

      speechSynthesis.cancel()

      if (walterTimeoutRef.current) {
        clearTimeout(walterTimeoutRef.current)
      }

      const phrases = text
        .split(/[\n.]+/)
        .map((p) => p.trim())
        .filter((p) => p.length > 0)

      console.log(`[TTS/WALTER] speak phrase count=${phrases.length}`)

      const itemQueue: string[] = []
      phrases.forEach((phrase, phraseIndex) => {
        const words = phrase.split(/\s+/).filter((w) => w.length > 0)
        console.log(`[TTS/WALTER] speak phrase ${phraseIndex + 1}/${phrases.length}, words=${words.length}`)

        words.forEach((word, wordIndex) => {
          itemQueue.push(word)

          if (wordIndex === words.length - 1 && phraseIndex < phrases.length - 1) {
            itemQueue.push("__PHRASE_END__")
          } else if (wordIndex < words.length - 1) {
            itemQueue.push("__WORD_END__")
          }
        })
      })

      walterQueueRef.current = itemQueue
      walterIndexRef.current = 0
      setIsSpeaking(true)
      setIsPaused(false)

      const speakNextItem = () => {
        if (walterIndexRef.current >= walterQueueRef.current.length) {
          console.log(`[TTS/WALTER] Queue completed`)
          setIsSpeaking(false)
          setIsPaused(false)
          return
        }

        const currentItem = walterQueueRef.current[walterIndexRef.current]

        if (currentItem === "__PHRASE_END__") {
          const currentInterPhrasePauseMs = interPhrasePauseMsRef.current
          console.log(`[TTS/WALTER] phrase end → delay interPhrasePauseMs=${currentInterPhrasePauseMs}`)
          walterIndexRef.current++
          walterTimeoutRef.current = setTimeout(speakNextItem, currentInterPhrasePauseMs)
          return
        }

        if (currentItem === "__WORD_END__") {
          const currentInterWordPauseMs = interWordPauseMsRef.current
          console.log(`[TTS/WALTER] word end → delay interWordPauseMs=${currentInterWordPauseMs}`)
          walterIndexRef.current++
          walterTimeoutRef.current = setTimeout(speakNextItem, currentInterWordPauseMs)
          return
        }

        console.log(`[TTS/WALTER] item #${walterIndexRef.current + 1}: "${currentItem}"`)

        const currentRate = rateRef.current

        const utterance = new SpeechSynthesisUtterance(currentItem)
        utterance.rate = currentRate
        utterance.lang = selectedVoice?.lang || "es-ES"

        if (selectedVoice) {
          utterance.voice = selectedVoice
        }

        utterance.onend = () => {
          console.log(`[TTS/WALTER] item #${walterIndexRef.current + 1} onend`)
          walterIndexRef.current++
          speakNextItem()
        }

        utterance.onerror = () => {
          console.log(`[TTS/WALTER] item error, stopping`)
          setIsSpeaking(false)
          setIsPaused(false)
        }

        utteranceRef.current = utterance
        speechSynthesis.speak(utterance)
      }

      speakNextItem()
    },
    [isSupported, selectedVoice],
  )

  const speakSequenced = useCallback(
    (lines: string[], opts?: SpeakOptions) => {
      if (!isSupported || !lines.length) return

      const effectiveRate = opts?.rateOverride ?? rateRef.current
      const isOverride = opts?.rateOverride !== undefined
      console.log(`[TTS] play mode=sequenced lines=${lines.length} rate=${effectiveRate} (override=${isOverride})`)
      console.log(`[TTS] voice=${selectedVoice?.name}(${selectedVoice?.lang})`)

      speechSynthesis.cancel()

      if (walterTimeoutRef.current) {
        clearTimeout(walterTimeoutRef.current)
      }

      // Build queue with words and pause markers
      const itemQueue: string[] = []
      lines.forEach((line, phraseIndex) => {
        const words = line
          .trim()
          .split(/\s+/)
          .filter((w) => w.length > 0)

        words.forEach((word, wordIndex) => {
          itemQueue.push(word)

          // Add word pause marker (except for last word of phrase)
          if (wordIndex < words.length - 1) {
            itemQueue.push("__WORD_END__")
          }
        })

        // Add phrase pause marker (except for last phrase)
        if (phraseIndex < lines.length - 1) {
          itemQueue.push("__PHRASE_END__")
        }
      })

      walterQueueRef.current = itemQueue
      walterIndexRef.current = 0
      setIsSpeaking(true)
      setIsPaused(false)

      const speakNextItem = () => {
        if (walterIndexRef.current >= walterQueueRef.current.length) {
          console.log(`[TTS] sequenced playback completed`)
          setIsSpeaking(false)
          setIsPaused(false)
          return
        }

        const currentItem = walterQueueRef.current[walterIndexRef.current]

        if (currentItem === "__PHRASE_END__") {
          const currentInterPhrasePauseMs = interPhrasePauseMsRef.current
          console.log(`[TTS] end line → interPhrasePauseMs=${currentInterPhrasePauseMs}`)
          walterIndexRef.current++
          walterTimeoutRef.current = setTimeout(speakNextItem, currentInterPhrasePauseMs)
          return
        }

        if (currentItem === "__WORD_END__") {
          const currentInterWordPauseMs = interWordPauseMsRef.current
          console.log(`[TTS] onend word → interWordPauseMs=${currentInterWordPauseMs}`)
          walterIndexRef.current++
          walterTimeoutRef.current = setTimeout(speakNextItem, currentInterWordPauseMs)
          return
        }

        // Calculate current position for logging
        const totalWords = walterQueueRef.current.filter(
          (item) => !item.startsWith("__") && !item.endsWith("__"),
        ).length
        const currentWordIndex = walterQueueRef.current
          .slice(0, walterIndexRef.current + 1)
          .filter((item) => !item.startsWith("__") && !item.endsWith("__")).length

        console.log(`[TTS] speak word ${currentWordIndex}/${totalWords} (rate=${effectiveRate}): "${currentItem}"`)

        const utterance = new SpeechSynthesisUtterance(currentItem)
        utterance.rate = effectiveRate
        utterance.lang = selectedVoice?.lang || "es-ES"

        if (selectedVoice) {
          utterance.voice = selectedVoice
        }

        utterance.onend = () => {
          walterIndexRef.current++
          speakNextItem()
        }

        utterance.onerror = () => {
          console.log(`[TTS] word error, stopping sequenced playback`)
          setIsSpeaking(false)
          setIsPaused(false)
        }

        utteranceRef.current = utterance
        speechSynthesis.speak(utterance)
      }

      speakNextItem()
    },
    [isSupported, selectedVoice],
  )

  const speak = useCallback(
    (text: string | string[], walterOptions?: WalterOptions) => {
      if (Array.isArray(text)) {
        // Use speakSequenced for array of lines (JSON mode)
        speakSequenced(text, walterOptions)
      } else if (isWalterMode && walterOptions) {
        // Use speakWalter for classic Walter mode
        speakWalter(text, walterOptions)
      } else {
        // Use speakClassic for normal mode
        speakClassic(text)
      }
    },
    [isWalterMode, speakClassic, speakWalter, speakSequenced],
  )

  const pause = useCallback(() => {
    if (isSpeaking && !isPaused) {
      speechSynthesis.pause()
      setIsPaused(true)

      if (walterTimeoutRef.current) {
        clearTimeout(walterTimeoutRef.current)
        console.log(`[TTS] pause → cleared pending timeout`)
      }
    }
  }, [isSpeaking, isPaused])

  const resume = useCallback(() => {
    if (isSpeaking && isPaused) {
      speechSynthesis.resume()
      setIsPaused(false)
      console.log(`[TTS] resume → speech synthesis resumed`)
    }
  }, [isSpeaking, isPaused])

  const stop = useCallback(() => {
    console.log(`[TTS] stop() -> cancel + clear timers`)
    speechSynthesis.cancel()
    setIsSpeaking(false)
    setIsPaused(false)

    if (walterTimeoutRef.current) {
      clearTimeout(walterTimeoutRef.current)
      walterTimeoutRef.current = null
    }
    walterQueueRef.current = []
    walterIndexRef.current = 0
  }, [])

  const awaitStop = useCallback(
    async (ms = 30) => {
      console.log(`[TTS] awaitStop(${ms}ms) -> ensuring clean stop`)
      stop()
      await new Promise((resolve) => setTimeout(resolve, ms))
    },
    [stop],
  )

  return {
    isSupported,
    isSpeaking,
    isPaused,
    voices,
    selectedVoice,
    rate,
    rateRef, // Export rateRef for external access
    femaleVoice,
    voiceMessage,
    isWalterMode,
    interWordPauseMs,
    interPhrasePauseMs,
    updateInterWordPauseMs,
    updateInterPhrasePauseMs,
    setIsWalterMode,
    setSelectedVoice,
    setRate: updateRateRealTime,
    speak,
    speakClassic, // Expose speakClassic method
    speakSequenced, // Expose speakSequenced method
    pause,
    resume,
    stop,
    awaitStop, // Export awaitStop helper
  }
}
