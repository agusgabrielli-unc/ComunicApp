"use client"

import { useState, useEffect, useRef, useCallback } from "react"

interface SpeechRecognitionEvent {
  results: SpeechRecognitionResultList
  resultIndex: number
}

interface SpeechRecognitionErrorEvent {
  error: string
  message: string
}

interface SpeechRecognition extends EventTarget {
  continuous: boolean
  interimResults: boolean
  lang: string
  start(): void
  stop(): void
  abort(): void
  onstart: ((this: SpeechRecognition, ev: Event) => any) | null
  onend: ((this: SpeechRecognition, ev: Event) => any) | null
  onresult: ((this: SpeechRecognition, ev: SpeechRecognitionEvent) => any) | null
  onerror: ((this: SpeechRecognition, ev: SpeechRecognitionErrorEvent) => any) | null
}

declare global {
  interface Window {
    SpeechRecognition: new () => SpeechRecognition
    webkitSpeechRecognition: new () => SpeechRecognition
  }
}

export function useSpeechRecognition() {
  const [isSupported, setIsSupported] = useState(false)
  const [isListening, setIsListening] = useState(false)
  const [transcript, setTranscript] = useState("")
  const [interimTranscript, setInterimTranscript] = useState("")
  const [error, setError] = useState<string | null>(null)
  const recognitionRef = useRef<SpeechRecognition | null>(null)

  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
    if (SpeechRecognition) {
      setIsSupported(true)
      recognitionRef.current = new SpeechRecognition()

      const recognition = recognitionRef.current
      recognition.continuous = true
      recognition.interimResults = true
      recognition.lang = "es-419" // Spanish Latin America

      recognition.onstart = () => {
        console.log("[STT] onstart: recognition started")
        setIsListening(true)
        setError(null)
      }

      recognition.onend = () => {
        console.log("[STT] onend: recognition ended")
        setIsListening(false)
      }

      recognition.onresult = (event: SpeechRecognitionEvent) => {
        console.log(`[STT] onresult: resultIndex=${event.resultIndex}, totalResults=${event.results.length}`)

        let finalTranscript = ""
        let interimTranscript = ""

        for (let i = event.resultIndex; i < event.results.length; i++) {
          const result = event.results[i]
          const transcript = result[0].transcript

          if (result.isFinal) {
            console.log(`[STT] final result: "${transcript}"`)
            finalTranscript += transcript
          } else {
            console.log(`[STT] interim result: "${transcript}"`)
            interimTranscript += transcript
          }
        }

        if (finalTranscript) {
          console.log(`[STT] updating transcript with final: "${finalTranscript}"`)
          setTranscript((prev) => {
            const newTranscript = prev + finalTranscript
            console.log(`[STT] transcript updated: "${newTranscript}"`)
            return newTranscript
          })
        }

        console.log(`[STT] setting interim: "${interimTranscript}"`)
        setInterimTranscript(interimTranscript)
      }

      recognition.onerror = (event: SpeechRecognitionErrorEvent) => {
        console.log(`[STT] error: ${event.error} - ${event.message}`)
        setError(`Error de reconocimiento: ${event.error}`)
        setIsListening(false)
      }
    }

    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.abort()
      }
    }
  }, [])

  const startListening = useCallback(async () => {
    console.log("[STT] startListening called")

    if (!isSupported || !recognitionRef.current) {
      console.log("[STT] not supported or no recognition ref")
      setError("El reconocimiento de voz no está soportado en este navegador")
      return
    }

    try {
      console.log("[STT] requesting microphone permissions")
      await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      })

      console.log("[STT] microphone permissions granted, starting recognition")
      setTranscript("")
      setInterimTranscript("")
      setError(null)
      recognitionRef.current.start()
    } catch (err) {
      console.log("[STT] microphone permissions denied:", err)
      setError("Permisos de micrófono denegados. Por favor, habilita el acceso al micrófono.")
    }
  }, [isSupported])

  const stopListening = useCallback(() => {
    console.log("[STT] stopListening called")
    if (recognitionRef.current && isListening) {
      console.log("[STT] stopping recognition")
      recognitionRef.current.stop()
    }
  }, [isListening])

  const resetTranscript = useCallback(() => {
    setTranscript("")
    setInterimTranscript("")
  }, [])

  return {
    isSupported,
    isListening,
    transcript,
    interimTranscript,
    error,
    startListening,
    stopListening,
    resetTranscript,
  }
}
