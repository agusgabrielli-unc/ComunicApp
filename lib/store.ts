"use client"

import { create } from "zustand"

export interface Settings {
  speed: number
  pauseWords: number
  pauseSentences: number
  volume: number
  hasConfigured: boolean
}

export interface Session {
  isRecording: boolean
  transcript: string
  simplified: string
  audioBlob: Blob | null
  activeTab: "transcripcion" | "simplificacion"
}

interface AppState {
  settings: Settings
  session: Session
  updateSettings: (settings: Partial<Settings>) => void
  updateSession: (session: Partial<Session>) => void
  resetSession: () => void
}

const STORAGE_KEY = "communication-app-settings"

const defaultSettings: Settings = {
  speed: 0.8,
  pauseWords: 200,
  pauseSentences: 600,
  volume: 1.0,
  hasConfigured: false,
}

const defaultSession: Session = {
  isRecording: false,
  transcript: "",
  simplified: "",
  audioBlob: null,
  activeTab: "transcripcion",
}

// Load initial settings from localStorage
const loadSettings = (): Settings => {
  if (typeof window === "undefined") return defaultSettings
  
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (stored) {
      const parsed = JSON.parse(stored)
      return { ...defaultSettings, ...parsed }
    }
  } catch (e) {
    console.error("Failed to load settings from localStorage", e)
  }
  return defaultSettings
}

export const useAppStore = create<AppState>((set, get) => ({
  settings: typeof window !== "undefined" ? loadSettings() : defaultSettings,
  session: defaultSession,
  
  updateSettings: (newSettings) => {
    set((state) => {
      const updatedSettings = { ...state.settings, ...newSettings }
      // Persist to localStorage
      if (typeof window !== "undefined") {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedSettings))
      }
      return { settings: updatedSettings }
    })
  },
  
  updateSession: (newSession) => {
    set((state) => ({
      session: { ...state.session, ...newSession }
    }))
  },
  
  resetSession: () => {
    set({ session: defaultSession })
  },
}))
