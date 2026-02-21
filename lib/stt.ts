"use client"

let mediaRecorder: MediaRecorder | null = null
let audioChunks: Blob[] = []

export async function startRecording(): Promise<void> {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
      },
    })

    mediaRecorder = new MediaRecorder(stream, {
      mimeType: MediaRecorder.isTypeSupported("audio/webm") ? "audio/webm" : "audio/mp4",
    })
    audioChunks = []

    mediaRecorder.ondataavailable = (event) => {
      if (event.data.size > 0) {
        audioChunks.push(event.data)
      }
    }

    mediaRecorder.start(1000) // Collect data every second
    console.log("[STT] Recording started")
  } catch (error) {
    console.error("[STT] Error starting recording:", error)
    throw new Error("No se pudo acceder al micrófono. Verifica los permisos.")
  }
}

export async function stopRecording(): Promise<Blob> {
  return new Promise((resolve, reject) => {
    if (!mediaRecorder) {
      reject(new Error("No hay grabación en curso"))
      return
    }

    mediaRecorder.onstop = () => {
      const blob = new Blob(audioChunks, { type: mediaRecorder?.mimeType || "audio/webm" })
      console.log("[STT] Recording stopped, blob size:", blob.size)
      
      // Stop all tracks
      mediaRecorder?.stream.getTracks().forEach((track) => track.stop())
      mediaRecorder = null
      audioChunks = []
      
      resolve(blob)
    }

    mediaRecorder.stop()
  })
}

export async function transcribe(blob: Blob): Promise<string> {
  console.log("[STT] Transcribing blob, size:", blob.size, "type:", blob.type)
  
  // Create FormData for API call
  const formData = new FormData()
  formData.append("file", blob, "audio.webm")
  formData.append("model", "whisper-1")
  formData.append("language", "es")

  try {
    const response = await fetch("/api/transcribe", {
      method: "POST",
      body: formData,
    })

    if (!response.ok) {
      const error = await response.text()
      throw new Error(error || "Error en la transcripción")
    }

    const data = await response.json()
    console.log("[STT] Transcription result:", data.text)
    return data.text || ""
  } catch (error) {
    console.error("[STT] Transcription error:", error)
    throw new Error("Error al transcribir el audio. Intenta de nuevo.")
  }
}
