import { createOpenAI } from "@ai-sdk/openai"
import { NextResponse } from "next/server"

const openai = createOpenAI({
  apiKey: process.env.OPENAI_API_KEY,
})

export async function POST(request: Request) {
  try {
    const formData = await request.formData()
    const file = formData.get("file") as Blob
    
    if (!file) {
      return NextResponse.json({ error: "No audio file provided" }, { status: 400 })
    }

    // Convert blob to buffer for OpenAI API
    const arrayBuffer = await file.arrayBuffer()
    const buffer = Buffer.from(arrayBuffer)
    
    // Create a File object for the OpenAI API
    const audioFile = new File([buffer], "audio.webm", { type: file.type || "audio/webm" })

    const response = await fetch("https://api.openai.com/v1/audio/transcriptions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
      },
      body: (() => {
        const fd = new FormData()
        fd.append("file", audioFile)
        fd.append("model", "whisper-1")
        fd.append("language", "es")
        return fd
      })(),
    })

    if (!response.ok) {
      const error = await response.text()
      console.error("[API] Transcription error:", error)
      return NextResponse.json({ error: "Transcription failed" }, { status: 500 })
    }

    const data = await response.json()
    console.log("[API] Transcription result:", data)

    return NextResponse.json({ text: data.text })
  } catch (error) {
    console.error("[API] Error in /api/transcribe:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
