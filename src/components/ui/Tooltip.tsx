import * as RT from '@radix-ui/react-tooltip'
import { cloneElement, isValidElement, type ReactElement, type ReactNode } from 'react'
import { cn } from '@/lib/cn'

interface TooltipProps {
  label: ReactNode
  shortcut?: string
  side?: 'top' | 'right' | 'bottom' | 'left'
  delay?: number
  children: ReactNode
}

export function Tooltip({ label, shortcut, side = 'bottom', delay = 200, children }: TooltipProps) {
  const ariaLabel = typeof label === 'string' ? label : undefined
  let trigger: ReactNode = children
  if (ariaLabel && isValidElement(children)) {
    const el = children as ReactElement<{ 'aria-label'?: string; title?: string }>
    if (!el.props['aria-label']) {
      trigger = cloneElement(el, { 'aria-label': ariaLabel, title: el.props.title ?? ariaLabel })
    }
  }
  return (
    <RT.Provider delayDuration={delay}>
      <RT.Root>
        <RT.Trigger asChild>{trigger}</RT.Trigger>
        <RT.Portal>
          <RT.Content
            side={side}
            sideOffset={8}
            className={cn(
              'glass rounded-md px-2.5 py-1.5 text-xs text-text shadow-soft',
              'data-[state=delayed-open]:animate-fadeIn',
              'flex items-center gap-2 z-50'
            )}
          >
            <span>{label}</span>
            {shortcut ? (
              <span className="rounded border border-border-strong px-1.5 py-0.5 text-[10px] text-text-dim">
                {shortcut}
              </span>
            ) : null}
          </RT.Content>
        </RT.Portal>
      </RT.Root>
    </RT.Provider>
  )
}
