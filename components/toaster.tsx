"use client"

import { useEffect, useState } from "react"

interface Toast {
  id: string
  message: string
  type: "success" | "error" | "info"
}

let toastListeners: ((toast: Toast) => void)[] = []

export function toast(message: string, type: "success" | "error" | "info" = "info") {
  const toast: Toast = {
    id: Math.random().toString(36).substring(7),
    message,
    type,
  }
  toastListeners.forEach((listener) => listener(toast))
}

export function Toaster() {
  const [toasts, setToasts] = useState<Toast[]>([])

  useEffect(() => {
    const listener = (toast: Toast) => {
      setToasts((prev) => [...prev, toast])
      
      // Auto-remove after 3 seconds
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== toast.id))
      }, 3000)
    }

    toastListeners.push(listener)
    return () => {
      toastListeners = toastListeners.filter((l) => l !== listener)
    }
  }, [])

  if (toasts.length === 0) return null

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={`px-4 py-3 rounded-xl shadow-lg text-white text-sm font-medium animate-fade-in ${
            toast.type === "success"
              ? "bg-[#5CB85C]"
              : toast.type === "error"
                ? "bg-[#E65A5A]"
                : "bg-[#3AAFA9]"
          }`}
        >
          {toast.message}
        </div>
      ))}
    </div>
  )
}
