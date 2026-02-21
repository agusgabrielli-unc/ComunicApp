"use client"

import { useTextToSpeech, RATE_MIN } from "@/hooks/use-text-to-speech"
import { MessageCircle, X, Check, RotateCcw } from "lucide-react"

const QUICK_REPLIES = [
  { text: "Sí", icon: Check },
  { text: "No", icon: X },
  { text: "¿Entendiste?", icon: MessageCircle },
  { text: "Repetime", icon: RotateCcw },
]

export function QuickRepliesScreen() {
  const { awaitStop, speakClassic, speakSequenced } = useTextToSpeech()

  const handlePlay = async (text: string) => {
    await awaitStop()

    const hasMultipleWords = text.trim().includes(" ")
    const mode = hasMultipleWords ? "sequenced" : "classic"

    console.log(`[QUICK] play "${text}" with rateOverride=RATE_MIN(${RATE_MIN}) mode=${mode}`)

    queueMicrotask(() => {
      const opts = { rateOverride: RATE_MIN }

      if (hasMultipleWords) {
        speakSequenced([text.trim()], opts)
      } else {
        speakClassic(text.trim(), opts)
      }
    })
  }

  return (
    <div className="bg-neutral-900 rounded-[32px] shadow-[0_8px_32px_rgba(0,0,0,0.12)] border-4 border-black p-8">
      <h2 className="text-2xl font-bold text-white mb-2 text-center">Respuestas rápidas</h2>

      <p className="text-sm text-neutral-400 mb-6 text-center">
        Estas respuestas se reproducen a velocidad lenta para mayor comprensión.
      </p>

      <div className="flex flex-col items-center justify-center w-full max-w-sm mx-auto">
        <div className="flex flex-col gap-4 md:gap-6 w-full">
          {QUICK_REPLIES.map((reply) => {
            const Icon = reply.icon
            return (
              <button
                key={reply.text}
                onClick={() => handlePlay(reply.text)}
                className="flex flex-col items-center justify-center gap-2 
                           bg-white text-neutral-900 rounded-2xl ring-2 ring-[#575BFF]
                           shadow-md w-full h-28 md:h-32
                           focus:outline-none focus:ring-4 focus:ring-[#575BFF]/50
                           hover:shadow-lg active:scale-[0.98] transition-all duration-200"
                aria-label={`Reproducir: ${reply.text}`}
              >
                <Icon className="h-10 w-10 text-[#575BFF]" strokeWidth={2.5} aria-hidden="true" />

                <span className="text-base md:text-lg font-semibold text-center leading-tight break-words px-2">
                  {reply.text}
                </span>
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}
