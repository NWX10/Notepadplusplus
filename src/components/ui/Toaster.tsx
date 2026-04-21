import { AnimatePresence, motion } from 'framer-motion'
import { CheckCircle2, Info, AlertTriangle, XCircle, X } from 'lucide-react'
import { useToasts, type Toast, type ToastTone } from '@/store/toasts'
import { cn } from '@/lib/cn'

const TONE: Record<ToastTone, { color: string; ring: string; icon: typeof Info }> = {
  info: { color: 'text-accent', ring: 'ring-accent/30', icon: Info },
  success: { color: 'text-ok', ring: 'ring-ok/30', icon: CheckCircle2 },
  warn: { color: 'text-warn', ring: 'ring-warn/30', icon: AlertTriangle },
  error: { color: 'text-danger', ring: 'ring-danger/30', icon: XCircle }
}

export function Toaster() {
  const toasts = useToasts((s) => s.toasts)
  const dismiss = useToasts((s) => s.dismiss)

  return (
    <div className="pointer-events-none fixed bottom-5 right-5 z-[60] flex w-[360px] max-w-[90vw] flex-col gap-2">
      <AnimatePresence initial={false}>
        {toasts.map((t) => (
          <ToastCard key={t.id} toast={t} onDismiss={() => dismiss(t.id)} />
        ))}
      </AnimatePresence>
    </div>
  )
}

function ToastCard({ toast, onDismiss }: { toast: Toast; onDismiss(): void }) {
  const cfg = TONE[toast.tone]
  const Icon = cfg.icon
  return (
    <motion.div
      layout
      initial={{ opacity: 0, x: 40, scale: 0.96 }}
      animate={{ opacity: 1, x: 0, scale: 1 }}
      exit={{ opacity: 0, x: 60, scale: 0.95, transition: { duration: 0.18 } }}
      transition={{ type: 'spring', stiffness: 360, damping: 30 }}
      className={cn(
        'pointer-events-auto glass relative flex items-start gap-3 rounded-xl px-3.5 py-3 shadow-soft ring-1',
        cfg.ring
      )}
    >
      <div className={cn('mt-0.5 flex-shrink-0', cfg.color)}>
        <Icon size={16} />
      </div>
      <div className="min-w-0 flex-1">
        <div className="text-sm font-medium text-text">{toast.title}</div>
        {toast.description && (
          <div className="mt-0.5 text-[12px] leading-snug text-text-dim">
            {toast.description}
          </div>
        )}
        {toast.action && (
          <button
            onClick={() => {
              toast.action!.onClick()
              onDismiss()
            }}
            className={cn(
              'mt-2 text-[11px] font-medium underline-offset-2 hover:underline',
              cfg.color
            )}
          >
            {toast.action.label}
          </button>
        )}
      </div>
      <button
        onClick={onDismiss}
        className="text-text-mute hover:text-text"
        aria-label="Dismiss notification"
      >
        <X size={13} />
      </button>
    </motion.div>
  )
}
