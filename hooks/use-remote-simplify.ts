"use client"

import { useState, useCallback } from "react"

interface RemoteSimplifyResponse {
  simplified: string
}

interface RemoteSimplifyError {
  error: string
}

function validateAndCleanLines(jsonResponse: string): string {
  try {
    const parsed = JSON.parse(jsonResponse)

    if (!parsed.lines || !Array.isArray(parsed.lines)) {
      console.log("[REMOTE_SIMPLIFY] Invalid JSON format, fallback to text parsing")
      // Fallback: tratar como texto plano
      return jsonResponse
        .split("\n")
        .filter((line) => line.trim())
        .map((line) => line.trim())
        .filter((line) => !isGreetingOrQuestion(line))
        .map((line) => limitWordsAndAddPeriod(line))
        .join("\n")
    }

    const cleanedLines = parsed.lines
      .filter((line: string) => line && typeof line === "string" && line.trim()) // Eliminar líneas vacías
      .map((line: string) => line.trim())
      .filter((line: string) => !isGreetingOrQuestion(line)) // Descartar saludos/preguntas
      .map((line: string) => limitWordsAndAddPeriod(line)) // Limitar palabras y asegurar punto

    return cleanedLines.join("\n")
  } catch (error) {
    console.log("[REMOTE_SIMPLIFY] JSON parse error, treating as plain text")
    // Fallback: tratar como texto plano
    return jsonResponse
      .split("\n")
      .filter((line) => line.trim())
      .map((line) => line.trim())
      .filter((line) => !isGreetingOrQuestion(line))
      .map((line) => limitWordsAndAddPeriod(line))
      .join("\n")
  }
}

function isGreetingOrQuestion(line: string): boolean {
  const lowerLine = line.toLowerCase()
  const greetingsAndQuestions = [
    "hola",
    "¿",
    "?",
    "cómo estás",
    "cómo está",
    "buenos días",
    "buenas tardes",
    "buenas noches",
    "¿cómo",
    "¿qué tal",
    "¿todo bien",
    "saludos",
    "un saludo",
  ]

  return greetingsAndQuestions.some((pattern) => lowerLine.includes(pattern))
}

function limitWordsAndAddPeriod(line: string): string {
  const words = line.split(/\s+/)
  const limitedWords = words.slice(0, 6) // Máximo 6 palabras
  let result = limitedWords.join(" ")

  // Asegurar que termine con punto
  if (!result.endsWith(".") && !result.endsWith("!") && !result.endsWith("?")) {
    result += "."
  }

  return result
}

export function useRemoteSimplify() {
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const simplify = useCallback(async (text: string) => {
    if (!text.trim()) {
      console.log(`[REMOTE_SIMPLIFY] inputLen=0 → outputChunks=0`)
      return ""
    }

    setIsLoading(true)
    setError(null)
    console.log(`[REMOTE_SIMPLIFY] Starting API call, inputLen=${text.length}`)

    try {
      const response = await fetch("/api/simplify", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ text }),
      })

      const data = await response.json()

      if (!response.ok) {
        const errorData = data as RemoteSimplifyError
        console.log(`[REMOTE_SIMPLIFY] API error: ${errorData.error}`)
        setError(errorData.error)
        return errorData.error // Return error message as fallback text
      }

      const result = data as RemoteSimplifyResponse

      const cleanedText = validateAndCleanLines(result.simplified)
      const outputChunks = cleanedText.split("\n").filter((chunk) => chunk.trim()).length

      console.log(`[REMOTE_SIMPLIFY] inputLen=${text.length} → outputChunks=${outputChunks}`)
      console.log(`[REMOTE_SIMPLIFY] API success, cleaned and validated`)

      return cleanedText
    } catch (err) {
      const errorMessage = "Error de conexión al simplificar el texto"
      console.log(`[REMOTE_SIMPLIFY] Network error: ${err}`)
      setError(errorMessage)
      return errorMessage // Return error message as fallback text
    } finally {
      setIsLoading(false)
    }
  }, [])

  return {
    simplify,
    isLoading,
    error,
  }
}
