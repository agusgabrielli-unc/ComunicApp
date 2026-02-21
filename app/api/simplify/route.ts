import { type NextRequest, NextResponse } from "next/server"
import { generateText } from "ai"
import { createOpenAI } from "@ai-sdk/openai"

export async function POST(request: NextRequest) {
  try {
    const { text } = await request.json()

    if (!text || typeof text !== "string") {
      return NextResponse.json({ error: "Se requiere un texto válido" }, { status: 400 })
    }

    const apiKey = process.env.OPENAI_API_KEY
    if (!apiKey) {
      return NextResponse.json({ error: "No se pudo simplificar. Verificá la API Key en Vercel." }, { status: 400 })
    }

    // Create OpenAI provider with explicit API key
    const openai = createOpenAI({
      apiKey: apiKey,
      compatibility: "strict",
    })

    const systemPrompt = `Eres un simplificador de instrucciones para un usuario con deterioro cognitivo.
REGLAS ESTRICTAS:
1) No inventes ni agregues contenido: no saludos, no preguntas, no opiniones.
2) Conserva el sentido del texto original y su orden temporal.
3) Divide en frases cortas de máx. 5–6 palabras (no más).
4) Elimina conectores y detalles secundarios ("porque", "quiero que…", etc.).
5) Usa español neutro, modo enunciativo. Sin primera persona salvo que esté en el original y sea crucial.
6) Corrige gramática si queda incorrecta tras simplificar.
7) Cada frase en una línea, con punto final obligatorio.
8) No repitas información.
9) No fragmentes sustantivos ("del corazón" NO va solo en una línea).
10) Mantén estructura Sujeto → Acción → Resultado siempre que sea posible.

FORMATO DE SALIDA:
Devuelve SOLO JSON con esta forma exacta (sin texto adicional):
{ "lines": ["Frase 1.", "Frase 2.", "Frase 3."] }

EJEMPLO OBLIGATORIO:
Original: "Walter, hoy vamos a ir al médico después del almuerzo porque quiero que te revisen el corazón y luego volvemos a casa."
Salida correcta:
{ "lines": ["Walter, vamos al médico.", "Después de comer.", "Te revisan.", "Luego volvemos a casa."] }`

    const { text: simplified } = await generateText({
      model: openai("gpt-4o-mini"),
      system: systemPrompt,
      prompt: `Texto a simplificar: "${text}"`,
      temperature: 0.2,
      maxTokens: 400,
    })

    // Parse the JSON response from the model
    console.log("[API] Raw simplified text:", simplified)
    
    try {
      const parsed = JSON.parse(simplified)
      console.log("[API] Parsed JSON:", parsed)
      if (parsed.lines && Array.isArray(parsed.lines)) {
        return NextResponse.json({ lines: parsed.lines })
      }
      // If parsed but no lines array, treat as plain text
      const lines = simplified
        .split("\n")
        .map((line: string) => line.trim())
        .filter((line: string) => line.length > 0)
      return NextResponse.json({ lines })
    } catch (parseError) {
      console.log("[API] JSON parse failed, using fallback:", parseError)
      // If parsing fails, split by newlines as fallback
      const lines = simplified
        .split("\n")
        .map((line: string) => line.trim())
        .filter((line: string) => line.length > 0)
      return NextResponse.json({ lines })
    }
  } catch (error) {
    console.error("[API] Error in /api/simplify:", error)
    return NextResponse.json({ error: "Error interno del servidor al simplificar el texto" }, { status: 500 })
  }
}
