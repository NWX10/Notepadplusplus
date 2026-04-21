export interface SidebarScriptItem {
  id: string
  title: string
  updatedAt: number
  kind?: 'script' | 'pdf'
}

export interface FolderNode {
  folder: { id: string; name: string }
  children: FolderNode[]
  scripts: SidebarScriptItem[]
}

export function buildTree(
  folders: { id: string; name: string; parentId: string | null }[],
  scripts: {
    id: string
    title: string
    folderId: string | null
    updatedAt: number
    kind?: 'script' | 'pdf'
  }[]
): { roots: FolderNode[]; orphans: SidebarScriptItem[] } {
  const map = new Map<string, FolderNode>()
  for (const f of folders) {
    map.set(f.id, { folder: f, children: [], scripts: [] })
  }
  const roots: FolderNode[] = []
  for (const f of folders) {
    const node = map.get(f.id)!
    if (f.parentId && map.has(f.parentId)) {
      map.get(f.parentId)!.children.push(node)
    } else {
      roots.push(node)
    }
  }
  const orphans: SidebarScriptItem[] = []
  for (const s of scripts) {
    const item: SidebarScriptItem = {
      id: s.id,
      title: s.title,
      updatedAt: s.updatedAt,
      kind: s.kind
    }
    if (s.folderId && map.has(s.folderId)) {
      map.get(s.folderId)!.scripts.push(item)
    } else {
      orphans.push(item)
    }
  }
  return { roots, orphans }
}
