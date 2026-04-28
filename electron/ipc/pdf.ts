import { dialog, ipcMain, shell, BrowserWindow } from 'electron'
import { promises as fs } from 'node:fs'
import { basename } from 'node:path'
import { pathToFileURL } from 'node:url'
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib'
import { CHANNELS } from '../../src/shared/channels'
import {
  getScriptDir,
  getScriptMetaPath,
  getScriptPdfPath,
  getScriptPdfAnnotationsPath,
  getScriptAssetsDir
} from './paths'
import { log } from '../main/logger'
import type {
  PdfAnnotations,
  PdfDoc,
  ScriptId,
  ScriptMeta,
  PdfPageAnnotations
} from '../../src/shared/types'

function generateId(): string {
  const time = Date.now().toString(36)
  const rand = Math.random().toString(36).slice(2, 8)
  return `${time}-${rand}`
}

async function readScriptMeta(id: ScriptId): Promise<ScriptMeta | null> {
  try {
    const text = await fs.readFile(getScriptMetaPath(id), 'utf8')
    return JSON.parse(text) as ScriptMeta
  } catch {
    return null
  }
}

async function writeScriptMeta(meta: ScriptMeta): Promise<void> {
  await fs.mkdir(getScriptDir(meta.id), { recursive: true })
  await fs.writeFile(getScriptMetaPath(meta.id), JSON.stringify(meta, null, 2), 'utf8')
}

async function readAnnotations(id: ScriptId): Promise<PdfAnnotations> {
  try {
    const text = await fs.readFile(getScriptPdfAnnotationsPath(id), 'utf8')
    const parsed = JSON.parse(text)
    if (parsed && typeof parsed === 'object' && 'pages' in parsed) {
      return parsed as PdfAnnotations
    }
    return { pages: {} }
  } catch {
    return { pages: {} }
  }
}

async function writeAnnotations(id: ScriptId, annotations: PdfAnnotations): Promise<void> {
  await fs.mkdir(getScriptDir(id), { recursive: true })
  await fs.writeFile(
    getScriptPdfAnnotationsPath(id),
    JSON.stringify(annotations, null, 2),
    'utf8'
  )
}

async function ensurePdfDirs(id: ScriptId): Promise<void> {
  await fs.mkdir(getScriptDir(id), { recursive: true })
  await fs.mkdir(getScriptAssetsDir(id), { recursive: true })
}

function deriveTitleFromFilename(filename: string): string {
  const base = basename(filename).replace(/\.pdf$/i, '')
  return base.trim() || 'Untitled PDF'
}

/**
 * Lightweight in-memory cache for PDF bytes keyed by scriptId. We invalidate on any
 * write (add/delete/move page or external import) and verify against the file's mtime
 * before reuse, so changes made outside the app are still picked up.
 */
interface PdfCacheEntry {
  bytes: Buffer
  mtimeMs: number
  pageCount: number
}
const pdfBytesCache = new Map<ScriptId, PdfCacheEntry>()

function invalidatePdfCache(id: ScriptId): void {
  pdfBytesCache.delete(id)
}

async function readPdfBytes(id: ScriptId): Promise<{ bytes: Buffer; pageCount: number }> {
  const path = getScriptPdfPath(id)
  let stat: { mtimeMs: number }
  try {
    stat = await fs.stat(path)
  } catch (err) {
    pdfBytesCache.delete(id)
    throw err
  }
  const cached = pdfBytesCache.get(id)
  if (cached && cached.mtimeMs === stat.mtimeMs) {
    return { bytes: cached.bytes, pageCount: cached.pageCount }
  }
  const bytes = await fs.readFile(path)
  const doc = await PDFDocument.load(bytes, { ignoreEncryption: true, updateMetadata: false })
  const pageCount = doc.getPageCount()
  pdfBytesCache.set(id, { bytes, mtimeMs: stat.mtimeMs, pageCount })
  return { bytes, pageCount }
}

async function loadPdfDoc(id: ScriptId): Promise<PDFDocument> {
  const { bytes } = await readPdfBytes(id)
  return PDFDocument.load(bytes, { ignoreEncryption: true, updateMetadata: false })
}

