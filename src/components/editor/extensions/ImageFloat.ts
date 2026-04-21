import Image from '@tiptap/extension-image'

export const ImageFloat = Image.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      align: {
        default: null,
        parseHTML: (element) => {
          if (element.classList.contains('float-left')) return 'left'
          if (element.classList.contains('float-right')) return 'right'
          return null
        },
        renderHTML: (attrs) => {
          if (attrs.align === 'left') return { class: 'float-left' }
          if (attrs.align === 'right') return { class: 'float-right' }
          return {}
        }
      },
      width: {
        default: null,
        parseHTML: (element) => element.getAttribute('width'),
        renderHTML: (attrs) => (attrs.width ? { width: attrs.width } : {})
      }
    }
  }
}).configure({
  inline: true,
  allowBase64: false,
  HTMLAttributes: {
    class: 'editor-image'
  }
})
