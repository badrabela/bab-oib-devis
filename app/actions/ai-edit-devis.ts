'use server'

import { z } from 'zod'
import { revalidatePath } from 'next/cache'
import { db } from '@/lib/db'
import { detectProvider, anthropic, ANTHROPIC_MODEL, openai, OPENAI_CHAT_MODEL } from '@/lib/ai/llm'
import { calcLigneTotal, calcMontants } from '@/lib/types'
import type { ActionResult } from './clients'

const ZLigneOut = z.object({
  designation: z.string(),
  description: z.string().nullable().optional(),
  quantite: z.coerce.number().nonnegative().default(1),
  unite: z.string().default('forfait'),
  prixUnitHT: z.coerce.number().nonnegative().default(0),
  remisePct: z.coerce.number().min(0).max(100).default(0),
  aConfirmer: z.boolean().optional().default(false),
})

const ZAiOut = z.object({
  objet: z.string().optional(),
  conditions: z.string().nullable().optional(),
  notes: z.string().nullable().optional(),
  tauxTVA: z.coerce.number().min(0).max(20).optional(),
  acompteRate: z.coerce.number().min(0).max(100).optional(),
  validiteJours: z.coerce.number().int().positive().optional(),
  lignes: z.array(ZLigneOut).min(1),
  message: z.string().optional(),
})

const SYSTEM = `Tu es un assistant qui modifie un devis OIB / BAB Assainissement à partir d'une instruction utilisateur en langage naturel.

Règles :
- Tu reçois le devis actuel (JSON) et une instruction.
- Tu renvoies UNIQUEMENT un JSON conforme au schéma demandé. Aucun texte avant/après.
- Tu modifies UNIQUEMENT ce que l'instruction demande. Tout le reste reste identique.
- Si l'instruction est ambiguë, fais le choix le plus probable et explique-le dans le champ "message".
- Si on demande un prix : mets-le précisément. Si on demande une remise, ajuste remisePct.
- aConfirmer doit passer à false dès que tu mets un prix sûr.
- Ne mentionne JAMAIS d'urgence 24h/24 (BAB ne fait pas d'urgence).
- "message" : 1 phrase courte qui explique ce que tu as changé (s'affichera en toast).`

function tryParseJson(raw: string): unknown {
  const cleaned = raw.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim()
  try { return JSON.parse(cleaned) } catch {
    const first = cleaned.indexOf('{')
    const last = cleaned.lastIndexOf('}')
    if (first === -1 || last === -1) throw new Error('Aucun JSON trouvé dans la réponse IA')
    return JSON.parse(cleaned.substring(first, last + 1))
  }
}

export async function aiEditDevis(devisId: string, instruction: string): Promise<ActionResult<{ message: string }>> {
  if (!instruction.trim()) return { ok: false, error: 'Instruction vide' }

  const provider = detectProvider()
  if (provider === 'none') return { ok: false, error: "Pas de clé IA configurée (ANTHROPIC_API_KEY)" }

  const d = await db.devis.findUnique({
    where: { id: devisId },
    include: { lignes: { orderBy: { position: 'asc' } } },
  })
  if (!d) return { ok: false, error: 'Devis introuvable' }

  // Préparer le devis actuel pour l'IA
  const current = {
    objet: d.objet,
    conditions: d.conditions,
    notes: d.notes,
    tauxTVA: d.tauxTVA,
    acompteRate: d.acompteRate,
    validiteJours: d.validiteJours,
    lignes: d.lignes.map((l) => ({
      designation: l.designation,
      description: l.description,
      quantite: l.quantite,
      unite: l.unite,
      prixUnitHT: l.prixUnitHT,
      remisePct: l.remisePct,
      aConfirmer: l.aConfirmer,
    })),
  }

  const userMsg = `## Devis actuel
\`\`\`json
${JSON.stringify(current, null, 2)}
\`\`\`

## Instruction utilisateur
${instruction}

## Schéma JSON de réponse attendue
\`\`\`
{
  "objet": "string (optionnel, garde l'actuel si non modifié)",
  "tauxTVA": number (optionnel),
  "acompteRate": number (optionnel),
  "validiteJours": number (optionnel),
  "conditions": "string|null (optionnel)",
  "notes": "string|null (optionnel)",
  "lignes": [
    { "designation": "...", "description": "...|null", "quantite": 1, "unite": "forfait|u|h|m²|m³|ml", "prixUnitHT": 0, "remisePct": 0, "aConfirmer": false }
  ],
  "message": "1 phrase qui explique le changement"
}
\`\`\`

Réponds UNIQUEMENT par le JSON.`

  let raw = ''
  try {
    if (provider === 'anthropic') {
      const resp = await anthropic().messages.create({
        model: ANTHROPIC_MODEL,
        max_tokens: 4096,
        system: SYSTEM,
        messages: [{ role: 'user', content: userMsg }],
      })
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const block = (resp.content as any[]).find((b) => b.type === 'text')
      raw = block && 'text' in block ? (block.text as string) : ''
    } else {
      const resp = await openai().chat.completions.create({
        model: OPENAI_CHAT_MODEL,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: SYSTEM },
          { role: 'user', content: userMsg },
        ],
      })
      raw = resp.choices[0]?.message?.content || ''
    }
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : 'Erreur IA' }
  }

  let parsed: z.infer<typeof ZAiOut>
  try {
    const json = tryParseJson(raw)
    const safe = ZAiOut.safeParse(json)
    if (!safe.success) return { ok: false, error: `Schéma IA invalide : ${safe.error.issues[0]?.message}` }
    parsed = safe.data
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : 'JSON IA illisible' }
  }

  // Calcul des totaux
  const lignes = parsed.lignes.map((l, i) => ({
    position: i,
    designation: l.designation,
    description: l.description ?? null,
    quantite: l.quantite,
    unite: l.unite,
    prixUnitHT: l.prixUnitHT,
    remisePct: l.remisePct,
    totalHT: calcLigneTotal({ quantite: l.quantite, prixUnitHT: l.prixUnitHT, remisePct: l.remisePct }),
    aConfirmer: l.aConfirmer ?? false,
  }))
  const tauxTVA = parsed.tauxTVA ?? d.tauxTVA
  const { montantHT, montantTVA, montantTTC } = calcMontants(lignes, tauxTVA)

  await db.$transaction([
    db.ligneDevis.deleteMany({ where: { devisId } }),
    db.devis.update({
      where: { id: devisId },
      data: {
        objet: parsed.objet ?? d.objet,
        conditions: parsed.conditions ?? d.conditions,
        notes: parsed.notes ?? d.notes,
        tauxTVA,
        acompteRate: parsed.acompteRate ?? d.acompteRate,
        validiteJours: parsed.validiteJours ?? d.validiteJours,
        montantHT, montantTVA, montantTTC,
        lignes: { create: lignes },
      },
    }),
  ])

  revalidatePath('/devis')
  revalidatePath(`/devis/${devisId}`)
  return { ok: true, data: { message: parsed.message || 'Devis modifié' } }
}
