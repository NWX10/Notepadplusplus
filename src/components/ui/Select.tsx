import * as RS from '@radix-ui/react-select'
import { Check, ChevronDown } from 'lucide-react'
import { cn } from '@/lib/cn'
import { type ReactNode } from 'react'

export interface SelectOption {
  value: string
  label: ReactNode
  icon?: ReactNode
  hint?: string
}

interface SelectProps {
  value: string
  onValueChange(value: string): void
  options: SelectOption[]
  placeholder?: string
  className?: string
  align?: 'start' | 'center' | 'end'
  width?: number | string
}

export function Select({
  value,
  onValueChange,
  options,
  placeholder,
  className,
  align = 'start',
  width
}: SelectProps) {
  return (
    <RS.Root value={value} onValueChange={onValueChange}>
      <RS.Trigger
        style={width ? { width } : undefined}
        className={cn(
          'inline-flex h-8 items-center justify-between gap-2 rounded-md',
          'bg-surface-2 px-2.5 text-sm text-text border border-border-strong',
          'hover:bg-surface-3 transition-colors outline-none',
          'data-[placeholder]:text-text-mute focus-visible:ring-2 focus-visible:ring-accent/50',
          className
        )}
      >
        <RS.Value placeholder={placeholder} />
        <RS.Icon>
          <ChevronDown size={14} className="text-text-dim" />
        </RS.Icon>
      </RS.Trigger>
      <RS.Portal>
        <RS.Content
          align={align}
          sideOffset={6}
          position="popper"
          className={cn(
            'glass rounded-lg shadow-soft overflow-hidden',
            'min-w-[180px] z-50 max-h-[320px]'
          )}
        >
          <RS.Viewport className="p-1">
            {options.map((opt) => (
              <RS.Item
                key={opt.value}
                value={opt.value}
                className={cn(
                  'flex items-center gap-2 rounded-md px-2 py-1.5 text-sm cursor-default',
                  'text-text outline-none',
                  'data-[highlighted]:bg-surface-3 data-[highlighted]:text-text',
                  'data-[state=checked]:text-accent'
                )}
              >
                {opt.icon ? <span className="w-4 inline-flex">{opt.icon}</span> : null}
                <RS.ItemText>{opt.label}</RS.ItemText>
                {opt.hint ? (
                  <span className="ml-auto text-[10px] text-text-mute">{opt.hint}</span>
                ) : null}
                <RS.ItemIndicator className="ml-auto">
                  <Check size={14} />
                </RS.ItemIndicator>
              </RS.Item>
            ))}
          </RS.Viewport>
        </RS.Content>
      </RS.Portal>
    </RS.Root>
  )
}
