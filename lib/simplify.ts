"use client"

export async function simplify(text: string): Promise<string> {
  console.log("[SIMPLIFY] Starting simplification for:", text)

  try {
    const response = await fetch("/api/simplify", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ text, maxWordsPerChunk: 5 }),
    })

    if (!response.ok) {
      const error = await response.text()
      throw new Error(error || "Error en la simplificación")
    }

    const data = await response.json()
    console.log("[SIMPLIFY] Result:", data)

    // Handle JSON response format
    if (data.lines && Array.isArray(data.lines)) {
      return data.lines.join("\n")
    }

    if (data.simplified) {
      return data.simplified
    }

    return data.text || text
  } catch (error) {
    console.error("[SIMPLIFY] Error:", error)
    throw new Error("Error al simplificar el texto. Intenta de nuevo.")
  }
}
