"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Slider } from "@/components/ui/slider"
import { Label } from "@/components/ui/label"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Mic, Play, Pause, Upload, Square } from "lucide-react"
import { useSpeechRecognition } from "@/hooks/use-speech-recognition"
import { useTextToSpeech, segmentOriginal } from "@/hooks/use-text-to-speech"
import { useRemoteSimplify } from "@/hooks/use-remote-simplify"
import { QuickRepliesScreen } from "@/components/quick-replies-screen"

export function AudioRecorder() {
  const [editableTranscript, setEditableTranscript] = useState("")
  const [simplifiedTranscript, setSimplifiedTranscript] = useState("")
  const [recordingTime, setRecordingTime] = useState(0)

  const [isWalterMode, setIsWalterMode] = useState(false)
  const [maxWordsPerChunk, setMaxWordsPerChunk] = useState(5)

  const {
    isSupported: sttSupported,
    isListening,
    transcript,
    interimTranscript,
    error: sttError,
    startListening,
    stopListening,
    resetTranscript,
  } = useSpeechRecognition()

  const {
    isSupported: ttsSupported,
    isSpeaking,
    isPaused,
    selectedVoice,
    rate,
    femaleVoice,
    voiceMessage,
    isWalterMode: ttsWalterMode,
    interWordPauseMs,
    interPhrasePauseMs,
    updateInterWordPauseMs,
    updateInterPhrasePauseMs,
    setIsWalterMode: setTtsWalterMode,
    setRate,
    speak,
    speakSequenced,
    pause,
    resume,
    stop,
  } = useTextToSpeech()

  const { simplify: remoteSimplify, isLoading: isSimplifying } = useRemoteSimplify()

  useEffect(() => {
    if (transcript) {
      setEditableTranscript(transcript)
    }
  }, [transcript])

  useEffect(() => {
    if (isWalterMode && editableTranscript.trim() && !isSimplifying) {
      handleRemoteSimplification(editableTranscript)
    }
  }, [editableTranscript, isWalterMode])

  const handleRemoteSimplification = async (text: string) => {
    if (!text.trim()) return

    console.log(`[REMOTE_SIMPLIFY] Starting simplification for: "${text}"`)
    setSimplifiedTranscript("Simplificando con IA...")

    try {
      const simplified = await remoteSimplify(text, { maxWordsPerChunk })
      console.log(`[UI] simplified result: "${simplified}"`)
      setSimplifiedTranscript(simplified)
      console.log(`[UI] simplifiedPanel updated (readOnly=true)`)
    } catch (error) {
      console.error(`[REMOTE_SIMPLIFY] Error:`, error)
      setSimplifiedTranscript("Error al simplificar el texto. Verificá la conexión.")
    }
  }

  const handleReSimplify = async () => {
    if (editableTranscript.trim()) {
      await handleRemoteSimplification(editableTranscript)
    }
  }

  const handleTestSimplification = async () => {
    const testText =
      "Walter, hoy vamos a ir al médico después del almuerzo porque quiero que te revisen el corazón y luego volvemos a casa."

    console.log(`[TEST_SIMPLIFY] Testing with: "${testText}"`)
    const result = await remoteSimplify(testText, { maxWordsPerChunk })
    setSimplifiedTranscript(result)
    console.log(`[TEST_SIMPLIFY] Result: "${result}"`)
  }

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins}:${secs.toString().padStart(2, "0")}`
  }

  const handleRecordToggle = () => {
    console.log(`[UI] handleRecordToggle called, isListening: ${isListening}`)

    if (isListening) {
      console.log("[UI] stopping recording")
      stopListening()
    } else {
      console.log("[UI] starting recording, resetting transcript")
      resetTranscript()
      startListening()
    }
  }

  const handlePlayToggle = () => {
    if (!editableTranscript.trim() && !simplifiedTranscript.trim()) return

    if (isSpeaking && !isPaused) {
      pause()
    } else if (isPaused) {
      resume()
    } else {
      // Determine source and lines to play
      if (isWalterMode && simplifiedTranscript.trim()) {
        // Try to parse as JSON first
        try {
          const parsed = JSON.parse(simplifiedTranscript)
          if (parsed.lines && Array.isArray(parsed.lines)) {
            console.log(`[TTS] play source=simplified mode=sequenced lines=${parsed.lines.length}`)
            speakSequenced(parsed.lines)
            return
          }
        } catch (e) {
          // Not JSON, try splitting by newlines
          const lines = simplifiedTranscript
            .split("\n")
            .map((line) => line.trim())
            .filter((line) => line.length > 0)

          if (lines.length > 0) {
            console.log(`[TTS] play source=simplified mode=sequenced lines=${lines.length}`)
            speakSequenced(lines)
            return
          }
        }
      }

      // Fallback: use original text with segmentation
      if (editableTranscript.trim()) {
        const lines = segmentOriginal(editableTranscript)
        console.log(`[TTS] play source=original mode=sequenced lines=${lines.length}`)
        speakSequenced(lines)
      }
    }
  }

  const getRecordingStatus = () => {
    if (isListening) {
      return interimTranscript ? "Procesando..." : "Escuchando..."
    }
    return "Listo"
  }

  return (
    <div className="min-h-screen bg-[#F5F1E8] p-4 md:p-6">
      <div className="max-w-7xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Card 1: Grabación (Amarillo) */}
          <div className="bg-[#FFD84D] rounded-[32px] shadow-[0_8px_32px_rgba(0,0,0,0.12)] border-4 border-black p-8">
            <div className="text-center space-y-8">
              <h2 className="text-2xl font-bold text-black">{getRecordingStatus()}</h2>

              <div className="flex justify-center">
                <div className="w-32 h-32 bg-gradient-to-b from-[#FF6B35] to-[#FF4D4D] rounded-full border-4 border-[#0066CC] flex items-center justify-center shadow-lg">
                  <Mic className="w-16 h-16 text-white" />
                </div>
              </div>

              <div className="space-y-4">
                <Button
                  onClick={handleRecordToggle}
                  disabled={!sttSupported}
                  className={`w-full h-14 rounded-full text-lg font-bold shadow-lg transition-all duration-200 ${
                    isListening
                      ? "bg-[#FF4D4D] hover:bg-red-600 text-white"
                      : "bg-[#FF4D4D] hover:bg-red-600 text-white"
                  }`}
                  aria-label={isListening ? "Detener grabación" : "Iniciar grabación"}
                >
                  {isListening ? "Detener" : "Grabar audio"}
                </Button>

                <Button
                  className="w-full h-14 bg-[#1E66F5] hover:bg-blue-600 text-white rounded-full text-lg font-bold shadow-lg"
                  aria-label="Subir archivo de audio"
                >
                  <Upload className="w-5 h-5 mr-2" />
                  Subir archivo de audio
                </Button>
              </div>

              {sttError && (
                <Alert className="bg-red-100 border-red-300 rounded-2xl">
                  <AlertDescription className="text-red-800 text-sm">{sttError}</AlertDescription>
                </Alert>
              )}

              {!sttSupported && (
                <Alert className="bg-orange-100 border-orange-300 rounded-2xl">
                  <AlertDescription className="text-orange-800 text-sm">
                    Tu navegador no soporta reconocimiento de voz.
                  </AlertDescription>
                </Alert>
              )}
            </div>
          </div>

          {/* Card 2: Transcripción (Beige) */}
          <div className="bg-[#F7EEDC] rounded-[32px] shadow-[0_8px_32px_rgba(0,0,0,0.12)] border-4 border-black p-8">
            <h2 className="text-2xl font-bold text-black mb-6">Transcripción</h2>

            <div className="space-y-6">
              <div className="bg-[#E8DCC0] rounded-2xl p-4 min-h-[120px] border-2 border-[#D4C4A0]">
                <Textarea
                  value={editableTranscript + (interimTranscript ? ` ${interimTranscript}` : "")}
                  onChange={(e) => {
                    console.log(`[UI] transcript textarea changed: "${e.target.value}"`)
                    setEditableTranscript(e.target.value)
                  }}
                  placeholder="bueno acá estamos probando a ver cómo funciona esta aplicación vamos a ver"
                  className="w-full h-full bg-transparent border-none resize-none text-black placeholder:text-gray-600 focus:ring-0 focus:outline-none text-base"
                  aria-describedby="transcript-help"
                />
              </div>

              <Button
                onClick={() => {
                  setIsWalterMode(true)
                  if (editableTranscript.trim()) {
                    handleRemoteSimplification(editableTranscript)
                  }
                }}
                disabled={!editableTranscript.trim() || isSimplifying}
                className="w-full h-14 bg-[#1E66F5] hover:bg-blue-600 text-white rounded-full text-lg font-bold shadow-lg"
              >
                {isSimplifying ? "Simplificando..." : "Simplificar"}
              </Button>

              <div className="flex justify-center">
                <div className="w-24 h-24 bg-gradient-to-b from-[#FFD84D] to-[#FFC107] rounded-full border-4 border-[#0066CC] flex items-center justify-center">
                  <div className="w-16 h-16 bg-[#FF6B35] rounded-full flex items-center justify-center">
                    <div className="w-2 h-2 bg-black rounded-full mr-1"></div>
                    <div className="w-2 h-2 bg-black rounded-full ml-1"></div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Card 3: Reproducción TTS (Celeste) */}
          <div className="bg-[#AEE1F9] rounded-[32px] shadow-[0_8px_32px_rgba(0,0,0,0.12)] border-4 border-black p-8">
            <h2 className="text-2xl font-bold text-black mb-6">Reproducción</h2>

            <div className="space-y-6">
              <div className="flex justify-center gap-4">
                <Button
                  onClick={handlePlayToggle}
                  disabled={!ttsSupported || (!editableTranscript.trim() && !simplifiedTranscript.trim())}
                  className="w-20 h-20 bg-[#1E66F5] hover:bg-blue-600 text-white rounded-full shadow-lg flex items-center justify-center"
                  aria-label={
                    isSpeaking && !isPaused
                      ? "Pausar reproducción"
                      : isPaused
                        ? "Reanudar reproducción"
                        : "Reproducir texto"
                  }
                >
                  {isSpeaking && !isPaused ? <Pause size={32} /> : <Play size={32} />}
                </Button>

                <Button
                  onClick={stop}
                  disabled={!ttsSupported || !isSpeaking}
                  className="w-20 h-20 bg-[#FF4D4D] hover:bg-red-600 text-white rounded-full shadow-lg flex items-center justify-center disabled:opacity-50 disabled:cursor-not-allowed"
                  aria-label="Detener reproducción"
                >
                  <Square size={32} />
                </Button>
              </div>

              <div className="text-black text-base leading-relaxed">
                {isWalterMode && simplifiedTranscript ? (
                  <div className="space-y-2">
                    {simplifiedTranscript.split("\n").map((line, index) => (
                      <p key={index} className="text-sm">
                        {line}
                      </p>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm">
                    {editableTranscript || "bueno acá estamos probando a ver cómo funciona esta aplicación vamos a ver"}
                  </p>
                )}
              </div>

              <div className="space-y-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label className="text-sm font-semibold text-black">Velocidad</Label>
                    <div className="w-4 h-4 bg-[#1E66F5] rounded-full"></div>
                  </div>
                  <Slider
                    value={[rate]}
                    onValueChange={(value) => setRate(value[0])}
                    min={0.01}
                    max={1.5}
                    step={0.01}
                    className="w-full"
                    aria-label="Control de velocidad de reproducción"
                  />
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label className="text-sm font-semibold text-black">Pausa entre palabras</Label>
                    <div className="w-4 h-4 bg-[#1E66F5] rounded-full"></div>
                  </div>
                  <Slider
                    value={[interWordPauseMs]}
                    onValueChange={(value) => updateInterWordPauseMs(value[0])}
                    min={150}
                    max={800}
                    step={50}
                    className="w-full"
                  />
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label className="text-sm font-semibold text-black">Pausa entre frases</Label>
                    <div className="w-4 h-4 bg-[#1E66F5] rounded-full"></div>
                  </div>
                  <Slider
                    value={[interPhrasePauseMs]}
                    onValueChange={(value) => updateInterPhrasePauseMs(value[0])}
                    min={400}
                    max={2000}
                    step={100}
                    className="w-full"
                  />
                </div>
              </div>

              <Button className="w-full h-12 bg-white hover:bg-gray-50 text-black rounded-full text-base font-semibold shadow-md border-2 border-gray-200">
                Velocidades
              </Button>

              {voiceMessage && (
                <div className="text-center text-sm text-black bg-white/50 p-3 rounded-xl">{voiceMessage}</div>
              )}

              {!ttsSupported && (
                <Alert className="bg-orange-100 border-orange-300 rounded-2xl">
                  <AlertDescription className="text-orange-800 text-sm">
                    Tu navegador no soporta síntesis de voz.
                  </AlertDescription>
                </Alert>
              )}
            </div>
          </div>

          <QuickRepliesScreen />
        </div>
      </div>
    </div>
  )
}
