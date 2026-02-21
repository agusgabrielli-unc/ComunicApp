"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { useAppStore } from "@/lib/store"
import { startRecording, stopRecording, transcribe } from "@/lib/stt"
import { simplify } from "@/lib/simplify"
import { synthesize } from "@/lib/tts"
import { toast } from "@/components/toaster"
import {
  MicIcon,
  SparklesIcon,
  PlayIcon,
  PauseIcon,
  SettingsIcon,
  CheckIcon,
  XIcon,
  HelpCircleIcon,
  RotateCcwIcon,
  SquareIcon,
} from "@/components/icons"

export default function MainPage() {
  const router = useRouter()
  const { session, settings, updateSession } = useAppStore()
  const [isLoading, setIsLoading] = useState(false)
  const [isPlaying, setIsPlaying] = useState(false)
  const [isTranscribing, setIsTranscribing] = useState(false)

  useEffect(() => {
    const stored = localStorage.getItem("communication-app-settings")
    if (!stored) {
      router.push("/splash")
      return
    }
  }, [router])

  const handleRecord = async () => {
    if (session.isRecording) {
      // Stop recording
      updateSession({ isRecording: false })
      setIsTranscribing(true)

      try {
        const blob = await stopRecording()
        console.log("[v0] Recording stopped, blob size:", blob.size, "type:", blob.type)
        
        updateSession({ audioBlob: blob })
        
        // Transcribe the audio
        const transcript = await transcribe(blob)
        updateSession({
          transcript,
          activeTab: "transcripcion",
        })
        toast("Transcripción completada", "success")
      } catch (error) {
        console.error("[v0] Recording/transcription error:", error)
        toast((error as Error).message, "error")
      } finally {
        setIsTranscribing(false)
      }
    } else {
      // Start recording
      try {
        await startRecording()
        updateSession({ isRecording: true, transcript: "", simplified: "" })
        toast("Grabación iniciada", "success")
      } catch (error) {
        console.error("[v0] Start recording error:", error)
        toast((error as Error).message, "error")
      }
    }
  }

  const handleSimplify = async () => {
    if (!session.transcript) {
      toast("Primero necesitás grabar algo", "error")
      return
    }

    setIsLoading(true)
    try {
      const simplified = await simplify(session.transcript)
      updateSession({ simplified, activeTab: "simplificacion" })
      toast("Texto simplificado", "success")
    } catch (error) {
      toast((error as Error).message, "error")
    } finally {
      setIsLoading(false)
    }
  }

  const handlePlay = async () => {
    const text = session.activeTab === "transcripcion" ? session.transcript : session.simplified

    if (!text) {
      toast("No hay texto para reproducir", "error")
      return
    }

    setIsPlaying(true)
    try {
      await synthesize(text, settings)
      toast("Reproducción completada", "success")
    } catch (error) {
      toast((error as Error).message, "error")
    } finally {
      setIsPlaying(false)
    }
  }

  const handleQuickReply = async (text: string) => {
    setIsPlaying(true)
    try {
      await synthesize(text, settings)
    } catch (error) {
      toast((error as Error).message, "error")
    } finally {
      setIsPlaying(false)
    }
  }

  const handleManualInput = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const text = e.target.value
    if (session.activeTab === "transcripcion") {
      updateSession({ transcript: text })
    } else {
      updateSession({ simplified: text })
    }
  }

  const displayText = session.activeTab === "transcripcion" ? session.transcript : session.simplified
  const isRecordingOrTranscribing = session.isRecording || isTranscribing

  return (
    <div className="h-screen bg-[#FAF8F4] flex flex-col overflow-hidden pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]">
      <header className="bg-[#2B7A78] text-white py-3 px-4 flex items-center justify-between shrink-0 w-full">
        <button
          onClick={() => router.push("/instrucciones?from=main")}
          className="hover:opacity-80 transition-opacity p-1"
          aria-label="Instrucciones"
        >
          <HelpCircleIcon className="w-6 h-6" />
        </button>
        <h1 className="text-[clamp(18px,4vw,22px)] font-semibold text-center">ComunicApp</h1>
        <button
          onClick={() => router.push("/settings")}
          className="hover:opacity-80 transition-opacity p-1"
          aria-label="Configuraciones"
        >
          <SettingsIcon className="w-6 h-6" />
        </button>
      </header>

      <div className="max-w-md mx-auto w-full h-full flex flex-col min-h-0">
        <main className="flex-1 flex flex-col p-4 gap-3 overflow-hidden min-h-0">
          <div className="flex flex-col items-center gap-3 shrink-0">
            <div className="flex gap-6">
              <button
                onClick={handleRecord}
                disabled={isLoading || isTranscribing}
                style={{
                  width: "clamp(90px, 20vw, 120px)",
                  height: "clamp(90px, 20vw, 120px)",
                }}
                className={`rounded-full flex items-center justify-center shadow-md hover:shadow-lg transition-all ease-in-out duration-200 ${
                  session.isRecording ? "bg-red-600 animate-pulse" : "bg-[#F76C5E]"
                } disabled:opacity-50`}
                aria-label={session.isRecording ? "Detener grabación" : "Grabar"}
              >
                {isTranscribing ? (
                  <div className="w-[clamp(36px,8vw,48px)] h-[clamp(36px,8vw,48px)] border-4 border-white border-t-transparent rounded-full animate-spin" />
                ) : session.isRecording ? (
                  <SquareIcon className="w-[clamp(36px,8vw,48px)] h-[clamp(36px,8vw,48px)] text-white" />
                ) : (
                  <MicIcon className="w-[clamp(36px,8vw,48px)] h-[clamp(36px,8vw,48px)] text-white" />
                )}
              </button>
              <button
                onClick={handleSimplify}
                disabled={isLoading || !session.transcript || isRecordingOrTranscribing}
                style={{
                  width: "clamp(90px, 20vw, 120px)",
                  height: "clamp(90px, 20vw, 120px)",
                }}
                className="rounded-full bg-[#A985FF] flex items-center justify-center shadow-md hover:shadow-lg transition-all ease-in-out duration-200 disabled:opacity-50"
                aria-label="Simplificar"
              >
                {isLoading ? (
                  <div className="w-[clamp(36px,8vw,48px)] h-[clamp(36px,8vw,48px)] border-4 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <SparklesIcon className="w-[clamp(36px,8vw,48px)] h-[clamp(36px,8vw,48px)] text-white" />
                )}
              </button>
            </div>

            <div className="w-full bg-white rounded-3xl shadow-md p-4">
              <div className="relative bg-gradient-to-r from-[#5CCFB8] to-[#3AAFA9] rounded-full p-1 mb-3">
                <div className="grid grid-cols-2 gap-1">
                  <button
                    onClick={() => updateSession({ activeTab: "transcripcion" })}
                    className={`px-3 py-2 rounded-full text-[clamp(11px,2.8vw,13px)] font-medium transition-all ease-in-out duration-200 ${
                      session.activeTab === "transcripcion"
                        ? "bg-[#2B7A78] text-white shadow-sm"
                        : "bg-transparent text-white/90"
                    }`}
                  >
                    Transcripción
                  </button>
                  <button
                    onClick={() => updateSession({ activeTab: "simplificacion" })}
                    disabled={!session.simplified}
                    className={`px-3 py-2 rounded-full text-[clamp(11px,2.8vw,13px)] font-medium transition-all ease-in-out duration-200 disabled:opacity-50 ${
                      session.activeTab === "simplificacion"
                        ? "bg-[#2B7A78] text-white shadow-sm"
                        : "bg-transparent text-white/90"
                    }`}
                  >
                    Simplificación
                  </button>
                </div>
              </div>

              <textarea
                value={isTranscribing ? "Transcribiendo..." : (displayText || "")}
                onChange={handleManualInput}
                disabled={isLoading || isTranscribing}
                placeholder="Escribí aquí o grabá para transcribir..."
                style={{ height: "clamp(80px, 14vh, 130px)" }}
                className="w-full px-3 py-2 text-center text-[clamp(13px,3.2vw,15px)] leading-relaxed text-[#2E2E2E] placeholder:text-gray-400 border-none focus:outline-none focus:ring-2 focus:ring-[#3AAFA9] rounded-xl resize-none disabled:opacity-50"
              />
            </div>

            <button
              onClick={handlePlay}
              disabled={isPlaying || (!session.transcript && !session.simplified) || isRecordingOrTranscribing}
              style={{
                width: "clamp(60px, 13vw, 76px)",
                height: "clamp(60px, 13vw, 76px)",
              }}
              className="rounded-full bg-[#3AAFA9] flex items-center justify-center shadow-md hover:shadow-lg transition-all ease-in-out duration-200 disabled:opacity-50"
              aria-label={isPlaying ? "Reproduciendo" : "Reproducir"}
            >
              {isPlaying ? (
                <PauseIcon className="w-[clamp(22px,4.5vw,28px)] h-[clamp(22px,4.5vw,28px)] text-white" fill="white" />
              ) : (
                <PlayIcon
                  className="w-[clamp(22px,4.5vw,28px)] h-[clamp(22px,4.5vw,28px)] text-white ml-0.5"
                  fill="white"
                />
              )}
            </button>
          </div>

          <div className="flex flex-col min-h-0 mt-3">
            <h2 className="text-center text-[#2E2E2E] font-semibold mb-2 text-[clamp(14px,3.4vw,16px)]">
              Respuestas Rápidas
            </h2>

            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => handleQuickReply("Sí")}
                disabled={isPlaying}
                className="bg-[#5CB85C] rounded-2xl p-2 h-[72px] flex items-center justify-center hover:opacity-90 transition-all ease-in-out duration-200 shadow-md disabled:opacity-50"
                aria-label="Decir Sí"
              >
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-full bg-white/30 flex items-center justify-center shrink-0">
                    <CheckIcon className="w-5 h-5 text-white" strokeWidth={3} />
                  </div>
                  <span className="text-white font-semibold text-[clamp(14px,3.6vw,16px)]">Sí</span>
                </div>
              </button>

              <button
                onClick={() => handleQuickReply("No")}
                disabled={isPlaying}
                className="bg-[#E65A5A] rounded-2xl p-2 h-[72px] flex items-center justify-center hover:opacity-90 transition-all ease-in-out duration-200 shadow-md disabled:opacity-50"
                aria-label="Decir No"
              >
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-full bg-white/30 flex items-center justify-center shrink-0">
                    <XIcon className="w-5 h-5 text-white" strokeWidth={3} />
                  </div>
                  <span className="text-white font-semibold text-[clamp(13px,3.6vw,16px)]">No</span>
                </div>
              </button>

              <button
                onClick={() => handleQuickReply("¿Entendiste?")}
                disabled={isPlaying}
                className="bg-[#3AAFA9] rounded-2xl p-2 h-[72px] flex items-center justify-center hover:opacity-90 transition-all ease-in-out duration-200 shadow-md disabled:opacity-50"
                aria-label="Decir ¿Entendiste?"
              >
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-full bg-white/30 flex items-center justify-center shrink-0">
                    <HelpCircleIcon className="w-5 h-5 text-white" strokeWidth={3} />
                  </div>
                  <span className="text-white font-semibold text-[clamp(13px,3.4vw,15px)] text-center">
                    ¿Entendiste?
                  </span>
                </div>
              </button>

              <button
                onClick={() => handleQuickReply("Repetime")}
                disabled={isPlaying}
                className="bg-[#A985FF] rounded-2xl p-2 h-[72px] flex items-center justify-center hover:opacity-90 transition-all ease-in-out duration-200 shadow-md disabled:opacity-50"
                aria-label="Decir Repetime"
              >
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-full bg-white/30 flex items-center justify-center shrink-0">
                    <RotateCcwIcon className="w-5 h-5 text-white" strokeWidth={3} />
                  </div>
                  <span className="text-white font-semibold text-[clamp(13px,3.4vw,15px)] text-center">Repetime</span>
                </div>
              </button>
            </div>
          </div>
        </main>
      </div>
    </div>
  )
}