async function savePdfDoc(id: ScriptId, doc: PDFDocument): Promise<number> {
  const bytes = await doc.save()
  await fs.writeFile(getScriptPdfPath(id), bytes)
  let mtimeMs = Date.now()
  try {
    const stat = await fs.stat(getScriptPdfPath(id))
    mtimeMs = stat.mtimeMs
  } catch {
    /* keep wall-clock fallback */
  }
  pdfBytesCache.set(id, { bytes: Buffer.from(bytes), mtimeMs, pageCount: doc.getPageCount() })
  return doc.getPageCount()
}

async function importPdfFromBytes(opts: {
  bytes: Uint8Array
  filename: string
  folderId?: string | null
}): Promise<ScriptMeta> {
  const id = generateId()
  await ensurePdfDirs(id)
  await fs.writeFile(getScriptPdfPath(id), opts.bytes)
  invalidatePdfCache(id)
  const doc = await PDFDocument.load(opts.bytes, { ignoreEncryption: true, updateMetadata: false })
  const pageCount = doc.getPageCount()
  const now = Date.now()
  const meta: ScriptMeta = {
    id,
    title: deriveTitleFromFilename(opts.filename),
    folderId: opts.folderId ?? null,
    createdAt: now,
    updatedAt: now,
    language: 'auto',
    wordCount: 0,
    kind: 'pdf',
    pdfPath: getScriptPdfPath(id),
    pdfPageCount: pageCount
  }
  await writeScriptMeta(meta)
  await writeAnnotations(id, { pages: {} })
  return meta
}

async function createBlankPdfMeta(opts: {
  title?: string
  folderId?: string | null
}): Promise<ScriptMeta> {
  const id = generateId()
  await ensurePdfDirs(id)
  const doc = await PDFDocument.create()
  doc.addPage([612, 792])
  const bytes = await doc.save()
  await fs.writeFile(getScriptPdfPath(id), bytes)
  invalidatePdfCache(id)
  const now = Date.now()
  const meta: ScriptMeta = {
    id,
    title: opts.title?.trim() || 'New PDF',
    folderId: opts.folderId ?? null,
    createdAt: now,
    updatedAt: now,
    language: 'auto',
    wordCount: 0,
    kind: 'pdf',
    pdfPath: getScriptPdfPath(id),
    pdfPageCount: 1
  }
  await writeScriptMeta(meta)
  await writeAnnotations(id, { pages: {} })
  return meta
}

function shiftAnnotationPages(
  annotations: PdfAnnotations,
  fromPage: number,
  delta: number
): PdfAnnotations {
  const next: Record<number, PdfPageAnnotations> = {}
  for (const [key, value] of Object.entries(annotations.pages)) {
    const page = Number(key)
    if (page >= fromPage) {
      const newPage = page + delta
      if (newPage < 1) continue
      next[newPage] = { ...value, page: newPage }
    } else {
      next[page] = value
    }
  }
  return { pages: next }
}

function removeAnnotationPage(
  annotations: PdfAnnotations,
  removed: number
): PdfAnnotations {
  const next: Record<number, PdfPageAnnotations> = {}
  for (const [key, value] of Object.entries(annotations.pages)) {
    const page = Number(key)
    if (page === removed) continue
    if (page > removed) {
      const newPage = page - 1
      next[newPage] = { ...value, page: newPage }
    } else {
      next[page] = value
    }
  }
  return { pages: next }
}

function moveAnnotationPage(
  annotations: PdfAnnotations,
  from: number,
  to: number
): PdfAnnotations {
  if (from === to) return annotations
  const entries = Object.entries(annotations.pages).map(
    ([k, v]) => [Number(k), v] as [number, PdfPageAnnotations]
  )
  const indexed = new Map(entries)
  const moving = indexed.get(from)
  const order: PdfPageAnnotations[] = []
  for (let p = 1; p <= Math.max(...entries.map((e) => e[0]), to, from); p++) {
    if (p === from) continue
    const v = indexed.get(p)
    if (v) order.push(v)
  }
  if (moving) order.splice(to - 1, 0, moving)
  const next: Record<number, PdfPageAnnotations> = {}
  order.forEach((value, idx) => {
    next[idx + 1] = { ...value, page: idx + 1 }
  })
  return { pages: next }
}

