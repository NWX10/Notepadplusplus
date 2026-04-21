import { Node, mergeAttributes } from '@tiptap/core'
import { ReactNodeViewRenderer } from '@tiptap/react'
import { InlineSketchView } from '../InlineSketchBlock'

export interface SketchStroke {
  points: [number, number, number][]
  color: string
  size: number
  eraser?: boolean
}

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    inlineSketch: {
      insertSketch: (input?: { width?: number; height?: number }) => ReturnType
    }
  }
}

export const InlineSketch = Node.create({
  name: 'inlineSketch',
  group: 'block',
  atom: true,
  draggable: true,
  selectable: true,

  addAttributes() {
    return {
      strokes: {
        default: [] as SketchStroke[]
      },
      width: {
        default: 720
      },
      height: {
        default: 240
      },
      bg: {
        default: '#1c1c26'
      }
    }
  },

  parseHTML() {
    return [
      {
        tag: 'div[data-inline-sketch]'
      }
    ]
  },

  renderHTML({ HTMLAttributes }) {
    return [
      'div',
      mergeAttributes(HTMLAttributes, { 'data-inline-sketch': 'true', class: 'inline-sketch' })
    ]
  },

  addCommands() {
    return {
      insertSketch:
        (input) =>
        ({ commands }) =>
          commands.insertContent({
            type: this.name,
            attrs: {
              strokes: [],
              width: input?.width ?? 720,
              height: input?.height ?? 240,
              bg: '#1c1c26'
            }
          })
    }
  },

  addNodeView() {
    return ReactNodeViewRenderer(InlineSketchView)
  }
})
