import type { PdfHighlight } from '@shared/types'

export function PdfHighlightItem({ highlight: h }: { highlight: PdfHighlight }) {
  if (h.kind === 'highlight') {
    return (
      <rect
        key={h.id}
        x={h.x}
        y={h.y}
        width={h.width}
        height={h.height}
        fill={h.color}
        fillOpacity={0.32}
      />
    )
  }
  if (h.kind === 'underline') {
    return (
      <line
        key={h.id}
        x1={h.x}
        x2={h.x + h.width}
        y1={h.y + h.height}
        y2={h.y + h.height}
        stroke={h.color}
        strokeWidth={Math.max(1, h.height * 0.18)}
      />
    )
  }
  return (
    <line
      key={h.id}
      x1={h.x}
      x2={h.x + h.width}
      y1={h.y + h.height / 2}
      y2={h.y + h.height / 2}
      stroke={h.color}
      strokeWidth={Math.max(1, h.height * 0.16)}
    />
  )
}
