import * as Popover from '@radix-ui/react-popover'
import { AnimatePresence, motion } from 'framer-motion'
import { ChevronDown, Minus, Plus } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { cn } from '@/lib/cn'
import { FONT_SIZES, MAX_FONT_SIZE, MIN_FONT_SIZE, clampFontSize } from '@/lib/fonts'

interface FontSizePickerProps {
  value: number
  onChange(value: number): void
  width?: number
}

export function FontSizePicker({ value, onChange, width = 92 }: FontSizePickerProps) {
  const [open, setOpen] = useState(false)
  const [text, setText] = useState(String(value))
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    setText(String(value))
  }, [value])

  function commitText(): void {
    const parsed = Number.parseInt(text, 10)
    const next = clampFontSize(parsed)
    if (Number.isFinite(parsed)) {
      onChange(next)
      setText(String(next))
    } else {
      setText(String(value))
    }
  }

  function step(delta: number): void {
    const next = clampFontSize(value + delta)
    onChange(next)
    setText(String(next))
  }

  function pick(n: number): void {
    onChange(n)
    setText(String(n))
    setOpen(false)
  }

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
      <button
        type="button"
        onClick={() => step(-1)}
        title={`Decrease (min ${MIN_FONT_SIZE}px)`}
        className="h-full w-6 flex items-center justify-center text-text-dim hover:text-text hover:bg-surface-3 transition-colors flex-shrink-0"
      >
        <Minus size={11} />
      </button>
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
      <button
        type="button"
        onClick={() => step(1)}
        title={`Increase (max ${MAX_FONT_SIZE}px)`}
        className="h-full w-6 flex items-center justify-center text-text-dim hover:text-text hover:bg-surface-3 transition-colors flex-shrink-0"
      >
        <Plus size={11} />
      </button>
      <Popover.Root open={open} onOpenChange={setOpen}>
        <Popover.Trigger asChild>
          <button
            type="button"
            title="Pick a preset size"
            className="h-full w-6 flex items-center justify-center text-text-dim hover:text-text border-l border-border-strong hover:bg-surface-3 transition-colors flex-shrink-0"
          >
            <ChevronDown size={12} />
          </button>
        </Popover.Trigger>
        <Popover.Portal>
          <AnimatePresence>
            {open && (
              <Popover.Content
                asChild
                align="end"
                sideOffset={6}
                collisionPadding={12}
                forceMount
              >
                <motion.div
                  initial={{ opacity: 0, scale: 0.96, y: -4 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.97, y: -2 }}
                  transition={{ type: 'spring', stiffness: 360, damping: 28 }}
                  className="glass rounded-xl shadow-soft z-[60] w-[100px] py-1 max-h-[280px] overflow-y-auto"
                >
                  {FONT_SIZES.map((size) => (
                    <button
                      key={size}
                      onClick={() => pick(size)}
                      className={cn(
                        'w-full text-center px-2 py-1 text-sm tabular-nums',
                        'hover:bg-surface-3 transition-colors',
                        size === value && 'text-accent bg-surface-3/60'
                      )}
                    >
                      {size}px
                    </button>
                  ))}
                </motion.div>
              </Popover.Content>
            )}
          </AnimatePresence>
        </Popover.Portal>
      </Popover.Root>
    </div>
  )
}
