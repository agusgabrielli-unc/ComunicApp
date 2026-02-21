import { type NextRequest, NextResponse } from "next/server"
import * as sdk from "microsoft-cognitiveservices-speech-sdk"

/**
 * Insert SSML break tags between words for pause control
 * - pauseWords: milliseconds to pause between each word
 * - pauseSentences: milliseconds to pause after sentence-ending punctuation
 * 
 * Note: We use strength="none" on breaks to prevent volume ducking that can occur
 * with default break behavior. The time attribute controls the actual pause duration.
 */
function insertBreakTags(text: string, pauseWords: number, pauseSentences: number): string {
  // Split text into words
  const words = text.trim().split(/\s+/).filter((w) => w.length > 0)
  
  if (words.length === 0) return ""
  
  const result: string[] = []
  
  for (let i = 0; i < words.length; i++) {
    const word = words[i]
    const escapedWord = escapeXml(word)
    
    result.push(escapedWord)
    
    // Add break after word (except for the last word)
    if (i < words.length - 1) {
      // Check if word ends with sentence punctuation
      const isPhraseEnd = /[.!?…,;:]$/.test(word)
      const pauseDuration = isPhraseEnd ? pauseSentences : pauseWords
      
      if (pauseDuration > 0) {
        // Use strength="none" to prevent volume changes during the break
        // The time attribute alone controls pause duration without affecting prosody
        result.push(`<break strength="none" time="${pauseDuration}ms"/>`)
      }
    }
  }
  
  // Join without extra spaces around break tags to prevent unwanted silence
  return result.join(" ")
}

export async function POST(request: NextRequest) {
  try {
    const { text, rate = 1.0, pauseWords = 0, pauseSentences = 0, volume = 1.0 } = await request.json()

    if (!text || typeof text !== "string") {
      return NextResponse.json({ error: "Se requiere un texto válido" }, { status: 400 })
    }

    const speechKey = process.env.AZURE_SPEECH_KEY
    const speechRegion = process.env.AZURE_SPEECH_REGION

    if (!speechKey || !speechRegion) {
      console.error("[Azure TTS] Missing AZURE_SPEECH_KEY or AZURE_SPEECH_REGION")
      return NextResponse.json(
        { error: "Azure Speech no está configurado correctamente" },
        { status: 500 }
      )
    }

    // Configure speech synthesis
    const speechConfig = sdk.SpeechConfig.fromSubscription(speechKey, speechRegion)
    
    // Set output format to MP3
    speechConfig.speechSynthesisOutputFormat = sdk.SpeechSynthesisOutputFormat.Audio16Khz32KBitRateMonoMp3
    
    // Set voice to Elena (Spanish Argentina - female neural voice)
    speechConfig.speechSynthesisVoiceName = "es-AR-ElenaNeural"

    // Create synthesizer with null audio config (we'll get the audio data directly)
    const synthesizer = new sdk.SpeechSynthesizer(speechConfig, null as unknown as sdk.AudioConfig)

    // Insert SSML break tags for pause control
    const textWithBreaks = insertBreakTags(text, pauseWords, pauseSentences)

    // Convert volume multiplier (0.5-2.0) to SSML percentage format
    // volume=1.0 -> "default", volume=0.5 -> "-50%", volume=2.0 -> "+100%"
    // Azure SSML supports: "default", "x-soft", "soft", "medium", "loud", "x-loud"
    // or percentage values like "+50%", "-25%", etc.
    let volumeValue: string
    if (volume === 1.0) {
      volumeValue = "default"
    } else if (volume < 1.0) {
      // For values below 1.0, calculate negative percentage
      // 0.5 -> -50%, 0.7 -> -30%, 0.9 -> -10%
      const percentage = Math.round((1.0 - volume) * 100)
      volumeValue = `-${percentage}%`
    } else {
      // For values above 1.0, calculate positive percentage
      // 1.5 -> +50%, 2.0 -> +100%
      const percentage = Math.round((volume - 1.0) * 100)
      volumeValue = `+${percentage}%`
    }

    // Build SSML for better control over prosody and pauses
    const ssml = `
      <speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="es-AR">
        <voice name="es-AR-ElenaNeural">
          <prosody rate="${rate}" volume="${volumeValue}">
            ${textWithBreaks}
          </prosody>
        </voice>
      </speak>
    `.trim()

    console.log("[Azure TTS] Synthesizing with Elena voice, rate:", rate, "volume:", volumeValue)

    // Synthesize speech
    const result = await new Promise<sdk.SpeechSynthesisResult>((resolve, reject) => {
      synthesizer.speakSsmlAsync(
        ssml,
        (result) => {
          synthesizer.close()
          resolve(result)
        },
        (error) => {
          synthesizer.close()
          reject(error)
        }
      )
    })

    if (result.reason === sdk.ResultReason.SynthesizingAudioCompleted) {
      console.log("[Azure TTS] Synthesis completed successfully, audio size:", result.audioData.byteLength)
      
      // Return the audio as MP3
      return new NextResponse(result.audioData, {
        status: 200,
        headers: {
          "Content-Type": "audio/mpeg",
          "Content-Length": result.audioData.byteLength.toString(),
        },
      })
    } else {
      const cancellation = sdk.CancellationDetails.fromResult(result)
      console.error("[Azure TTS] Synthesis failed:", cancellation.reason, cancellation.errorDetails)
      
      return NextResponse.json(
        { error: `Error en la síntesis de voz: ${cancellation.errorDetails}` },
        { status: 500 }
      )
    }
  } catch (error) {
    console.error("[Azure TTS] Error:", error)
    return NextResponse.json(
      { error: "Error interno del servidor en la síntesis de voz" },
      { status: 500 }
    )
  }
}

function escapeXml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;")
}
