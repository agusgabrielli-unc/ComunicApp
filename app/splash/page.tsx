"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"
import Image from "next/image"

export default function SplashPage() {
  const router = useRouter()

  useEffect(() => {
    const timer = setTimeout(() => {
      router.push("/settings")
    }, 1300)

    return () => clearTimeout(timer)
  }, [router])

  return (
    <div className="h-screen bg-[#2B7A78] flex items-start justify-center pt-40 animate-fade-in">
      <div className="max-w-md mx-auto px-4 w-full flex flex-col items-center gap-4">
        <div className="w-[clamp(240px,55vw,400px)] h-[clamp(240px,55vw,400px)] bg-white/10 rounded-full flex items-center justify-center">
          <Image
            src="/images/logo-vectorized.png"
            alt="ComunicApp logo"
            width={280}
            height={280}
            className="w-[clamp(160px,38vw,280px)] h-[clamp(160px,38vw,280px)] object-contain"
            priority
          />
        </div>
        <h1 className="text-white text-[clamp(26px,6.5vw,36px)] font-bold text-center">ComunicApp</h1>
      </div>
    </div>
  )
}
