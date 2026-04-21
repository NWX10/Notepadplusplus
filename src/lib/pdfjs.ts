// Use the *legacy* build of pdfjs-dist. The default build relies on very recent
// JS APIs (Uint8Array.prototype.toHex/toBase64, etc.) that are not yet available
// in Electron 34's Chromium. The legacy build ships polyfills/fallbacks for them.
import * as pdfjs from 'pdfjs-dist/legacy/build/pdf.mjs'
import workerSrc from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?url'

let initialized = false

export function initPdfjs(): typeof pdfjs {
  if (!initialized) {
    pdfjs.GlobalWorkerOptions.workerSrc = workerSrc
    initialized = true
  }
  return pdfjs
}

export type { PDFDocumentProxy, PDFPageProxy } from 'pdfjs-dist'
export { pdfjs }
