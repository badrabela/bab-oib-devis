import path from 'node:path'
import { z } from 'zod'
import { db } from '@/lib/db'
import {
  detectProvider,
  anthropic, ANTHROPIC_VISION_MODEL,
  openai, OPENAI_VISION_MODEL,
} from './llm'
import { buildRapportDisplayName } from '@/lib/rapport-naming'
import { CATALOG } from '@/lib/catalog'
import { readFile } from '@/lib/storage'

// Schéma de sortie attendu de l'IA
export const ZExtraction = z.object({
  type: z.enum(['SPANC', 'ConformiteCollectif', 'ITV', 'EtudeSol', 'Autre']),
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

// Catalogue compact injecté dans le prompt système pour que l'IA pioche
// dans des prestations standardisées au lieu d'inventer.
const CATALOG_HINT = CATALOG.map((p) =>
  `- "${p.designation}" [${p.categorie}/${p.unite}] : bas ${p.prixBas}€ / moyen ${p.prixMoyen}€ / haut ${p.prixHaut}€`
).join('\n')

const SYSTEM_PROMPT = `Tu es un expert métier en assainissement français qui assiste deux entreprises (OIB, BAB).
Ton rôle : lire un rapport terrain (PDF ou image) et extraire les informations qui serviront à pré-remplir un DEVIS.

Distinction TYPE — c'est CRITIQUE, ne te trompe pas :
- "SPANC" = Assainissement Non Collectif uniquement. Maison NON raccordée au réseau public, eaux usées traitées sur place : fosse toutes eaux, microstation, filtre à sable, tertre, lit d'épandage. Le contrôleur est un agent SPANC d'une collectivité.
- "ConformiteCollectif" = Assainissement Collectif. Maison raccordée (ou à raccorder) au réseau public d'égout. Sujets : branchement public, séparatif EU/EP, conformité du raccordement, test à la fumée/colorant/étanchéité du branchement. Souvent commandé par la régie d'assainissement / mairie / vente immobilière.
- "ITV" = Inspection Télévisée des canalisations (caméra). Peut concerner ANC OU collectif. À choisir uniquement si le rapport est centré sur l'inspection caméra.
- "EtudeSol" = étude géotechnique (perméabilité, sondages tarière) — préalable obligatoire à un dispositif ANC.
- "Autre" = tout le reste.

Règle de désambiguïsation : si le rapport mentionne "raccordement", "branchement public", "séparatif EU/EP", "réseau collectif", "conformité de branchement" → c'est ConformiteCollectif, JAMAIS SPANC. Si le rapport mentionne "fosse", "microstation", "filtre à sable", "tertre", "épandage", "ANC" → c'est SPANC.

Règles générales :
- Réponds UNIQUEMENT en JSON valide, conforme au schéma. Aucun texte avant ou après.
- N'invente pas. Si une info est absente, mets null.
- Pour les travaux proposés : pioche **autant que possible** dans le CATALOGUE OIB/BAB ci-dessous. Reprends les designations EXACTES pour matcher les prestations facturables. Pour le prix : par défaut prends "moyen" ; si chantier complexe (accès difficile, dalle béton, profondeur, sous nappe) prends "haut" ; si cas simple (terrain meuble, accès facile) prends "bas".
- Ne mentionne JAMAIS d'urgence 24h/24 ni d'intervention rapide (BAB ne fait pas d'urgence — sous-traitée). Métier réel : mise en conformité, travaux planifiés.
- conformite : déduis-la des conclusions du rapport.
- Pour le client : extrais le NOM DU PROPRIÉTAIRE / titulaire du rapport, pas l'inspecteur ni la collectivité.

## Traductions désordres → prestations
- "Descente EP raccordée EU" → "Séparation et détournement descente EP"
- "Regard de façade absent" / "regard limite propriété manquant" → "Création regard EU 40×40 cm + tampon B125"
- "Canalisation EU fissurée" → "Fourniture + pose PVC CR8 Ø160" + ouverture tranchée + remblai
- "Siphon de sol raccordé EU" → "Condamnation siphon de sol raccordé EU"
- "Fosse pleine / non conforme" → vidange + neutralisation + microstation OU filtre à sable
- "Infiltration en nappe" → poste de relevage / pompe ANC
- Pour réparation canalisation : ajoute SYSTÉMATIQUEMENT ouverture tranchée + remblai en plus du tube

## Catalogue OIB/BAB (utiliser ces designations EXACTEMENT)
${CATALOG_HINT}`

const SCHEMA_TEXT = JSON.stringify(
  {
    type: 'SPANC | ConformiteCollectif | ITV | EtudeSol | Autre',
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
)

function tryParseJson(raw: string): unknown {
  const cleaned = raw.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim()
  try { return JSON.parse(cleaned) } catch {
    const first = cleaned.indexOf('{')
    const last = cleaned.lastIndexOf('}')
    if (first === -1 || last === -1) throw new Error('Aucun JSON trouvé dans la réponse')
    return JSON.parse(cleaned.substring(first, last + 1))
  }
}

async function callAnthropic(buf: Buffer, mime: string): Promise<string> {
  const userText = `Voici un rapport terrain (assainissement). Extrais-en un JSON conforme à ce schéma :\n${SCHEMA_TEXT}\n\nRéponds UNIQUEMENT par le JSON.`
  // Anthropic supporte les PDF en image base64 (document type) et les images PNG/JPG
  const isPdf = mime === 'application/pdf'
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const content: any[] = [{ type: 'text', text: userText }]
  content.push({
    type: isPdf ? 'document' : 'image',
    source: {
      type: 'base64',
      media_type: mime,
      data: buf.toString('base64'),
    },
  })
  const resp = await anthropic().messages.create({
    model: ANTHROPIC_VISION_MODEL,
    max_tokens: 4096,
    system: SYSTEM_PROMPT,
    messages: [{ role: 'user', content }],
  })
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const block = (resp.content as any[]).find((b) => b.type === 'text')
  return block && 'text' in block ? (block.text as string) : ''
}

async function callOpenAI(buf: Buffer, mime: string): Promise<string> {
  const dataUrl = `data:${mime};base64,${buf.toString('base64')}`
  const resp = await openai().chat.completions.create({
    model: OPENAI_VISION_MODEL,
    response_format: { type: 'json_object' },
    messages: [
      { role: 'system', content: SYSTEM_PROMPT },
      {
        role: 'user',
        content: [
          { type: 'text', text: `Extrais-en un JSON conforme à ce schéma :\n${SCHEMA_TEXT}` },
          { type: 'image_url', image_url: { url: dataUrl } },
        ],
      },
    ],
  })
  return resp.choices[0]?.message?.content || '{}'
}

export async function extractRapport(rapportId: string): Promise<Extraction | null> {
  const r = await db.rapport.findUnique({ where: { id: rapportId } })
  if (!r) throw new Error('Rapport introuvable')

  const provider = detectProvider()
  if (provider === 'none') {
    await db.rapport.update({
      where: { id: rapportId },
      data: { extractionDone: false, extractionError: 'Aucun provider IA configuré (ANTHROPIC_API_KEY ou OPENAI_API_KEY)' },
    })
    return null
  }

  let buf: Buffer
  try {
    buf = await readFile(r.storagePath)
  } catch (e) {
    await db.rapport.update({
      where: { id: rapportId },
      data: { extractionDone: false, extractionError: 'Fichier source introuvable' },
    })
    throw e
  }

  const mime = r.mimeType || (path.extname(r.filename).toLowerCase() === '.pdf' ? 'application/pdf' : 'image/png')

  try {
    const raw = provider === 'anthropic' ? await callAnthropic(buf, mime) : await callOpenAI(buf, mime)
    const json = tryParseJson(raw)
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
