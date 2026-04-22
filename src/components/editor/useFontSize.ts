import { useEffect, useRef, useState } from 'react'
import { clampFontSize } from '@/lib/fonts'

interface UseFontSizeProps {
  value: number
  onChange: (value: number) => void
}

export function useFontSize({ value, onChange }: UseFontSizeProps) {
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

  return {
    open,
    setOpen,
    text,
    setText,
    inputRef,
    commitText,
    step,
    pick,
  }
}
