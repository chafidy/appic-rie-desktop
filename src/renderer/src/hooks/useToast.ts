import { create } from 'zustand'
import { getErrorMessage } from '../lib/errors'

export type ToastKind = 'error' | 'success' | 'info'

export interface Toast {
  id: string
  kind: ToastKind
  message: string
}

interface ToastStore {
  toasts: Toast[]
  push: (kind: ToastKind, message: string) => void
  error: (err: unknown) => void
  success: (message: string) => void
  dismiss: (id: string) => void
}

export const useToast = create<ToastStore>((set) => ({
  toasts: [],

  push: (kind, message) => {
    const id = crypto.randomUUID()
    set((state) => ({ toasts: [...state.toasts, { id, kind, message }] }))
    setTimeout(() => {
      set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) }))
    }, 5000)
  },

  error: (err) => useToast.getState().push('error', getErrorMessage(err)),
  success: (message) => useToast.getState().push('success', message),

  dismiss: (id) => set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) }))
}))
