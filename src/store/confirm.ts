import { create } from 'zustand'

export interface ConfirmOptions {
  title: string
  description?: string
  confirmLabel?: string
  cancelLabel?: string
  tone?: 'default' | 'danger'
}

interface ConfirmState {
  open: boolean
  options: ConfirmOptions | null
  resolver: ((value: boolean) => void) | null
  ask(opts: ConfirmOptions): Promise<boolean>
  resolve(value: boolean): void
}

export const useConfirm = create<ConfirmState>((set, get) => ({
  open: false,
  options: null,
  resolver: null,
  ask(opts) {
    return new Promise<boolean>((resolve) => {
      set({ open: true, options: opts, resolver: resolve })
    })
  },
  resolve(value) {
    const { resolver } = get()
    if (resolver) resolver(value)
    set({ open: false, resolver: null })
  }
}))

export const confirm = (options: ConfirmOptions): Promise<boolean> =>
  useConfirm.getState().ask(options)