function cloneStrokesToPdf(
  page: import('pdf-lib').PDFPage,
  data: PdfPageAnnotations,
  font: import('pdf-lib').PDFFont
): void {
  const pageWidth = page.getWidth()
  const pageHeight = page.getHeight()
  const sx = pageWidth / data.width
  const sy = pageHeight / data.height
  for (const highlight of data.highlights ?? []) {
    const c = parseHexColor(highlight.color, [1, 0.95, 0.2])
    const x = highlight.x * sx
    const y = pageHeight - (highlight.y + highlight.height) * sy
    const w = highlight.width * sx
    const h = highlight.height * sy
    if (highlight.kind === 'highlight') {
      page.drawRectangle({
        x,
        y,
        width: w,
        height: h,
        color: rgb(c[0], c[1], c[2]),
        opacity: 0.35
      })
    } else if (highlight.kind === 'underline') {
      page.drawLine({
        start: { x, y },
        end: { x: x + w, y },
        thickness: Math.max(1, h * 0.08),
        color: rgb(c[0], c[1], c[2])
      })
    } else if (highlight.kind === 'strikethrough') {
      page.drawLine({
        start: { x, y: y + h / 2 },
        end: { x: x + w, y: y + h / 2 },
        thickness: Math.max(1, h * 0.08),
        color: rgb(c[0], c[1], c[2])
      })
    }
  }
  for (const stroke of data.strokes ?? []) {
    const c = parseHexColor(stroke.color, [0.6, 0.5, 1])
    const thickness = Math.max(0.5, stroke.size * Math.max(sx, sy) * 0.55)
    for (let i = 1; i < stroke.points.length; i++) {
      const [x1, y1] = stroke.points[i - 1]
      const [x2, y2] = stroke.points[i]
      page.drawLine({
        start: { x: x1 * sx, y: pageHeight - y1 * sy },
        end: { x: x2 * sx, y: pageHeight - y2 * sy },
        thickness,
        color: rgb(c[0], c[1], c[2]),
        opacity: 0.9
      })
    }
  }
  for (const note of data.notes ?? []) {
    const c = parseHexColor(note.color, [0.1, 0.1, 0.1])
    if (note.background) {
      const bg = parseHexColor(note.background, [1, 1, 0.7])
      page.drawRectangle({
        x: note.x * sx,
        y: pageHeight - (note.y + note.height) * sy,
        width: note.width * sx,
        height: note.height * sy,
        color: rgb(bg[0], bg[1], bg[2]),
        opacity: 0.85
      })
    }
    const fontSize = Math.max(6, note.fontSize * sy * 0.9)
    page.drawText(note.text || '', {
      x: note.x * sx + 4,
      y: pageHeight - note.y * sy - fontSize - 2,
      size: fontSize,
      font,
      color: rgb(c[0], c[1], c[2]),
      maxWidth: note.width * sx - 8,
      lineHeight: fontSize * 1.2
    })
  }
}

function parseHexColor(hex: string, fallback: [number, number, number]): [number, number, number] {
  if (!hex) return fallback
  const m = hex.replace('#', '').trim()
  if (m.length === 3) {
    const r = parseInt(m[0] + m[0], 16) / 255
    const g = parseInt(m[1] + m[1], 16) / 255
    const b = parseInt(m[2] + m[2], 16) / 255
    if ([r, g, b].every((v) => Number.isFinite(v))) return [r, g, b]
  }
  if (m.length === 6) {
    const r = parseInt(m.slice(0, 2), 16) / 255
    const g = parseInt(m.slice(2, 4), 16) / 255
    const b = parseInt(m.slice(4, 6), 16) / 255
    if ([r, g, b].every((v) => Number.isFinite(v))) return [r, g, b]
  }
  return fallback
}

