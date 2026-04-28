import { net } from 'electron'
import type { ImageSearchProvider, ImageSearchResult } from '../../src/shared/types'
import { log } from '../main/logger'

const CHROME_UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36'

const HEADERS_HTML: Record<string, string> = {
  'User-Agent': CHROME_UA,
  Accept:
    'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8',
  'Accept-Language': 'en-US,en;q=0.9',
  'Accept-Encoding': 'identity',
  'Cache-Control': 'no-cache',
  Pragma: 'no-cache',
  'Sec-Fetch-Dest': 'document',
  'Sec-Fetch-Mode': 'navigate',
  'Sec-Fetch-Site': 'none',
  'Sec-Fetch-User': '?1',
  'Upgrade-Insecure-Requests': '1'
}

const HEADERS_JSON: Record<string, string> = {
  'User-Agent': CHROME_UA,
  Accept: 'application/json, text/plain, */*',
  'Accept-Language': 'en-US,en;q=0.9'
}

interface CacheEntry {
  ts: number
  results: ImageSearchResult[]
}
const CACHE_TTL_MS = 5 * 60 * 1000
const cache = new Map<string, CacheEntry>()

function cacheKey(provider: string, query: string, limit: number): string {
  return `${provider}::${query.trim().toLowerCase()}::${limit}`
}

function fromCache(key: string): ImageSearchResult[] | null {
  const entry = cache.get(key)
  if (!entry) return null
  if (Date.now() - entry.ts > CACHE_TTL_MS) {
    cache.delete(key)
    return null
  }
  return entry.results
}

function putCache(key: string, results: ImageSearchResult[]): void {
  cache.set(key, { ts: Date.now(), results })
}

async function fetchHtml(url: string, extraHeaders?: Record<string, string>): Promise<string> {
  const res = await net.fetch(url, {
    method: 'GET',
    redirect: 'follow',
    headers: { ...HEADERS_HTML, ...(extraHeaders ?? {}) }
  })
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`)
  return await res.text()
}

async function fetchJson<T>(url: string, extraHeaders?: Record<string, string>): Promise<T> {
  const res = await net.fetch(url, {
    method: 'GET',
    redirect: 'follow',
    headers: { ...HEADERS_JSON, ...(extraHeaders ?? {}) }
  })
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`)
  return (await res.json()) as T
}

function uniqueBy<T>(items: T[], keyFn: (item: T) => string): T[] {
  const seen = new Set<string>()
  const out: T[] = []
  for (const item of items) {
    const k = keyFn(item)
    if (!seen.has(k)) {
      seen.add(k)
      out.push(item)
    }
  }
  return out
}

interface DuckDuckGoImageItem {
  url: string
  image: string
  thumbnail: string
  width?: number
  height?: number
  source?: string
  title?: string
}

interface DuckDuckGoImageResponse {
  results?: DuckDuckGoImageItem[]
  next?: string
}

