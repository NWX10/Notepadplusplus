import { forwardRef, memo } from 'react'
import { motion, type HTMLMotionProps } from 'framer-motion'
import { cn } from '@/lib/cn'

interface IconButtonProps extends Omit<HTMLMotionProps<'button'>, 'children'> {
  active?: boolean
  size?: 'xs' | 'sm' | 'md'
  tone?: 'default' | 'accent' | 'danger'
  children: React.ReactNode
}

const SIZE: Record<NonNullable<IconButtonProps['size']>, string> = {
  xs: 'h-6 w-6 text-[14px]',
  sm: 'h-8 w-8 text-[16px]',
  md: 'h-9 w-9 text-[17px]'
}

const IconButtonInner = forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
  { active, size = 'sm', tone = 'default', className, children, ...rest },
  ref
) {
  const toneClass =
    tone === 'accent'
      ? active
        ? 'bg-accent text-bg'
        : 'text-text-dim hover:text-accent hover:bg-accent/10'
      : tone === 'danger'
        ? 'text-danger hover:bg-danger/10'
        : active
          ? 'bg-surface-3 text-text shadow-inner-glow'
          : 'text-text-dim hover:text-text hover:bg-surface-2'

  return (
    <motion.button
      ref={ref}
      whileHover={{ scale: 1.06 }}
      whileTap={{ scale: 0.92 }}
      transition={{ type: 'spring', stiffness: 480, damping: 24 }}
      className={cn(
        'inline-flex items-center justify-center rounded-md transition-colors outline-none',
        'focus-visible:ring-2 focus-visible:ring-accent/60',
        SIZE[size],
        toneClass,
        className
      )}
      {...rest}
    >
      {children}
    </motion.button>
  )
})

export const IconButton = memo(IconButtonInner)