export function registerPdfHandlers(): void {
  ipcMain.handle(CHANNELS.pdf.importFromDisk, async (_event, input?: { folderId?: string | null }) => {
    const focused = BrowserWindow.getFocusedWindow()
    const result = focused
      ? await dialog.showOpenDialog(focused, {
          title: 'Open PDF',
          filters: [{ name: 'PDF documents', extensions: ['pdf'] }],
          properties: ['openFile']
        })
      : await dialog.showOpenDialog({
          title: 'Open PDF',
          filters: [{ name: 'PDF documents', extensions: ['pdf'] }],
          properties: ['openFile']
        })
    if (result.canceled || result.filePaths.length === 0) return null
    const filePath = result.filePaths[0]
    const bytes = await fs.readFile(filePath)
    return importPdfFromBytes({ bytes, filename: filePath, folderId: input?.folderId })
  })

  ipcMain.handle(
    CHANNELS.pdf.importFromBytes,
    async (
      _event,
      input: { bytesBase64: string; filename: string; folderId?: string | null }
    ) => {
      const bytes = Buffer.from(input.bytesBase64, 'base64')
      return importPdfFromBytes({
        bytes,
        filename: input.filename || 'imported.pdf',
        folderId: input.folderId
      })
    }
  )

  ipcMain.handle(
    CHANNELS.pdf.createBlank,
    async (_event, input: { title?: string; folderId?: string | null }) => {
      return createBlankPdfMeta(input ?? {})
    }
  )

  ipcMain.handle(CHANNELS.pdf.read, async (_event, input: { id: ScriptId }): Promise<PdfDoc> => {
    const meta = await readScriptMeta(input.id)
    if (!meta) throw new Error('PDF not found')
    if (meta.kind !== 'pdf') throw new Error('Document is not a PDF')
    const annotations = await readAnnotations(input.id)
    const pdfPath = getScriptPdfPath(input.id)
    try {
      const { bytes, pageCount: cachedPageCount } = await readPdfBytes(input.id)
      const bytesBase64 = bytes.toString('base64')
      if (meta.pdfPageCount !== cachedPageCount) {
        meta.pdfPageCount = cachedPageCount
        await writeScriptMeta(meta)
      }
      return {
        id: input.id,
        meta,
        annotations,
        fileUrl: pathToFileURL(pdfPath).toString(),
        bytesBase64,
        pageCount: cachedPageCount
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err)
      log.error('pdf', 'could not read PDF file', err)
      throw new Error(
        `Could not read PDF file from disk: ${message}. The file may have been deleted or moved.`,
        { cause: err }
      )
    }
  })

  ipcMain.handle(
    CHANNELS.pdf.writeAnnotations,
    async (_event, input: { id: ScriptId; annotations: PdfAnnotations }) => {
      await writeAnnotations(input.id, input.annotations)
      const meta = await readScriptMeta(input.id)
      if (meta) {
        meta.updatedAt = Date.now()
        await writeScriptMeta(meta)
      }
    }
  )

  ipcMain.handle(
    CHANNELS.pdf.addPage,
    async (_event, input: { id: ScriptId; afterPage?: number }) => {
      const doc = await loadPdfDoc(input.id)
      const insertIndex =
        input.afterPage === undefined
          ? doc.getPageCount()
          : Math.max(0, Math.min(doc.getPageCount(), input.afterPage))
      const newPage = doc.insertPage(insertIndex, [612, 792])
      newPage.setSize(612, 792)
      const pageCount = await savePdfDoc(input.id, doc)
      const annotations = await readAnnotations(input.id)
      const shifted = shiftAnnotationPages(annotations, insertIndex + 1, 1)
      await writeAnnotations(input.id, shifted)
      const meta = await readScriptMeta(input.id)
      if (meta) {
        meta.pdfPageCount = pageCount
        meta.updatedAt = Date.now()
        await writeScriptMeta(meta)
      }
      return { pageCount }
    }
  )

  ipcMain.handle(
    CHANNELS.pdf.deletePage,
    async (_event, input: { id: ScriptId; page: number }) => {
      const doc = await loadPdfDoc(input.id)
      if (doc.getPageCount() <= 1) {
        throw new Error('Cannot delete the only page')
      }
      const idx = input.page - 1
      if (idx < 0 || idx >= doc.getPageCount()) {
        throw new Error('Page out of range')
      }
      doc.removePage(idx)
      const pageCount = await savePdfDoc(input.id, doc)
      const annotations = await readAnnotations(input.id)
      const next = removeAnnotationPage(annotations, input.page)
      await writeAnnotations(input.id, next)
      const meta = await readScriptMeta(input.id)
      if (meta) {
        meta.pdfPageCount = pageCount
        meta.updatedAt = Date.now()
        await writeScriptMeta(meta)
      }
      return { pageCount }
    }
  )

  ipcMain.handle(
    CHANNELS.pdf.movePage,
    async (_event, input: { id: ScriptId; from: number; to: number }) => {
      const doc = await loadPdfDoc(input.id)
      const total = doc.getPageCount()
      if (input.from < 1 || input.from > total || input.to < 1 || input.to > total) {
        throw new Error('Page out of range')
      }
      if (input.from !== input.to) {
        const fromIdx = input.from - 1
        const toIdx = input.to - 1
        const [page] = doc.getPages().slice(fromIdx, fromIdx + 1)
        if (page) {
          doc.removePage(fromIdx)
          const adjusted = toIdx > fromIdx ? toIdx - 1 : toIdx
          const newPage = doc.insertPage(adjusted, page)
          newPage.setSize(page.getWidth(), page.getHeight())
        }
      }
      const pageCount = await savePdfDoc(input.id, doc)
      const annotations = await readAnnotations(input.id)
      const next = moveAnnotationPage(annotations, input.from, input.to)
      await writeAnnotations(input.id, next)
      const meta = await readScriptMeta(input.id)
      if (meta) {
        meta.pdfPageCount = pageCount
        meta.updatedAt = Date.now()
        await writeScriptMeta(meta)
      }
      return { pageCount }
    }
  )

  ipcMain.handle(
    CHANNELS.pdf.exportFlattened,
    async (_event, input: { id: ScriptId; defaultName?: string }) => {
      const doc = await loadPdfDoc(input.id)
      const annotations = await readAnnotations(input.id)
      const font = await doc.embedFont(StandardFonts.Helvetica)
      const pages = doc.getPages()
      for (let i = 0; i < pages.length; i++) {
        const data = annotations.pages[i + 1]
        if (data) cloneStrokesToPdf(pages[i], data, font)
      }
      const bytes = await doc.save()

      const focused = BrowserWindow.getFocusedWindow()
      const safeName = (input.defaultName || 'Document').replace(/[^a-zA-Z0-9-_ .]/g, '-').slice(0, 80)
      const result = focused
        ? await dialog.showSaveDialog(focused, {
            title: 'Export PDF with annotations',
            defaultPath: `${safeName}-annotated.pdf`,
            filters: [{ name: 'PDF', extensions: ['pdf'] }]
          })
        : await dialog.showSaveDialog({
            title: 'Export PDF with annotations',
            defaultPath: `${safeName}-annotated.pdf`,
            filters: [{ name: 'PDF', extensions: ['pdf'] }]
          })
      if (result.canceled || !result.filePath) return null
      await fs.writeFile(result.filePath, bytes)
      void shell.showItemInFolder(result.filePath)
      return { savedTo: result.filePath }
    }
  )
}

export async function deletePdfFiles(id: ScriptId): Promise<void> {
  await fs.rm(getScriptPdfPath(id), { force: true })
  await fs.rm(getScriptPdfAnnotationsPath(id), { force: true })
  invalidatePdfCache(id)
}

export async function importPdfFromPath(filePath: string, folderId?: string | null): Promise<ScriptMeta> {
  const bytes = await fs.readFile(filePath)
  return importPdfFromBytes({ bytes, filename: filePath, folderId })
}
