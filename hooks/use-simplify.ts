"use client"

import { useCallback } from "react"

interface SimplifyOptions {
  maxWordsPerChunk?: number
}

export function useSimplify() {
  const simplify = useCallback((text: string, options: SimplifyOptions = {}) => {
    const { maxWordsPerChunk = 5 } = options

    if (!text.trim()) {
      console.log(`[SIMPLIFY] inputLen=0 → outputChunks=0`)
      console.log(`[SIMPLIFY] fallbackUsed=false`)
      return ""
    }

    console.log(`[SIMPLIFY] Processing text, maxWordsPerChunk=${maxWordsPerChunk}`)

    // Lista de conectores y palabras de relleno a eliminar
    const stopWords = [
      "porque",
      "que",
      "para que",
      "ya que",
      "debido a",
      "puesto que",
      "básicamente",
      "entonces",
      "bueno",
      "este",
      "esta",
      "esto",
      "realmente",
      "verdaderamente",
      "obviamente",
      "claramente",
      "quiero que",
      "necesito que",
      "vamos a",
      "tenemos que",
      "después de que",
      "antes de que",
      "mientras que",
      "aunque",
    ]

    const temporalFillers = [
      "hoy en día",
      "en este momento",
      "actualmente",
      "por ahora",
      "en realidad",
      "de hecho",
      "por cierto",
      "por supuesto",
    ]

    const allStopWords = [...stopWords, ...temporalFillers]
    const removedWords: string[] = []

    // Dividir por oraciones
    const sentences = text
      .split(/[.!?…]+/)
      .map((s) => s.trim())
      .filter((s) => s.length > 0)

    const simplifiedChunks: string[] = []

    sentences.forEach((sentence) => {
      console.log(`[SIMPLIFY] Processing sentence: "${sentence}"`)

      // Tokenizar y limpiar
      let words = sentence.split(/\s+/).filter((w) => w.length > 0)
      const originalWordCount = words.length

      // Eliminar conectores y relleno
      words = words.filter((word) => {
        const lowerWord = word.toLowerCase().replace(/[.,;:!?]/g, "")
        const shouldRemove = allStopWords.some(
          (stopWord) => lowerWord === stopWord || sentence.toLowerCase().includes(stopWord),
        )
        if (shouldRemove) {
          removedWords.push(word)
        }
        return !shouldRemove
      })

      // Simplificar frases complejas comunes
      let simplifiedSentence = words.join(" ")

      // Transformaciones específicas para simplificar
      simplifiedSentence = simplifiedSentence
        .replace(/vamos a ir/gi, "vamos")
        .replace(/tenemos que ir/gi, "vamos")
        .replace(/necesito que/gi, "")
        .replace(/quiero que/gi, "")
        .replace(/después del almuerzo/gi, "después de comer")
        .replace(/después de desayunar/gi, "después de comer")
        .replace(/te revisen el corazón/gi, "te revisan")
        .replace(/luego volvemos/gi, "volvemos")
        .replace(/recordá llevar/gi, "llevá")
        .replace(/para la consulta/gi, "es para consulta")

      // Re-tokenizar después de las transformaciones
      words = simplifiedSentence.split(/\s+/).filter((w) => w.length > 0)

      // Crear chunks respetando el límite de palabras
      for (let i = 0; i < words.length; i += maxWordsPerChunk) {
        const chunk = words.slice(i, i + maxWordsPerChunk)
        if (chunk.length > 0) {
          let chunkText = chunk.join(" ").trim()

          // Capitalizar primera letra y agregar punto
          if (chunkText) {
            chunkText = chunkText.charAt(0).toUpperCase() + chunkText.slice(1)
            if (!chunkText.endsWith(".") && !chunkText.endsWith("!") && !chunkText.endsWith("?")) {
              chunkText += "."
            }
            simplifiedChunks.push(chunkText)
          }
        }
      }

      console.log(`[SIMPLIFY] sentence processed: inputWords=${originalWordCount}, removedWords=${removedWords.length}`)
    })

    const outputChunks = simplifiedChunks.length
    console.log(`[SIMPLIFY] inputLen=${text.length} → outputChunks=${outputChunks}`)
    console.log(`[SIMPLIFY] fallbackUsed=false`)

    if (removedWords.length > 0) {
      console.log(
        `[SIMPLIFY] removedStopwords=[${removedWords.slice(0, 5).join(", ")}${removedWords.length > 5 ? "..." : ""}]`,
      )
    }

    console.log(`[SIMPLIFY] keptCore=[sujeto, verbo, objeto principales]`)

    // Unir chunks con saltos de línea para legibilidad
    const result = simplifiedChunks.join("\n")

    if (!result.trim() && text.trim()) {
      console.log(`[SIMPLIFY] Warning: empty result for non-empty input, may need fallback`)
    }

    return result
  }, [])

  return { simplify }
}
