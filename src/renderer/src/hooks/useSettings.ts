import { create } from 'zustand'
import type { Setting } from '@shared/types'

interface SettingsStore {
  settings: Setting[]
  loading: boolean

  load: () => Promise<void>
  update: (key: string, value: string) => Promise<void>
  get: (key: string, fallback?: string) => string
}

export const useSettings = create<SettingsStore>((set, get) => ({
  settings: [],
  loading: false,

  load: async () => {
    set({ loading: true })
    const settings = await window.api.settings.getAll()
    set({ settings, loading: false })
  },

  update: async (key, value) => {
    await window.api.settings.update(key, value)
    await get().load()
  },

  get: (key, fallback = '') => get().settings.find((s) => s.key === key)?.value ?? fallback
}))
