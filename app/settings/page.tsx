"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { useAppStore } from "@/lib/store"
import { synthesize } from "@/lib/tts"
import { toast } from "@/components/toaster"

const STORAGE_KEY = "communication-app-settings"

export default function SettingsPage() {
  const router = useRouter()
  const { settings, updateSettings } = useAppStore()

  const [speed, setSpeed] = useState(settings.speed)
  const [pauseWords, setPauseWords] = useState(settings.pauseWords)
  const [pauseSentences, setPauseSentences] = useState(settings.pauseSentences)
  const [volume, setVolume] = useState(settings.volume ?? 1.0)
  const [isTesting, setIsTesting] = useState(false)

  // Load persisted settings from localStorage on mount
  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (stored) {
      try {
        const parsed = JSON.parse(stored)
        if (parsed.speed !== undefined) setSpeed(parsed.speed)
        if (parsed.pauseWords !== undefined) setPauseWords(parsed.pauseWords)
        if (parsed.pauseSentences !== undefined) setPauseSentences(parsed.pauseSentences)
        if (parsed.volume !== undefined) setVolume(parsed.volume)
      } catch (e) {
        console.error("Failed to load settings from localStorage", e)
      }
    }
  }, [])

  // Save to localStorage whenever sliders change
  useEffect(() => {
    const current = { speed, pauseWords, pauseSentences, volume }
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...settings, ...current }))
  }, [speed, pauseWords, pauseSentences, volume, settings])

  const handleTest = async () => {
    setIsTesting(true)
    try {
      await synthesize("Esto es una prueba. Contestáme ENTIENDO si comprendés lo que escuchás.", { speed, pauseWords, pauseSentences, volume, hasConfigured: true })
      toast("Reproducción de prueba", "success")
    } catch (error) {
      toast((error as Error).message, "error")
    } finally {
      setIsTesting(false)
    }
  }

  const handleSave = () => {
    updateSettings({
      speed,
      pauseWords,
      pauseSentences,
      volume,
      hasConfigured: true,
    })
    toast("Configuraciones guardadas", "success")
    router.push("/instrucciones")
  }

  return (
    <div className="h-screen bg-[#FAF8F4] flex flex-col overflow-hidden pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]">
      <header className="bg-[#2B7A78] text-white py-3 px-4 flex items-center justify-center shrink-0 w-full">
        <h1 className="text-[clamp(18px,4vw,22px)] font-semibold text-center">Configuraciones</h1>
      </header>

      <div className="max-w-md mx-auto w-full h-full flex flex-col px-4">
        <main className="flex-1 flex flex-col py-5 overflow-hidden">
          <div className="flex-1 flex flex-col bg-white rounded-3xl shadow-md p-5 overflow-y-auto">
            <div className="space-y-6">
              {/* Block 1: Adjust parameters */}
              <div className="space-y-3">
                <div className="flex items-start gap-3 mb-4">
                  <span className="text-2xl font-bold text-[#2B7A78]">1.</span>
                  <p className="text-[#2E2E2E] text-[clamp(15px,3.7vw,18px)] leading-relaxed">
                    Ajustá los controles (velocidad y pausas) hasta que el audio sea claro para el usuario.
                  </p>
                </div>

                <div className="space-y-4 pl-8">
                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <label htmlFor="speed" className="font-medium text-[#2E2E2E] text-[clamp(14px,3.4vw,16px)]">
                        Velocidad:
                      </label>
                      <span className="text-[#2B7A78] font-semibold text-sm bg-white border-2 border-[#3AAFA9] px-3 py-1 rounded-full">
                        {speed.toFixed(1)}x
                      </span>
                    </div>
                    <input
                      id="speed"
                      type="range"
                      min="0.3"
                      max="1.4"
                      step="0.05"
                      value={speed}
                      onChange={(e) => setSpeed(Number.parseFloat(e.target.value))}
                      className="w-full h-2 bg-[#E0E0E0] rounded-lg appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-5 [&::-webkit-slider-thumb]:h-5 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-[#2B7A78] [&::-webkit-slider-thumb]:cursor-pointer [&::-moz-range-thumb]:w-5 [&::-moz-range-thumb]:h-5 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:bg-[#2B7A78] [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:cursor-pointer"
                      aria-label="Velocidad"
                    />
                  </div>

                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <label htmlFor="pause-words" className="font-medium text-[#2E2E2E] text-[clamp(14px,3.4vw,16px)]">
                        Pausa entre palabras:
                      </label>
                      <span className="text-[#2B7A78] font-semibold text-sm bg-white border-2 border-[#3AAFA9] px-3 py-1 rounded-full">
                        {pauseWords} ms
                      </span>
                    </div>
                    <input
                      id="pause-words"
                      type="range"
                      min="0"
                      max="1500"
                      step="50"
                      value={pauseWords}
                      onChange={(e) => setPauseWords(Number.parseInt(e.target.value))}
                      className="w-full h-2 bg-[#E0E0E0] rounded-lg appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-5 [&::-webkit-slider-thumb]:h-5 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-[#2B7A78] [&::-webkit-slider-thumb]:cursor-pointer [&::-moz-range-thumb]:w-5 [&::-moz-range-thumb]:h-5 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:bg-[#2B7A78] [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:cursor-pointer"
                      aria-label="Pausa entre palabras"
                    />
                  </div>

                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <label
                        htmlFor="pause-sentences"
                        className="font-medium text-[#2E2E2E] text-[clamp(14px,3.4vw,16px)]"
                      >
                        Pausa entre frases:
                      </label>
                      <span className="text-[#2B7A78] font-semibold text-sm bg-white border-2 border-[#3AAFA9] px-3 py-1 rounded-full">
                        {pauseSentences} ms
                      </span>
                    </div>
                    <input
                      id="pause-sentences"
                      type="range"
                      min="0"
                      max="3000"
                      step="100"
                      value={pauseSentences}
                      onChange={(e) => setPauseSentences(Number.parseInt(e.target.value))}
                      className="w-full h-2 bg-[#E0E0E0] rounded-lg appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-5 [&::-webkit-slider-thumb]:h-5 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-[#2B7A78] [&::-webkit-slider-thumb]:cursor-pointer [&::-moz-range-thumb]:w-5 [&::-moz-range-thumb]:h-5 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:bg-[#2B7A78] [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:cursor-pointer"
                      aria-label="Pausa entre frases"
                    />
                  </div>

                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <label
                        htmlFor="volume"
                        className="font-medium text-[#2E2E2E] text-[clamp(14px,3.4vw,16px)]"
                      >
                        Amplitud / Volumen:
                      </label>
                      <span className="text-[#2B7A78] font-semibold text-sm bg-white border-2 border-[#3AAFA9] px-3 py-1 rounded-full">
                        {volume.toFixed(1)}x
                      </span>
                    </div>
                    <input
                      id="volume"
                      type="range"
                      min="0.5"
                      max="2.0"
                      step="0.1"
                      value={volume}
                      onChange={(e) => setVolume(Number.parseFloat(e.target.value))}
                      className="w-full h-2 bg-[#E0E0E0] rounded-lg appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-5 [&::-webkit-slider-thumb]:h-5 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-[#2B7A78] [&::-webkit-slider-thumb]:cursor-pointer [&::-moz-range-thumb]:w-5 [&::-moz-range-thumb]:h-5 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:bg-[#2B7A78] [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:cursor-pointer"
                      aria-label="Amplitud / Volumen"
                    />
                  </div>
                </div>
              </div>

              {/* Block 2: Test audio */}
              <div className="space-y-3">
                <div className="flex items-start gap-3 mb-4">
                  <span className="text-2xl font-bold text-[#2B7A78]">2.</span>
                  <p className="text-[#2E2E2E] text-[clamp(15px,3.7vw,18px)] leading-relaxed">
                    Tocá Probar. Si el usuario comprende el audio, pasá al 3. Si no, volvé a ajustar arriba.
                  </p>
                </div>

                <div className="pl-8">
                  <button
                    onClick={handleTest}
                    disabled={isTesting}
                    className="w-full py-3 bg-[#F76C5E] text-white font-semibold rounded-2xl hover:opacity-90 transition-all ease-in-out duration-200 disabled:opacity-50 shadow-md h-12"
                  >
                    {isTesting ? "PROBANDO..." : "PROBAR"}
                  </button>
                </div>
              </div>

              {/* Block 3: Save and continue */}
              <div className="space-y-3">
                <div className="flex items-start gap-3 mb-4">
                  <span className="text-2xl font-bold text-[#2B7A78]">3.</span>
                  <p className="text-[#2E2E2E] text-[clamp(15px,3.7vw,18px)] leading-relaxed">
                    Guardá todo para empezar a usar la app.
                  </p>
                </div>

                <div className="pl-8">
                  <button
                    onClick={handleSave}
                    className="w-full py-3 bg-[#6EC4E8] text-white font-semibold rounded-2xl hover:opacity-90 transition-all ease-in-out duration-200 shadow-md h-12"
                  >
                    GUARDAR Y USAR
                  </button>
                </div>
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  )
}
