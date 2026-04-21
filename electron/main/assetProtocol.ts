import { protocol, net, app } from 'electron'
import { promises as fs } from 'node:fs'
import { join, normalize, resolve, sep } from 'node:path'
import { pathToFileURL } from 'node:url'
import { getLibraryRoot, getScriptAssetsDir } from '../ipc/paths'
import { log } from './logger'

/**
 * Custom URL scheme used to serve user-library assets (images, etc.) into the
 * renderer. The renderer is loaded over `http://` in dev and `file://` in prod,
 * and Chromium refuses to render `file://` <img> sources from those origins
 * even with `webSecurity: true` (cross-protocol). A registered privileged
 * scheme bypasses that restriction safely.
 *
 * URL shape: `app-asset://<scriptId>/<relativePath>`
 *   - scriptId: any folder under the library root
 *   - relativePath: file inside that script's `assets/` directory
 *
 * The handler clamps every resolved path to live inside the script's assets
 * directory to prevent escaping via `..`.
 */
export const ASSET_SCHEME = 'app-asset'

export function registerAssetSchemeAsPrivileged(): void {
  protocol.registerSchemesAsPrivileged([
    {
      scheme: ASSET_SCHEME,
      privileges: {
        standard: true,
        secure: true,
        supportFetchAPI: true,
        stream: true,
        bypassCSP: false,
        corsEnabled: true
      }
    }
  ])
}

export function registerAssetProtocolHandler(): void {
  protocol.handle(ASSET_SCHEME, async (request) => {
    try {
      const url = new URL(request.url)
      const scriptId = decodeURIComponent(url.hostname)
      const rawPath = decodeURIComponent(url.pathname || '/').replace(/^\/+/, '')
      if (!scriptId) {
        return new Response('Missing script id', { status: 400 })
      }

      const assetsDir = getScriptAssetsDir(scriptId)
      const candidate = resolve(assetsDir, rawPath)
      const safeRoot = resolve(assetsDir) + sep
      if (!candidate.startsWith(safeRoot) && resolve(candidate) !== resolve(assetsDir)) {
        return new Response('Forbidden', { status: 403 })
      }

      try {
        await fs.access(candidate)
      } catch {
        return new Response('Not found', { status: 404 })
      }

      return net.fetch(pathToFileURL(candidate).toString())
    } catch (err) {
      log.error('app-asset', 'handler failed', err)
      return new Response('Internal error', { status: 500 })
    }
  })
}

/**
 * Build an `app-asset://` URL for an asset that lives inside a script's
 * assets directory.
 */
export function buildAssetUrl(scriptId: string, filename: string): string {
  return `${ASSET_SCHEME}://${encodeURIComponent(scriptId)}/${encodeURI(filename)}`
}

/**
 * Convert an absolute filesystem path to an `app-asset://` URL when it lives
 * under the library root, otherwise fall back to a regular `file://` URL.
 */
export function pathToAssetUrl(absolutePath: string): string {
  try {
    const normRoot = normalize(getLibraryRoot()) + sep
    const norm = normalize(absolutePath)
    if (!norm.startsWith(normRoot)) {
      return pathToFileURL(absolutePath).toString()
    }
    const rel = norm.slice(normRoot.length).split(sep)
    if (rel.length < 3 || rel[1] !== 'assets') {
      return pathToFileURL(absolutePath).toString()
    }
    const [scriptId, , ...rest] = rel
    return buildAssetUrl(scriptId, rest.join('/'))
  } catch {
    return pathToFileURL(absolutePath).toString()
  }
}

/**
 * Walk a TipTap-style JSON document tree and rewrite any `file://...library/<id>/assets/<file>`
 * src URLs (legacy assets) into the new `app-asset://` scheme so previously
 * inserted images keep rendering after the protocol switch.
 */
export function rewriteLegacyAssetUrls<T>(node: T): T {
  if (node === null || node === undefined) return node
  if (Array.isArray(node)) {
    for (let i = 0; i < node.length; i += 1) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      ;(node as any)[i] = rewriteLegacyAssetUrls((node as any)[i])
    }
    return node
  }
  if (typeof node === 'object') {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const obj = node as any
    for (const key of Object.keys(obj)) {
      const v = obj[key]
      if (typeof v === 'string') {
        obj[key] = rewriteUrlString(v)
      } else if (v && typeof v === 'object') {
        obj[key] = rewriteLegacyAssetUrls(v)
      }
    }
  }
  return node
}

function rewriteUrlString(value: string): string {
  if (!value || typeof value !== 'string') return value
  if (!value.startsWith('file://')) return value
  try {
    const u = new URL(value)
    const decoded = decodeURIComponent(u.pathname)
    // Windows file URLs come through as /C:/Users/..., trim the leading slash
    const fsPath =
      process.platform === 'win32' && /^\/[A-Za-z]:/.test(decoded)
        ? decoded.slice(1)
        : decoded
    const norm = normalize(fsPath)
    const root = normalize(getLibraryRoot())
    if (!norm.startsWith(root + sep)) return value
    const rel = norm.slice(root.length + 1).split(sep)
    if (rel.length < 3 || rel[1] !== 'assets') return value
    const [scriptId, , ...rest] = rel
    return buildAssetUrl(scriptId, rest.join('/'))
  } catch {
    return value
  }
}

// Touch unused imports so tree-shakers keep them in for type info.
void app
void join