async function getDuckVqd(query: string): Promise<string> {
  const url = `https://duckduckgo.com/?q=${encodeURIComponent(query)}&iax=images&ia=images`
  const html = await fetchHtml(url)
  // vqd token is e.g. "4-123456789012345" or contains alphanumerics in some variants.
  // Try several extraction patterns DuckDuckGo has used over the years.
  const patterns = [
    /vqd=['"]([\w-]+)['"]/,
    /vqd=([\w-]+)&/,
    /vqd=([\w-]+)\b/,
    /"vqd":\s*"([\w-]+)"/,
    /vqd:\s*['"]([\w-]+)['"]/
  ]
  for (const p of patterns) {
    const m = html.match(p)
    if (m && m[1] && m[1].length > 4) return m[1]
  }
  throw new Error('Could not obtain DuckDuckGo session token (vqd)')
}

async function duckImageSearch(
  query: string,
  limit: number,
  domain?: string
): Promise<DuckDuckGoImageItem[]> {
  const fullQuery = domain ? `${query} site:${domain}` : query
  const vqd = await getDuckVqd(fullQuery)
  const url = `https://duckduckgo.com/i.js?l=us-en&o=json&q=${encodeURIComponent(fullQuery)}&vqd=${encodeURIComponent(vqd)}&f=,,,,,&p=1`
  const json = await fetchJson<DuckDuckGoImageResponse>(url, {
    Referer: `https://duckduckgo.com/?q=${encodeURIComponent(fullQuery)}&iax=images&ia=images`,
    'X-Requested-With': 'XMLHttpRequest'
  })
  const items = json.results ?? []
  return items.slice(0, limit)
}

interface BingImageItem {
  url: string
  thumb: string
  title?: string
  width?: number
  height?: number
  source?: string
}

async function bingImageSearch(
  query: string,
  limit: number,
  domain?: string
): Promise<BingImageItem[]> {
  const fullQuery = domain ? `${query} site:${domain}` : query
  const url = `https://www.bing.com/images/search?q=${encodeURIComponent(fullQuery)}&form=HDRSC2&first=1`
  const html = await fetchHtml(url, { Referer: 'https://www.bing.com/' })
  // Bing image data lives in <a class="iusc" m="{...}"> attributes (HTML-encoded JSON).
  const out: BingImageItem[] = []
  const seen = new Set<string>()
  const pattern = /class="iusc"[^>]*m="([^"]+)"/g
  for (const match of html.matchAll(pattern)) {
    const raw = match[1]
      .replace(/&quot;/g, '"')
      .replace(/&amp;/g, '&')
      .replace(/&#39;/g, "'")
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
    let parsed: {
      murl?: string
      turl?: string
      t?: string
      purl?: string
      mid?: string
    }
    try {
      parsed = JSON.parse(raw)
    } catch {
      continue
    }
    const u = parsed.murl
    if (!u || seen.has(u)) continue
    seen.add(u)
    out.push({
      url: u,
      thumb: parsed.turl || u,
      title: parsed.t,
      source: parsed.purl
    })
    if (out.length >= limit) break
  }
  return out
}

async function duckOrBing(
  query: string,
  limit: number,
  domain?: string
): Promise<DuckDuckGoImageItem[]> {
  try {
    const ddg = await duckImageSearch(query, limit, domain)
    if (ddg.length > 0) return ddg
  } catch (e) {
    log.warn('imageSearch', 'DDG failed, falling back to Bing:', (e as Error).message)
  }
  const bing = await bingImageSearch(query, limit, domain)
  return bing.map((b) => ({
    url: b.source ?? b.url,
    image: b.url,
    thumbnail: b.thumb,
    title: b.title,
    source: b.source,
    width: b.width,
    height: b.height
  }))
}

async function searchPinterest(query: string, limit: number): Promise<ImageSearchResult[]> {
  // Pinterest's HTML is now JS-rendered. Use a search engine (DDG with Bing fallback)
  // filtered to pinterest.com for a reliable, no-auth way to find Pinterest pin images.
  const items = await duckOrBing(query, limit, 'pinterest.com')
  return items.map((it, idx) => ({
    id: `pin-${idx}`,
    url: it.image,
    thumbUrl: it.thumbnail || it.image,
    width: it.width,
    height: it.height,
    source: 'pinterest' as const,
    sourceUrl: it.url,
    alt: it.title,
    author: it.source
  }))
}

async function searchCosmos(query: string, limit: number): Promise<ImageSearchResult[]> {
  // Cosmos.so is fully JS-rendered. Strategy: try cosmos.so first; if too few results,
  // fall back to a broader aesthetic-image search.
  let items = await duckOrBing(query, limit, 'cosmos.so')
  if (items.length < Math.min(8, limit)) {
    try {
      const aesthetic = await duckOrBing(`${query} aesthetic moodboard`, limit)
      const seen = new Set(items.map((i) => i.image))
      for (const it of aesthetic) {
        if (!seen.has(it.image)) {
          items.push(it)
          seen.add(it.image)
        }
        if (items.length >= limit) break
      }
    } catch {
      // ignore fallback failure
    }
  }
  items = items.slice(0, limit)
  return items.map((it, idx) => ({
    id: `cosmos-${idx}`,
    url: it.image,
    thumbUrl: it.thumbnail || it.image,
    width: it.width,
    height: it.height,
    source: 'cosmos' as const,
    sourceUrl: it.url,
    alt: it.title,
    author: it.source
  }))
}

async function searchUnsplash(query: string, limit: number): Promise<ImageSearchResult[]> {
  // Unsplash's /napi/search now requires auth. Use a search engine filtered to unsplash.com
  // which finds public photos via Google/Bing index.
  const items = await duckOrBing(query, limit, 'unsplash.com')
  const results: ImageSearchResult[] = []
  const seen = new Set<string>()
  for (const it of items) {
    // Normalize Unsplash URLs to use their resizing CDN parameters for nicer thumbs
    const photoIdMatch = (it.image || '').match(/photo-([A-Za-z0-9_-]{8,})/)
    let url = it.image
    let thumb = it.thumbnail || it.image
    if (photoIdMatch) {
      const photoId = photoIdMatch[1]
      if (seen.has(photoId)) continue
      seen.add(photoId)
      const base = `https://images.unsplash.com/photo-${photoId}`
      url = `${base}?w=1600&q=80&auto=format&fit=max`
      thumb = `${base}?w=400&q=70&auto=format&fit=max`
    }
    results.push({
      id: `unsplash-${results.length}`,
      url,
      thumbUrl: thumb,
      width: it.width,
      height: it.height,
      source: 'unsplash' as const,
      sourceUrl: it.url,
      alt: it.title,
      author: it.source
    })
    if (results.length >= limit) break
  }
  return results
}

export interface SearchInput {
  query: string
  provider: ImageSearchProvider
  limit?: number
}

export interface SearchOutput {
  ok: boolean
  results: ImageSearchResult[]
  provider: ImageSearchProvider
  query: string
  tookMs: number
  error?: string
}

export async function searchImages(input: SearchInput): Promise<SearchOutput> {
  const startedAt = Date.now()
  const limit = Math.min(Math.max(input.limit ?? 24, 1), 60)
  const query = (input.query ?? '').trim()
  if (!query) {
    return {
      ok: false,
      results: [],
      provider: input.provider,
      query,
      tookMs: 0,
      error: 'Query is empty'
    }
  }

  const key = cacheKey(input.provider, query, limit)
  const cached = fromCache(key)
  if (cached) {
    return {
      ok: true,
      results: cached,
      provider: input.provider,
      query,
      tookMs: Date.now() - startedAt
    }
  }

  try {
    let results: ImageSearchResult[] = []
    if (input.provider === 'pinterest') {
      results = await searchPinterest(query, limit)
    } else if (input.provider === 'cosmos') {
      results = await searchCosmos(query, limit)
    } else if (input.provider === 'unsplash') {
      results = await searchUnsplash(query, limit)
    } else {
      throw new Error(`Unknown provider: ${input.provider}`)
    }

    results = uniqueBy(results, (r) => r.url).slice(0, limit)
    putCache(key, results)
    return {
      ok: true,
      results,
      provider: input.provider,
      query,
      tookMs: Date.now() - startedAt
    }
  } catch (e) {
    const err = e as Error
    log.error('imageSearch', `[${input.provider}]`, err.message)
    return {
      ok: false,
      results: [],
      provider: input.provider,
      query,
      tookMs: Date.now() - startedAt,
      error: err.message
    }
  }
}

export interface DownloadInput {
  url: string
  referer?: string
}

export interface DownloadOutput {
  bytesBase64: string
  ext: string
  mime: string
  bytes: number
}

// Download an image with several fallback strategies. Electron's `net.fetch`
// uses Chromium's network stack which sometimes returns ERR_BLOCKED_BY_CLIENT
// for image CDNs (e.g. some Pinterest / Bing thumbnails) — Node's native
// fetch (undici) bypasses Chromium entirely and works reliably.
export async function downloadImage(input: DownloadInput): Promise<DownloadOutput> {
  const url = new URL(input.url)
  const headers: Record<string, string> = {
    'User-Agent': CHROME_UA,
    Accept: 'image/avif,image/webp,image/png,image/jpeg,image/*;q=0.8,*/*;q=0.5',
    'Accept-Language': 'en-US,en;q=0.9',
    Referer: input.referer ?? `${url.protocol}//${url.host}/`
  }

  let lastErr: Error | undefined

  // 1. Try Node's native fetch (no Chromium restrictions)
  try {
    const res = await fetch(input.url, {
      method: 'GET',
      redirect: 'follow',
      headers
    })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const mime = res.headers.get('content-type')?.split(';')[0]?.trim() || 'image/jpeg'
    const ab = await res.arrayBuffer()
    const buffer = Buffer.from(ab)
    if (buffer.byteLength === 0) throw new Error('Empty response')
    const ext = mimeToExt(mime, url.pathname)
    return {
      bytesBase64: buffer.toString('base64'),
      ext,
      mime,
      bytes: buffer.byteLength
    }
  } catch (e) {
    lastErr = e as Error
    log.warn('downloadImage', 'Node fetch failed for', input.url, '-', lastErr.message)
  }

  // 2. Fall back to Electron's net.fetch (rarely needed; only if Node fetch
  //    can't establish a TLS handshake but Chromium can — e.g. corporate proxy)
  try {
    const res = await net.fetch(input.url, {
      method: 'GET',
      redirect: 'follow',
      headers
    })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const mime = res.headers.get('content-type')?.split(';')[0]?.trim() || 'image/jpeg'
    const ab = await res.arrayBuffer()
    const buffer = Buffer.from(ab)
    if (buffer.byteLength === 0) throw new Error('Empty response')
    const ext = mimeToExt(mime, url.pathname)
    return {
      bytesBase64: buffer.toString('base64'),
      ext,
      mime,
      bytes: buffer.byteLength
    }
  } catch (e) {
    const err = e as Error
    log.error('downloadImage', 'Both fetchers failed for', input.url, '-', err.message)
    throw new Error(
      `Could not download image (${url.host}). ${lastErr?.message ?? err.message}`,
      { cause: e }
    )
  }
}

function mimeToExt(mime: string, pathname: string): string {
  if (mime.includes('png')) return 'png'
  if (mime.includes('webp')) return 'webp'
  if (mime.includes('gif')) return 'gif'
  if (mime.includes('jpeg') || mime.includes('jpg')) return 'jpg'
  if (mime.includes('avif')) return 'avif'
  const m = pathname.match(/\.(jpg|jpeg|png|webp|gif|avif)$/i)
  if (m) return m[1].toLowerCase().replace('jpeg', 'jpg')
  return 'jpg'
}

// ---------- Reverse image search ----------

function decodeHtmlEntities(s: string): string {
  return s
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
}

function extractDomain(u: string): string | undefined {
  try {
    return new URL(u).hostname.replace(/^www\./, '')
  } catch {
    return undefined
  }
}

function looksLikeImageUrl(u: string): boolean {
  if (!/^https?:\/\//i.test(u)) return false
  if (/\.(?:jpg|jpeg|png|webp|gif|avif|bmp|svg)\b/i.test(u)) return true
  if (/\/(image|img|photo|media|cdn|thumbnail|orig)/i.test(u)) return true
  return false
}

interface ParsedItem {
  url: string
  thumb: string
  width?: number
  height?: number
  title?: string
  sourceDomain?: string
  sourceUrl?: string
}

function extractDupItems(decoded: string): ParsedItem[] {
  const out: ParsedItem[] = []
  const groupRe = /"(?:small|medium|large|other)_dups":\s*\[([\s\S]*?)\]/g
  for (const groupMatch of decoded.matchAll(groupRe)) {
    const inner = groupMatch[1]
    const itemRe = /\{[^{}]*?"url":"(https?:\/\/[^"]+)"[^{}]*?\}/g
    for (const m of inner.matchAll(itemRe)) {
      const url = m[1]
      const sizeM = m[0].match(/"text":"(\d+)[^\d](\d+)"/)
      out.push({
        url,
        thumb: url,
        width: sizeM ? Number(sizeM[1]) : undefined,
        height: sizeM ? Number(sizeM[2]) : undefined
      })
    }
  }
  return out
}

function extractSimilarItems(decoded: string): ParsedItem[] {
  const out: ParsedItem[] = []
  const itemRe =
    /"origUrl":"(https?:\/\/[^"]+)"[\s\S]{0,3000}?"snippet":\{([\s\S]*?)\}/g
  for (const m of decoded.matchAll(itemRe)) {
    const url = m[1]
    const sn = m[2]
    const titleM = sn.match(/"title":"([^"]+)"/)
    const domainM = sn.match(/"domain":"([^"]+)"/)
    const pageM = sn.match(/"url":"(https?:\/\/[^"]+)"/)
    const widthM = m[0].match(/"w":(\d+)/) || m[0].match(/"width":(\d+)/)
    const heightM = m[0].match(/"h":(\d+)/) || m[0].match(/"height":(\d+)/)
    out.push({
      url,
      thumb: url,
      width: widthM ? Number(widthM[1]) : undefined,
      height: heightM ? Number(heightM[1]) : undefined,
      title: titleM ? unescapeJsonString(titleM[1]) : undefined,
      sourceDomain: domainM?.[1],
      sourceUrl: pageM ? pageM[1].replace(/\\/g, '') : undefined
    })
  }
  return out
}

