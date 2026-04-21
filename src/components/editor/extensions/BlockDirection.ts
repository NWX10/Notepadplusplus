import { Extension } from '@tiptap/core'

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    blockDirection: {
      setBlockDirection: (dir: 'ltr' | 'rtl' | null) => ReturnType
      toggleBlockDirection: () => ReturnType
    }
  }
}

export const BlockDirection = Extension.create({
  name: 'blockDirection',
  addOptions() {
    return {
      types: ['paragraph', 'heading', 'blockquote', 'listItem']
    }
  },
  addGlobalAttributes() {
    return [
      {
        types: this.options.types,
        attributes: {
          dir: {
            default: null,
            parseHTML: (element) => element.getAttribute('dir'),
            renderHTML: (attrs) => {
              if (!attrs.dir) return {}
              return { dir: attrs.dir }
            }
          }
        }
      }
    ]
  },
  addCommands() {
    return {
      setBlockDirection:
        (dir) =>
        ({ commands }) => {
          let ok = false
          for (const t of this.options.types) {
            if (commands.updateAttributes(t, { dir })) ok = true
          }
          return ok
        },
      toggleBlockDirection:
        () =>
        ({ editor, commands }) => {
          const current =
            editor.getAttributes('paragraph').dir ??
            editor.getAttributes('heading').dir ??
            null
          return commands.setBlockDirection(current === 'rtl' ? 'ltr' : 'rtl')
        }
    }
  }
})
