import { useEffect } from 'react'
import { Modal } from './Modal'
import { Button } from './Button'
import { AlertTriangle } from 'lucide-react'
import { useConfirm } from '@/store/confirm'

export function ConfirmDialog() {
  const open = useConfirm((s) => s.open)
  const options = useConfirm((s) => s.options)
  const resolve = useConfirm((s) => s.resolve)

  useEffect(() => {
    if (!open) return
    function onKey(e: KeyboardEvent): void {
      if (e.key === 'Enter') {
        e.preventDefault()
        resolve(true)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, resolve])

  if (!options) return null

  const tone = options.tone ?? 'default'
  return (
    <Modal
      open={open}
      onClose={() => resolve(false)}
      width={440}
      title={
        <div className="flex items-center gap-2">
          {tone === 'danger' && <AlertTriangle size={16} className="text-danger" />}
          {options.title}
        </div>
      }
      description={options.description}
      footer={
        <div className="flex items-center justify-end gap-2">
          <button
            onClick={() => resolve(false)}
            className="h-8 px-3 rounded-md text-sm text-text-dim hover:text-text hover:bg-surface-2"
          >
            {options.cancelLabel ?? 'Cancel'}
          </button>
          <Button
            variant={tone === 'danger' ? 'danger' : 'primary'}
            onClick={() => resolve(true)}
            autoFocus
          >
            {options.confirmLabel ?? (tone === 'danger' ? 'Delete' : 'Confirm')}
          </Button>
        </div>
      }
    >
      <div className="h-2" />
    </Modal>
  )
}