function unescapeJsonString(s: string): string {
  // Yandex packs UTF-8 surrogate escapes in their JSON; this handles the common ones
  return s.replace(/\\u([0-9a-fA-F]{4})/g, (_, h) =>
    String.fromCharCode(parseInt(h, 16))
  )
}

// Anonymous, no-auth file host with 1h expiry — used when the user uploads
// a local image. Yandex/Bing reverse-search needs a publicly-fetchable URL.
async function uploadToTempHost(
  bytes: Buffer,
  mime: string,
  filename: string
): Promise<string> {
  const form = new FormData()
  form.append('reqtype', 'fileupload')
  form.append('time', '1h')
  form.append('fileToUpload', new Blob([bytes], { type: mime }), filename)
  const res = await fetch(
    'https://litterbox.catbox.moe/resources/internals/api.php',
    {
      method: 'POST',
      headers: { 'User-Agent': CHROME_UA },
      body: form
    }
  )
  if (!res.ok) throw new Error(`Temp host responded ${res.status}`)
  const text = (await res.text()).trim()
  if (!/^https?:\/\//i.test(text)) {
    throw new Error('Temp host returned an unexpected response')
  }
  return text
}

async function yandexReverseSearch(
  imageUrl: string
): Promise<ImageSearchResult[]> {
  const params = new URLSearchParams({
    rpt: 'imageview',
    cbir_page: 'similar',
    url: imageUrl
  })
  const searchUrl = 'https://yandex.com/images/search?' + params.toString()
  const res = await fetch(searchUrl, {
    method: 'GET',
    redirect: 'follow',
    headers: {
      'User-Agent': CHROME_UA,
      'Accept-Language': 'en-US,en;q=0.9',
      Accept:
        'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8'
    }
  })
  if (!res.ok) throw new Error(`Yandex responded ${res.status}`)
  const html = await res.text()
  const decoded = decodeHtmlEntities(html)

  const dups = extractDupItems(decoded)
  const sims = extractSimilarItems(decoded)
  const merged = [...dups, ...sims]

  const seen = new Set<string>()
  const out: ImageSearchResult[] = []
  for (const it of merged) {
    if (!looksLikeImageUrl(it.url)) continue
    if (seen.has(it.url)) continue
    seen.add(it.url)
    const sourceDomain = it.sourceDomain || extractDomain(it.url)
    out.push({
      id: `rev-${out.length}`,
      url: it.url,
      thumbUrl: it.thumb,
      width: it.width,
      height: it.height,
      source: pickProviderForDomain(sourceDomain),
      sourceUrl: it.sourceUrl || it.url,
      alt: it.title,
      author: sourceDomain
    })
  }
  return out
}

