'use server'

import { z } from 'zod'
import { db } from '@/lib/db'
import { buildRapportDisplayName } from '@/lib/rapport-naming'
import type { Company } from '@/lib/types'
import type { ActionResult } from './clients'

// Schéma du JSON renvoyé par Claude.ai / Comet (le même que extract-rapport.ts)
const ZPasted = z.object({
  type: z.enum(['SPANC', 'ITV', 'EtudeSol', 'Autre']).default('Autre'),
  client: z.object({
    nom: z.string().nullable().optional(),
    type: z.enum(['particulier', 'pro', 'sci', 'mairie']).nullable().optional(),
    telephone: z.string().nullable().optional(),
    email: z.string().nullable().optional(),
  }).optional(),
  adresse_intervention: z.object({
    rue: z.string().nullable().optional(),
    codePostal: z.string().nullable().optional(),
    ville: z.string().nullable().optional(),
  }).optional(),
  resume: z.string().optional(),
  recommandations: z.array(z.string()).optional(),
  objet_devis: z.string().optional(),
  travaux_proposes: z.array(
    z.object({
      designation: z.string(),
      description: z.string().nullable().optional(),
      quantite: z.coerce.number().nonnegative().default(1),
      unite: z.string().default('forfait'),
      prixUnitHT: z.coerce.number().nonnegative().default(0),
    }),
  ).optional(),
})

/**
 * Reçoit le JSON brut copié-collé depuis Claude.ai (qui peut être enrobé
 * de ```json ... ``` ou contenir du texte autour) + un rapportId.
 * - Crée le client si pas trouvé
 * - Met à jour le rapport (extraction, client lié)
 * - Renvoie les valeurs prêtes à initialiser le formulaire devis
 */
export async function pasteExtraction(rapportId: string, raw: string): Promise<ActionResult<{
  rapportId: string
  clientId: string
  objet: string
  lignes: Array<{ designation: string; description: string | null; quantite: number; unite: string; prixUnitHT: number; remisePct: number; position: number }>
}>> {
  // 1. Extraire le JSON (l'IA peut entourer de markdown)
  let json: unknown
  try {
    const cleaned = raw.trim()
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/\s*```$/i, '')
      .trim()
    // Tente direct
    try { json = JSON.parse(cleaned) }
    catch {
      // Sinon prend la première accolade jusqu'à la dernière
      const first = cleaned.indexOf('{')
      const last = cleaned.lastIndexOf('}')
      if (first === -1 || last === -1) throw new Error('Aucun JSON trouvé')
      json = JSON.parse(cleaned.substring(first, last + 1))
    }
  } catch (e) {
    return { ok: false, error: `JSON invalide : ${e instanceof Error ? e.message : 'erreur de parsing'}` }
  }

  const parsed = ZPasted.safeParse(json)
  if (!parsed.success) return { ok: false, error: `Schéma invalide : ${parsed.error.issues[0]?.message}` }
  const ex = parsed.data

  // 2. Charger le rapport
  const r = await db.rapport.findUnique({ where: { id: rapportId } })
  if (!r) return { ok: false, error: 'Rapport introuvable' }

  // 3. Trouver/créer le client
  let clientId: string | null = r.clientId
  const nom = ex.client?.nom?.trim()
  if (!clientId && nom) {
    // Cherche par nom + société
    const existing = await db.client.findFirst({
      where: { company: r.company, nom: { contains: nom } },
    })
    if (existing) {
      clientId = existing.id
    } else {
      const created = await db.client.create({
        data: {
          company: r.company,
          type: ex.client?.type || 'particulier',
          nom,
          telephone: ex.client?.telephone || null,
          email: ex.client?.email || null,
          adresse: ex.adresse_intervention?.rue || null,
          codePostal: ex.adresse_intervention?.codePostal || null,
          ville: ex.adresse_intervention?.ville || null,
        },
      })
      clientId = created.id
    }
  }
  if (!clientId) return { ok: false, error: 'Pas de client identifié dans le JSON' }

  // 4. Mettre à jour le rapport (avec displayName humain)
  const displayName = buildRapportDisplayName({
    clientNom: nom,
    type: ex.type,
    receivedAt: r.receivedAt,
    fallback: r.filename,
  })
  await db.rapport.update({
    where: { id: rapportId },
    data: {
      type: ex.type,
      clientId,
      clientNom: nom || null,
      displayName,
      adresse: ex.adresse_intervention?.rue || null,
      ville: ex.adresse_intervention?.ville || null,
      codePostal: ex.adresse_intervention?.codePostal || null,
      resume: ex.resume || null,
      recommandations: ex.recommandations ? JSON.stringify(ex.recommandations) : null,
      extractionRaw: JSON.stringify(ex),
      extractionDone: true,
      extractionAt: new Date(),
      extractionError: null,
    },
  })

  // 5. Construire les lignes de devis
  const lignes = (ex.travaux_proposes && ex.travaux_proposes.length > 0
    ? ex.travaux_proposes
    : [{ designation: 'Intervention selon rapport', description: null, quantite: 1, unite: 'forfait', prixUnitHT: 0 }]
  ).map((t, i) => ({
    designation: t.designation,
    description: t.description || null,
    quantite: t.quantite ?? 1,
    unite: t.unite || 'forfait',
    prixUnitHT: t.prixUnitHT ?? 0,
    remisePct: 0,
    position: i,
  }))

  const objet = ex.objet_devis || (ex.type === 'SPANC' ? 'Mise en conformité suite contrôle SPANC'
    : ex.type === 'ITV' ? 'Travaux suite inspection ITV'
    : ex.type === 'EtudeSol' ? 'Travaux suite étude de sol' : 'Intervention')

  return { ok: true, data: { rapportId, clientId, objet, lignes } }
}

/**
 * Construit le prompt à coller dans Claude.ai/Comet pour ce rapport.
 * Server-only car dépend de buildExtractionPrompt(company).
 */
export async function getExtractionPromptForRapport(rapportId: string): Promise<string> {
  const r = await db.rapport.findUnique({ where: { id: rapportId } })
  if (!r) return ''
  const { buildExtractionPrompt } = await import('@/lib/ai/extraction-prompt')
  return buildExtractionPrompt(r.company as Company)
}
