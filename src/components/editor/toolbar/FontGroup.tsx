import type { Editor } from '@tiptap/react'
import { FontPicker } from '../FontPicker'
import { FontSizePicker } from '../FontSizePicker'
import { clampFontSize } from '@/lib/fonts'

interface FontGroupProps {
  editor: Editor
}

export function FontGroup({ editor }: FontGroupProps) {
  const currentFontFamily =
    (editor.getAttributes('textStyle').fontFamily as string | undefined) ?? ''

  const currentFontSizeRaw = editor.getAttributes('textStyle').fontSize as string | number | undefined
  const currentFontSize = clampFontSize(
    typeof currentFontSizeRaw === 'string'
      ? Number.parseInt(currentFontSizeRaw, 10) || 17
      : (currentFontSizeRaw ?? 17)
  )

  function setFontFamily(family: string) {
    editor.chain().focus().setFontFamily(family).run()
  }

  function setFontSize(size: number) {
    editor.chain().focus().setFontSize(`${clampFontSize(size)}px`).run()
  }

  return (
    <>
      <FontPicker family={currentFontFamily} onChange={setFontFamily} width={188} />
      <FontSizePicker value={currentFontSize} onChange={setFontSize} width={108} />
    </>
  )
}
