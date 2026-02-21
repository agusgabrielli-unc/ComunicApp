"use client"

import type { Settings } from "./store"

let currentUtterance: SpeechSynthesisUtterance | null = null
let timeoutRef: NodeJS.Timeout | null = null
let currentAudio: HTMLAudioElement | null = null
let shouldStop: boolean = false

function getSpanishVoice(): SpeechSynthesisVoice | null {
  const voices = speechSynthesis.getVoices()
  
  const spanishVoices = voices.filter(
    (voice) => voice.lang.includes("es-419") || voice.lang.includes("es-ES") || voice.lang.startsWith("es")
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

  return (
    femaleVoices.find((voice) => voice.lang.includes("es-419")) ||
    femaleVoices.find((voice) => voice.lang.includes("es-ES")) ||
    femaleVoices[0] ||
    spanishVoices[0] ||
    null
  )
}

/**
 * Synthesize text using Azure TTS with Elena voice (es-AR)
 * Pauses are handled server-side via SSML break tags
 * Returns true if successful, false if Azure TTS is unavailable or fails
 */
async function synthesizeWithAzure(text: string, settings: Settings): Promise<boolean> {
  try {
    console.log("[Azure TTS] Attempting synthesis with Elena voice...")
    console.log(`[Azure TTS] Settings: rate=${settings.speed}, pauseWords=${settings.pauseWords}ms, pauseSentences=${settings.pauseSentences}ms, volume=${settings.volume ?? 1.0}`)
    
    const response = await fetch("/api/azure-tts", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        text,
        rate: settings.speed,
        pauseWords: settings.pauseWords,
        pauseSentences: settings.pauseSentences,
        volume: settings.volume ?? 1.0,
      }),
    })

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}))
      console.warn("[Azure TTS] API error:", errorData.error || response.statusText)
      return false
    }

    const audioBlob = await response.blob()
    
    if (audioBlob.size === 0) {
      console.warn("[Azure TTS] Empty audio response")
      return false
    }

    console.log("[Azure TTS] Audio received, size:", audioBlob.size)

    // Play the audio
    return new Promise((resolve) => {
      const audioUrl = URL.createObjectURL(audioBlob)
      const audio = new Audio(audioUrl)
      currentAudio = audio
      
      audio.onended = () => {
        console.log("[Azure TTS] Playback completed")
        URL.revokeObjectURL(audioUrl)
        currentAudio = null
        resolve(true)
      }
      
      audio.onerror = (error) => {
        console.warn("[Azure TTS] Audio playback error:", error)
        URL.revokeObjectURL(audioUrl)
        currentAudio = null
        resolve(false)
      }
      
      audio.play().catch((error) => {
        console.warn("[Azure TTS] Failed to play audio:", error)
        URL.revokeObjectURL(audioUrl)
        currentAudio = null
        resolve(false)
      })
    })
  } catch (error) {
    console.warn("[Azure TTS] Error:", error)
    return false
  }
}

/**
 * Synthesize text using Web Speech API (browser native)
 */
async function synthesizeWithWebSpeech(text: string, settings: Settings): Promise<void> {
  return new Promise((resolve, reject) => {
    if (!("speechSynthesis" in window)) {
      reject(new Error("Tu navegador no soporta síntesis de voz"))
      return
    }

    // Cancel any existing speech
    speechSynthesis.cancel()
    if (timeoutRef) {
      clearTimeout(timeoutRef)
      timeoutRef = null
    }

    const voice = getSpanishVoice()
    
    // Split text into words for pause control
    const words = text.trim().split(/\s+/).filter((w) => w.length > 0)
    
    if (words.length === 0) {
      resolve()
      return
    }

    let currentIndex = 0

    const speakNextWord = () => {
      if (currentIndex >= words.length || shouldStop) {
        console.log("[WebSpeech TTS] Playback completed")
        shouldStop = false
        resolve()
        return
      }

      const word = words[currentIndex]
      const utterance = new SpeechSynthesisUtterance(word)
      
      utterance.rate = settings.speed
      // Web Speech API volume is 0-1, so we clamp our 0.5-2.0 range
      // Values > 1.0 are clamped to 1.0 (max volume for Web Speech)
      utterance.volume = Math.min(settings.volume ?? 1.0, 1.0)
      utterance.lang = voice?.lang || "es-ES"
      if (voice) {
        utterance.voice = voice
      }

      utterance.onend = () => {
        currentIndex++
        
        // Determine pause duration
        const isPhraseEnd = word.match(/[.!?…,;:]$/)
        const pauseDuration = isPhraseEnd ? settings.pauseSentences : settings.pauseWords

        timeoutRef = setTimeout(speakNextWord, pauseDuration)
      }

      utterance.onerror = (event) => {
        console.error("[WebSpeech TTS] Error:", event)
        reject(new Error("Error en la reproducción de voz"))
      }

      currentUtterance = utterance
      speechSynthesis.speak(utterance)
    }

    speakNextWord()
  })
}

/**
 * Main synthesis function - tries Azure TTS first, falls back to Web Speech API
 */
export async function synthesize(text: string, settings: Settings): Promise<void> {
  // Stop any ongoing playback
  stopSynthesis()
  
  // Try Azure TTS first (Elena voice - es-AR)
  const azureSuccess = await synthesizeWithAzure(text, settings)
  
  if (azureSuccess) {
    console.log("[TTS] Successfully used Azure TTS with Elena voice")
    return
  }
  
  // Fall back to Web Speech API
  console.log("[TTS] Falling back to Web Speech API")
  return synthesizeWithWebSpeech(text, settings)
}

export function stopSynthesis(): void {
  // Signal Azure TTS to stop
  shouldStop = true
  
  // Stop Web Speech API
  speechSynthesis.cancel()
  if (timeoutRef) {
    clearTimeout(timeoutRef)
    timeoutRef = null
  }
  
  // Stop Azure TTS audio
  if (currentAudio) {
    currentAudio.pause()
    currentAudio.currentTime = 0
    currentAudio = null
  }
}
