import OpenAI from 'openai'

let _client: OpenAI | null = null
export function openai(): OpenAI {
  if (_client) return _client
  const apiKey = process.env.OPENAI_API_KEY
  if (!apiKey) throw new Error('OPENAI_API_KEY manquante (voir .env.local)')
  _client = new OpenAI({ apiKey })
  return _client
}

export const VISION_MODEL = process.env.OPENAI_VISION_MODEL || 'gpt-4o-mini'
export const CHAT_MODEL = process.env.OPENAI_CHAT_MODEL || 'gpt-4o-mini'
