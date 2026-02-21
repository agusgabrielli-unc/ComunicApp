"use client"

import { useRouter, useSearchParams } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Suspense } from "react"
import Loading from "./loading"

export default function InstruccionesPage() {
  return (
    <div className="h-screen bg-[#FAF8F4] flex flex-col overflow-hidden pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]">
      <header className="bg-[#2B7A78] text-white py-3 px-4 flex items-center justify-center shrink-0 w-full">
        <h1 className="text-[clamp(18px,4vw,22px)] font-semibold text-center">ComunicApp</h1>
      </header>

      <div className="flex-1 flex flex-col items-center justify-center pt-3 px-6 pb-6">
        <Suspense fallback={<Loading />}>
          <InstruccionesContent />
        </Suspense>
      </div>
    </div>
  )
}

function InstruccionesContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const fromMain = searchParams.get("from") === "main"

  const handleContinue = () => {
    router.push("/")
  }

  return (
    <div className="max-w-md w-full bg-white rounded-3xl shadow-lg p-8 animate-fade-in">
      <h1 className="text-[clamp(22px,5vw,28px)] font-bold text-[#2B7A78] mb-6 text-center">¿Cómo usar la app?</h1>

      <ul className="space-y-4 mb-8 text-[#2E2E2E]">
        <li className="flex items-start gap-3">
          <div className="w-2 h-2 rounded-full bg-[#3AAFA9] mt-2 shrink-0" />
          <p className="text-[clamp(14px,3.5vw,16px)] leading-relaxed">
            Grabá o escribí tu mensaje en el cuadro principal.
          </p>
        </li>
        <li className="flex items-start gap-3">
          <div className="w-2 h-2 rounded-full bg-[#3AAFA9] mt-2 shrink-0" />
          <p className="text-[clamp(14px,3.5vw,16px)] leading-relaxed">
            Tocá el botón violeta (IA) si querés simplificar el texto.
          </p>
        </li>
        <li className="flex items-start gap-3">
          <div className="w-2 h-2 rounded-full bg-[#3AAFA9] mt-2 shrink-0" />
          <p className="text-[clamp(14px,3.5vw,16px)] leading-relaxed">
            Elegí la pestaña que quieras leer: Transcripción o Simplificación.
          </p>
        </li>
        <li className="flex items-start gap-3">
          <div className="w-2 h-2 rounded-full bg-[#3AAFA9] mt-2 shrink-0" />
          <p className="text-[clamp(14px,3.5vw,16px)] leading-relaxed">
            Presioná Reproducir para que el celular hable por vos.
          </p>
        </li>
        <li className="flex items-start gap-3">
          <div className="w-2 h-2 rounded-full bg-[#3AAFA9] mt-2 shrink-0" />
          <p className="text-[clamp(14px,3.5vw,16px)] leading-relaxed">
            Usá las Respuestas Rápidas para contestar al instante.
          </p>
        </li>
      </ul>

      <Button
        onClick={handleContinue}
        className="w-full bg-[#2B7A78] hover:bg-[#236663] text-white font-semibold py-6 rounded-2xl text-[clamp(15px,3.8vw,18px)] shadow-md transition-all duration-200"
      >
        Entendido
      </Button>
    </div>
  )
}
