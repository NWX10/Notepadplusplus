import { create } from 'zustand'

export type ToastTone = 'info' | 'success' | 'warn' | 'error'

export interface Toast {
  id: string
  title: string
  description?: string
  tone: ToastTone
  durationMs: number
  action?: { label: string; onClick(): void }
}

interface ToastsState {
  toasts: Toast[]
  push(input: Omit<Toast, 'id' | 'durationMs'> & { durationMs?: number }): string
  dismiss(id: string): void
  clear(): void
}

let counter = 0

export const useToasts = create<ToastsState>((set) => ({
  toasts: [],
  push(input) {
    const id = `t-${++counter}-${Date.now()}`
    const toast: Toast = {
      id,
      title: input.title,
      description: input.description,
      tone: input.tone,
      durationMs: input.durationMs ?? 3500,
      action: input.action
    }
    set((s) => ({ toasts: [...s.toasts, toast] }))
    if (toast.durationMs > 0) {
      setTimeout(() => {
        set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }))
      }, toast.durationMs)
    }
    return id
  },
  dismiss(id) {
    set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }))
  },
  clear() {
    set({ toasts: [] })
  }
}))

export const toast = {
  info: (title: string, description?: string, durationMs?: number) =>
    useToasts.getState().push({ title, description, tone: 'info', durationMs }),
  success: (title: string, description?: string, durationMs?: number) =>
    useToasts.getState().push({ title, description, tone: 'success', durationMs }),
  warn: (title: string, description?: string, durationMs?: number) =>
    useToasts.getState().push({ title, description, tone: 'warn', durationMs }),
  error: (title: string, description?: string, durationMs?: number) =>
    useToasts.getState().push({ title, description, tone: 'error', durationMs: durationMs ?? 6000 })
}