function pickProviderForDomain(domain?: string): ImageSearchProvider {
  if (!domain) return 'cosmos'
  if (domain.includes('pinterest')) return 'pinterest'
  if (domain.includes('unsplash')) return 'unsplash'
  if (domain.includes('cosmos')) return 'cosmos'
  return 'cosmos'
}

export interface ReverseSearchInput {
  /** Either provide a URL OR a base64 image; one is required. */
  imageUrl?: string
  bytesBase64?: string
  mime?: string
  /** Optional preferred provider — used to filter / rank results. */
  provider?: ImageSearchProvider
  limit?: number
}

export interface ReverseSearchOutput {
  ok: boolean
  results: ImageSearchResult[]
  query: string
  /** The URL the search was actually performed against (may be a temp host URL). */
  resolvedImageUrl?: string
  tookMs: number
  error?: string
}

export async function reverseImageSearch(
  input: ReverseSearchInput
): Promise<ReverseSearchOutput> {
  const startedAt = Date.now()
  const limit = Math.min(Math.max(input.limit ?? 30, 1), 60)
  try {
    let imageUrl = input.imageUrl?.trim()
    if (!imageUrl && input.bytesBase64) {
      const buf = Buffer.from(input.bytesBase64, 'base64')
      if (buf.byteLength === 0) throw new Error('Image data is empty')
      if (buf.byteLength > 10 * 1024 * 1024) {
        throw new Error('Image is too large (max 10 MB)')
      }
      const mime = input.mime || 'image/jpeg'
      const ext = mimeToExt(mime, '')
      imageUrl = await uploadToTempHost(buf, mime, `lookup-${Date.now()}.${ext}`)
    }
    if (!imageUrl) {
      return {
        ok: false,
        results: [],
        query: '',
        tookMs: 0,
        error: 'Provide an image URL or upload an image file'
      }
    }
    if (!/^https?:\/\//i.test(imageUrl)) {
      return {
        ok: false,
        results: [],
        query: imageUrl,
        tookMs: Date.now() - startedAt,
        error: 'URL must start with http:// or https://'
      }
    }

    let results = await yandexReverseSearch(imageUrl)

    // Re-rank: results matching the preferred provider's domain come first.
    if (input.provider) {
      const domainHint =
        input.provider === 'pinterest'
          ? 'pinterest'
          : input.provider === 'unsplash'
            ? 'unsplash'
            : 'cosmos'
      results = results
        .map((r, idx) => ({ r, idx, match: (r.author || '').includes(domainHint) }))
        .sort((a, b) => Number(b.match) - Number(a.match) || a.idx - b.idx)
        .map((x) => x.r)
    }

    // Tag every result with the requested provider so the existing UI
    // colour-coding stays consistent (we still keep the real domain in `author`).
    if (input.provider) {
      results = results.map((r) => ({ ...r, source: input.provider as ImageSearchProvider }))
    }

    results = uniqueBy(results, (r) => r.url).slice(0, limit)
    return {
      ok: true,
      results,
      query: imageUrl,
      resolvedImageUrl: imageUrl,
      tookMs: Date.now() - startedAt
    }
  } catch (e) {
    const err = e as Error
    log.error('reverseImageSearch', err.message)
    return {
      ok: false,
      results: [],
      query: input.imageUrl ?? '',
      tookMs: Date.now() - startedAt,
      error: err.message
    }
  }
}
