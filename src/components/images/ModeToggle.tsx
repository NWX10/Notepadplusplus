import { Camera, Type as TypeIcon } from 'lucide-react'
import { cn } from '@/lib/cn'
import type { Mode } from './types'

interface Props {
  mode: Mode
  onChange(m: Mode): void
}

export function ModeToggle({ mode, onChange }: Props): JSX.Element {
  return (
    <div className="flex items-center gap-0.5 rounded-md bg-surface-3/60 p-0.5">
      <button
        type="button"
        onClick={() => onChange('text')}
        className={cn(
          'flex h-6 items-center gap-1 rounded px-1.5 text-[10px] font-medium transition-colors',
          mode === 'text' ? 'bg-accent/20 text-accent' : 'text-text-mute hover:text-text-dim'
        )}
        title="Search by text query"
      >
        <TypeIcon size={10} />
        Text
      </button>
      <button
        type="button"
        onClick={() => onChange('image')}
        className={cn(
          'flex h-6 items-center gap-1 rounded px-1.5 text-[10px] font-medium transition-colors',
          mode === 'image' ? 'bg-accent/20 text-accent' : 'text-text-mute hover:text-text-dim'
        )}
        title="Search by image (reverse image search)"
      >
        <Camera size={10} />
        Image
      </button>
    </div>
  )
}
