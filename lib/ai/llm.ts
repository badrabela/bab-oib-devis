/**
 * Wrapper LLM agnostique : Anthropic (Claude) prioritaire, OpenAI en fallback.
 * Le choix se fait au runtime selon les variables d'env disponibles.
 */
import Anthropic from '@anthropic-ai/sdk'
import OpenAI from 'openai'

export type Provider = 'anthropic' | 'openai' | 'none'

export function detectProvider(): Provider {
  const anth = process.env.ANTHROPIC_API_KEY
  if (anth && anth !== 'sk-test' && anth.startsWith('sk-ant-')) return 'anthropic'
  const oai = process.env.OPENAI_API_KEY
  if (oai && oai !== 'sk-test' && oai.startsWith('sk-')) return 'openai'
  return 'none'
}

export function isLlmConfigured(): boolean {
  return detectProvider() !== 'none'
}

// ---------- Anthropic ----------
let _anthropic: Anthropic | null = null
export function anthropic(): Anthropic {
  if (_anthropic) return _anthropic
  const key = process.env.ANTHROPIC_API_KEY
  if (!key) throw new Error('ANTHROPIC_API_KEY manquante')
  _anthropic = new Anthropic({ apiKey: key })
  return _anthropic
}

// Modèle par défaut : Claude Haiku 4.5 (rapide, économique, vision + PDF natif).
// Pour plus de qualité d'extraction sur des rapports complexes : claude-sonnet-4-6.
export const ANTHROPIC_MODEL = process.env.ANTHROPIC_MODEL || 'claude-haiku-4-5-20251001'
export const ANTHROPIC_VISION_MODEL = process.env.ANTHROPIC_VISION_MODEL || ANTHROPIC_MODEL

// ---------- OpenAI ----------
let _openai: OpenAI | null = null
export function openai(): OpenAI {
  if (_openai) return _openai
  const key = process.env.OPENAI_API_KEY
  if (!key) throw new Error('OPENAI_API_KEY manquante')
  _openai = new OpenAI({ apiKey: key })
  return _openai
}

export const OPENAI_VISION_MODEL = process.env.OPENAI_VISION_MODEL || 'gpt-4o-mini'
export const OPENAI_CHAT_MODEL = process.env.OPENAI_CHAT_MODEL || 'gpt-4o-mini'
