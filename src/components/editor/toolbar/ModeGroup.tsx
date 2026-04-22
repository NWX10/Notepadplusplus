import {
  Search,
  Sparkles,
  Pen,
  Eye,
  EyeOff,
  CheckCircle2,
  Languages
} from 'lucide-react'
import { Tooltip } from '@/components/ui/Tooltip'
import { IconButton } from '@/components/ui/IconButton'
import { useEditorPanels } from '@/store/editor'
import { ToolbarDivider } from './ToolbarDivider'

export function ModeGroup() {
  const toggleGrammar = useEditorPanels((s) => s.toggleGrammar)
  const toggleTranslate = useEditorPanels((s) => s.toggleTranslate)
  const togglePenMode = useEditorPanels((s) => s.togglePenMode)
  const penMode = useEditorPanels((s) => s.penMode)
  const focusMode = useEditorPanels((s) => s.focusMode)
  const setFocusMode = useEditorPanels((s) => s.setFocusMode)
  const setFindMode = useEditorPanels((s) => s.setFindMode)
  const setCommandOpen = useEditorPanels((s) => s.setCommandOpen)

  return (
    <div className="ml-auto flex items-center gap-0.5">
      <Tooltip label="Find in script" shortcut="Ctrl+F">
        <IconButton onClick={() => setFindMode('find')}>
          <Search size={14} />
        </IconButton>
      </Tooltip>
      <Tooltip label="Command palette" shortcut="Ctrl+K">
        <IconButton onClick={() => setCommandOpen(true)}>
          <Sparkles size={14} />
        </IconButton>
      </Tooltip>
      <ToolbarDivider />
      <Tooltip label="Pen mode (overlay)" shortcut="Ctrl+Shift+P">
        <IconButton active={penMode} tone="accent" onClick={togglePenMode}>
          <Pen size={14} />
        </IconButton>
      </Tooltip>
      <Tooltip label={focusMode ? 'Exit focus mode' : 'Focus mode'} shortcut="F11">
        <IconButton active={focusMode} onClick={() => setFocusMode(!focusMode)}>
          {focusMode ? <Eye size={14} /> : <EyeOff size={14} />}
        </IconButton>
      </Tooltip>
      <Tooltip label="Grammar" shortcut="Ctrl+G">
        <IconButton tone="accent" onClick={toggleGrammar}>
          <CheckCircle2 size={14} />
        </IconButton>
      </Tooltip>
      <Tooltip label="Translate" shortcut="Ctrl+T">
        <IconButton tone="accent" onClick={toggleTranslate}>
          <Languages size={14} />
        </IconButton>
      </Tooltip>
    </div>
  )
}
