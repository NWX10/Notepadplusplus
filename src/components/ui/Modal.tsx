import * as Dialog from '@radix-ui/react-dialog'
import { AnimatePresence, motion } from 'framer-motion'
import { X } from 'lucide-react'
import { type ReactNode } from 'react'
import { IconButton } from './IconButton'
import { variants } from '@/lib/animations'
import { cn } from '@/lib/cn'

interface ModalProps {
  open: boolean
  onClose(): void
  title?: ReactNode
  description?: ReactNode
  children: ReactNode
  width?: number
  footer?: ReactNode
  ariaLabel?: string
}

export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  width = 540,
  footer,
  ariaLabel
}: ModalProps) {
  const titleText = typeof title === 'string' ? title : ariaLabel
  return (
    <Dialog.Root open={open} onOpenChange={(v) => !v && onClose()}>
      <AnimatePresence>
        {open && (
          <Dialog.Portal forceMount>
            <Dialog.Overlay asChild forceMount>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.15 }}
                className="fixed inset-0 z-40 bg-bg-deep/70 backdrop-blur-sm"
              />
            </Dialog.Overlay>
            <Dialog.Content
              asChild
              forceMount
              {...(description ? {} : { 'aria-describedby': undefined })}
            >
              <motion.div
                initial="initial"
                animate="animate"
                exit="exit"
                variants={variants.fadeScale}
                transition={{ type: 'spring', stiffness: 280, damping: 28 }}
                style={{ width, x: '-50%', y: '-50%' }}
                className={cn(
                  'fixed left-1/2 top-1/2 z-50',
                  'glass rounded-2xl shadow-soft p-0 max-w-[92vw] max-h-[90vh] flex flex-col'
                )}
              >
                {!title && titleText && (
                  <Dialog.Title className="sr-only">{titleText}</Dialog.Title>
                )}
                {(title || description) && (
                  <div className="flex items-start justify-between gap-3 px-5 pt-5 pb-3">
                    <div className="min-w-0 flex-1">
                      {title && (
                        <Dialog.Title className="text-lg font-semibold text-text">
                          {title}
                        </Dialog.Title>
                      )}
                      {description && (
                        <Dialog.Description className="mt-1 text-xs text-text-dim">
                          {description}
                        </Dialog.Description>
                      )}
                    </div>
                    <Dialog.Close asChild>
                      <IconButton aria-label="Close modal">
                        <X size={16} />
                      </IconButton>
                    </Dialog.Close>
                  </div>
                )}
                <div className="px-5 pb-5 overflow-y-auto">{children}</div>
                {footer && (
                  <div className="px-5 py-3 border-t border-border bg-surface-2/40 rounded-b-2xl">
                    {footer}
                  </div>
                )}
              </motion.div>
            </Dialog.Content>
          </Dialog.Portal>
        )}
      </AnimatePresence>
    </Dialog.Root>
  )
}
