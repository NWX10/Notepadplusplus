export interface TranslateParams {
  text: string
  from: string
  to: string
  googleApiKey?: string
  signal?: AbortSignal
}

export interface TranslateResult {
  text: string
  detectedSource?: string
  provider: 'google' | 'mymemory'
}

async function translateGoogle(params: TranslateParams): Promise<TranslateResult> {
  const url = `https://translation.googleapis.com/language/translate/v2?key=${encodeURIComponent(params.googleApiKey ?? '')}`
  const body: Record<string, string> = {
    q: params.text,
    target: params.to,
    format: 'text'
  }
  if (params.from && params.from !== 'auto') body.source = params.from

  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal: params.signal
  })

  if (!response.ok) {
    const errBody = await response.text().catch(() => '')
    throw new Error(`Google Translate error ${response.status}: ${errBody || response.statusText}`)
  }

  const data = (await response.json()) as {
    data?: { translations?: { translatedText: string; detectedSourceLanguage?: string }[] }
  }
  const t = data.data?.translations?.[0]
  if (!t) throw new Error('Google Translate returned no result')
  return {
    text: t.translatedText,
    detectedSource: t.detectedSourceLanguage,
    provider: 'google'
  }
}

async function translateMyMemory(params: TranslateParams): Promise<TranslateResult> {
  const from = params.from === 'auto' ? 'autodetect' : params.from
  const langpair = `${from}|${params.to}`
  const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(params.text)}&langpair=${encodeURIComponent(langpair)}&de=user@notepadpluss.local`

  const response = await fetch(url, { signal: params.signal })
  if (!response.ok) {
    throw new Error(`MyMemory error ${response.status}: ${response.statusText}`)
  }
  const data = (await response.json()) as {
    responseStatus?: number
    responseData?: { translatedText: string; match?: number }
    matches?: { translation: string; quality: string }[]
  }
  if (data.responseStatus && data.responseStatus !== 200 && data.responseStatus !== 0) {
    const msg = (data.responseData as unknown as { translatedText?: string })?.translatedText ?? 'Unknown error'
    throw new Error(`MyMemory error ${data.responseStatus}: ${msg}`)
  }
  const text = data.responseData?.translatedText ?? ''
  return { text, provider: 'mymemory' }
}

import { log } from '@/lib/logger'

export async function translateText(params: TranslateParams): Promise<TranslateResult> {
  if (params.googleApiKey && params.googleApiKey.trim().length > 0) {
    try {
      return await translateGoogle(params)
    } catch (err) {
      log.warn('translate', 'Google Translate failed, falling back to MyMemory:', err)
    }
  }
  return translateMyMemory(params)
}
