import fs from 'node:fs/promises'
import path from 'node:path'
import { z } from 'zod'
import { db } from '@/lib/db'
import { openai, VISION_MODEL } from './openai'
import { buildRapportDisplayName } from '@/lib/rapport-naming'

// Schéma de sortie attendu de l'IA
export const ZExtraction = z.object({
  type: z.enum(['SPANC', 'ITV', 'EtudeSol', 'Autre']),
  client: z.object({
    nom: z.string().nullable(),
    type: z.enum(['particulier', 'pro', 'sci', 'mairie']).nullable(),
    telephone: z.string().nullable(),
    email: z.string().nullable(),
  }),
  adresse_intervention: z.object({
    rue: z.string().nullable(),
    codePostal: z.string().nullable(),
    ville: z.string().nullable(),
  }),
  date_intervention: z.string().nullable(),
  resume: z.string(),
  recommandations: z.array(z.string()),
  conformite: z.enum(['conforme', 'non_conforme', 'a_surveiller', 'inconnu']).default('inconnu'),
  travaux_proposes: z.array(
    z.object({
      designation: z.string(),
      quantite: z.number().default(1),
      unite: z.string().default('forfait'),
      prixUnitHT_estime: z.number().nullable(),
    }),
  ),
})
export type Extraction = z.infer<typeof ZExtraction>

const SYSTEM_PROMPT = `Tu es un expert métier en assainissement (SPANC, ITV, étude de sol) qui assiste deux entreprises françaises (OIB, BAB).
Ton rôle : lire un rapport terrain (PDF ou image) et en extraire les informations structurées qui serviront à pré-remplir un DEVIS pour le client.

Règles :
- Réponds UNIQUEMENT en JSON valide, conforme au schéma fourni.
- N'invente pas. Si une info est absente, mets null.
- Pour les travaux proposés : déduis-les des recommandations du rapport. Estime des prix HT marché en France 2025-2026 si tu en es sûr ; sinon laisse prixUnitHT_estime à null.
- Ne mentionne JAMAIS d'urgence 24h/24 (BAB ne fait pas d'urgence). Métier réel : mise en conformité, travaux planifiés.
- conformite : déduis-la des conclusions du rapport.`

export async function extractRapport(rapportId: string): Promise<Extraction | null> {
  const r = await db.rapport.findUnique({ where: { id: rapportId } })
  if (!r) throw new Error('Rapport introuvable')

  let buf: Buffer
  try {
    buf = await fs.readFile(r.storagePath)
  } catch (e) {
    await db.rapport.update({
      where: { id: rapportId },
      data: { extractionDone: false, extractionError: 'Fichier source introuvable' },
    })
    throw e
  }

  const mime = r.mimeType || (path.extname(r.filename).toLowerCase() === '.pdf' ? 'application/pdf' : 'image/png')
  const dataUrl = `data:${mime};base64,${buf.toString('base64')}`

  try {
    const resp = await openai().chat.completions.create({
      model: VISION_MODEL,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        {
          role: 'user',
          content: [
            {
              type: 'text',
              text:
                'Voici un rapport terrain (assainissement). Extrais-en un JSON conforme à ce schéma :\n' +
                JSON.stringify(
                  {
                    type: 'SPANC | ITV | EtudeSol | Autre',
                    client: { nom: 'string|null', type: 'particulier|pro|sci|mairie|null', telephone: 'string|null', email: 'string|null' },
                    adresse_intervention: { rue: 'string|null', codePostal: 'string|null', ville: 'string|null' },
                    date_intervention: 'YYYY-MM-DD|null',
                    resume: 'string (3-5 lignes max)',
                    recommandations: ['string', '…'],
                    conformite: 'conforme | non_conforme | a_surveiller | inconnu',
                    travaux_proposes: [
                      { designation: 'string', quantite: 1, unite: 'forfait|h|m²|m³|u', prixUnitHT_estime: 'number|null' },
                    ],
                  },
                  null,
                  2,
                ),
            },
            { type: 'image_url', image_url: { url: dataUrl } },
          ],
        },
      ],
    })

    const raw = resp.choices[0]?.message?.content || '{}'
    const json = JSON.parse(raw)
    const parsed = ZExtraction.safeParse(json)
    if (!parsed.success) {
      await db.rapport.update({
        where: { id: rapportId },
        data: {
          extractionRaw: raw,
          extractionError: parsed.error.issues[0]?.message || 'Schéma invalide',
          extractionDone: false,
        },
      })
      return null
    }

    const ex = parsed.data
    const displayName = buildRapportDisplayName({
      clientNom: ex.client.nom,
      type: ex.type,
      receivedAt: r.receivedAt,
      fallback: r.filename,
    })
    await db.rapport.update({
      where: { id: rapportId },
      data: {
        type: ex.type,
        extractionRaw: JSON.stringify(ex),
        extractionDone: true,
        extractionAt: new Date(),
        extractionError: null,
        clientNom: ex.client.nom,
        displayName,
        adresse: ex.adresse_intervention.rue,
        ville: ex.adresse_intervention.ville,
        codePostal: ex.adresse_intervention.codePostal,
        resume: ex.resume,
        recommandations: JSON.stringify(ex.recommandations),
      },
    })

    return ex
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'Erreur extraction'
    await db.rapport.update({
      where: { id: rapportId },
      data: { extractionDone: false, extractionError: msg },
    })
    throw e
  }
}
