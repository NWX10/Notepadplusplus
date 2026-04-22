import { Minus, Plus } from 'lucide-react'
import { cn } from '@/lib/cn'
import { MAX_FONT_SIZE, MIN_FONT_SIZE } from '@/lib/fonts'
import { useFontSize } from './useFontSize'
import { FontSizePresetMenu } from './FontSizePresetMenu'
import { FontSizeButton } from './FontSizeButton'

interface FontSizePickerProps {
  value: number
  onChange(value: number): void
  width?: number
}

export function FontSizePicker({ value, onChange, width = 92 }: FontSizePickerProps) {
  const { open, setOpen, text, setText, inputRef, commitText, step, pick } = useFontSize({
    value,
    onChange,
  })

  return (
    <div
      style={{ width }}
      className={cn(
        'inline-flex h-8 items-center rounded-md',
        'bg-surface-2 border border-border-strong text-sm text-text',
        'focus-within:ring-2 focus-within:ring-accent/50',
        'overflow-hidden'
      )}
    >
      <FontSizeButton onClick={() => step(-1)} title={`Decrease (min ${MIN_FONT_SIZE}px)`}>
        <Minus size={11} />
      </FontSizeButton>

      <input
        ref={inputRef}
        type="text"
        inputMode="numeric"
        pattern="[0-9]*"
        value={text}
        onChange={(e) => setText(e.target.value.replace(/[^0-9]/g, ''))}
        onBlur={commitText}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault()
            commitText()
            inputRef.current?.blur()
          } else if (e.key === 'Escape') {
            setText(String(value))
            inputRef.current?.blur()
          } else if (e.key === 'ArrowUp') {
            e.preventDefault()
            step(e.shiftKey ? 10 : 1)
          } else if (e.key === 'ArrowDown') {
            e.preventDefault()
            step(e.shiftKey ? -10 : -1)
          }
        }}
        title={`Custom font size (${MIN_FONT_SIZE}–${MAX_FONT_SIZE}px)`}
        className="flex-1 min-w-0 h-full bg-transparent px-1 text-center text-sm tabular-nums outline-none"
      />

      <FontSizeButton onClick={() => step(1)} title={`Increase (max ${MAX_FONT_SIZE}px)`}>
        <Plus size={11} />
      </FontSizeButton>

      <FontSizePresetMenu open={open} setOpen={setOpen} value={value} pick={pick} />
    </div>
  )
}
