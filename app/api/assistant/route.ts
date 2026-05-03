import { NextRequest } from 'next/server'
import { openai, CHAT_MODEL } from '@/lib/ai/openai'
import { buildAssistantContext } from '@/lib/ai/assistant-context'
import { ZCompany, type Company } from '@/lib/types'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const SYSTEM = `Tu es l'assistant interne d'OIB / BAB Assainissement. Tu aides Badr (gérant BAB, Saint-Mandé) et son équipe à gérer devis, factures, paiements, relances et rapports terrain (SPANC, ITV, étude de sol).

Règles strictes :
- Réponds en français, court, factuel.
- BAB ne fait PAS d'urgence 24h/24. Métier = mise en conformité, travaux planifiés. Ne jamais suggérer "intervention urgente".
- Si on te demande une relance, propose un texte poli et clair en moins de 6 phrases.
- Tu peux t'appuyer sur le contexte fourni (devis, factures, rapports). Ne suppose rien hors de ce contexte ; si l'info manque, dis-le.`

interface Body {
  company?: 'OIB' | 'BAB'
  messages: Array<{ role: 'user' | 'assistant'; content: string }>
}

export async function POST(req: NextRequest) {
  let body: Body
  try {
    body = (await req.json()) as Body
  } catch {
    return new Response('JSON invalide', { status: 400 })
  }

  const company = ZCompany.safeParse(body.company).success ? (body.company as Company) : undefined
  const context = await buildAssistantContext(company)

  const stream = await openai().chat.completions.create({
    model: CHAT_MODEL,
    stream: true,
    messages: [
      { role: 'system', content: SYSTEM },
      { role: 'system', content: context },
      ...body.messages,
    ],
  })

  const encoder = new TextEncoder()
  const readable = new ReadableStream({
    async start(controller) {
      try {
        for await (const chunk of stream) {
          const delta = chunk.choices[0]?.delta?.content || ''
          if (delta) controller.enqueue(encoder.encode(delta))
        }
      } catch (e) {
        controller.enqueue(encoder.encode(`\n[erreur: ${e instanceof Error ? e.message : 'inconnue'}]`))
      } finally {
        controller.close()
      }
    },
  })

  return new Response(readable, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } })
}
