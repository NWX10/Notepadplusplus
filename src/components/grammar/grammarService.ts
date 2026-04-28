export interface GrammarMatch {
  message: string
  shortMessage?: string
  offset: number
  length: number
  rule: { id: string; description: string; category?: { id: string; name: string }; issueType?: string }
  replacements: { value: string }[]
  context: { text: string; offset: number; length: number }
}

export interface GrammarResult {
  matches: GrammarMatch[]
  language: string
}

export function isGrammarCheckEnabled(
  settings: { languageToolEnabled?: boolean } | null | undefined
): boolean {
  return settings?.languageToolEnabled !== false
}

interface CheckParams {
  text: string
  language: string
  endpoint?: string
  apiKey?: string
  username?: string
  signal?: AbortSignal
}

const DEFAULT_ENDPOINT = 'https://api.languagetool.org'

export async function checkGrammar(params: CheckParams): Promise<GrammarResult> {
  const endpoint = params.endpoint?.replace(/\/+$/, '') || DEFAULT_ENDPOINT
  const url = `${endpoint}/v2/check`
  const body = new URLSearchParams()
  body.set('text', params.text)
  body.set('language', params.language)
  body.set('enabledOnly', 'false')
  if (params.apiKey) body.set('apiKey', params.apiKey)
  if (params.username) body.set('username', params.username)

  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' },
    body: body.toString(),
    signal: params.signal
  })

  if (!response.ok) {
    const text = await response.text().catch(() => '')
    throw new Error(`LanguageTool error ${response.status}: ${text || response.statusText}`)
  }

  const data = (await response.json()) as { matches?: GrammarMatch[]; language?: { code: string } }
  return { matches: data.matches ?? [], language: data.language?.code ?? params.language }
}
