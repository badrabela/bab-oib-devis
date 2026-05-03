'use server'

import { revalidatePath } from 'next/cache'
import { db } from '@/lib/db'
import {
  ZCompany, type Company, type RapportType,
  calcLigneTotal, calcMontants,
} from '@/lib/types'
import { nextDevisNumero } from '@/lib/numbering'
import type { ActionResult } from './clients'

interface Travail {
  designation: string
  description?: string | null
  quantite?: number
  unite?: string
  prixUnitHT_estime?: number | null
}

interface Extraction {
  type?: RapportType
  client?: { nom?: string | null; type?: string | null; telephone?: string | null; email?: string | null }
  adresse_intervention?: { rue?: string | null; codePostal?: string | null; ville?: string | null }
  resume?: string
  recommandations?: string[]
  conformite?: string
  travaux_proposes?: Travail[]
}

export interface RapportSummary {
  rapportId: string
  filename: string
  displayName: string | null
  type: RapportType
  status: string
  receivedAt: Date
  company: Company
  hasExtraction: boolean
  extractionError: string | null
  extraction: Extraction | null
  client: { id: string; nom: string } | null
  clientNomFromAi: string | null
  adresseFromAi: { rue: string | null; codePostal: string | null; ville: string | null }
  // suggestions
  needsClient: boolean
  needsType: boolean
  needsObjet: boolean
  hasMissingPrices: boolean
  suggestedObjet: string
}

const OBJET_PAR_TYPE: Record<RapportType, string> = {
  SPANC: 'Mise en conformité installation ANC suite contrôle SPANC',
  ConformiteCollectif: 'Mise en conformité raccordement assainissement collectif',
  ITV: 'Travaux suite inspection ITV',
  EtudeSol: 'Travaux suite étude de sol',
  Autre: 'Intervention',
}

export async function getRapportSummary(rapportId: string): Promise<RapportSummary | null> {
  const r = await db.rapport.findUnique({ where: { id: rapportId }, include: { client: true } })
  if (!r) return null
  let extraction: Extraction | null = null
  try { if (r.extractionRaw) extraction = JSON.parse(r.extractionRaw) as Extraction } catch {/* ignore */}

  const travaux = extraction?.travaux_proposes || []
  const hasMissingPrices = travaux.length === 0 || travaux.some((t) => !t.prixUnitHT_estime || t.prixUnitHT_estime === 0)

  return {
    rapportId: r.id,
    filename: r.filename,
    displayName: r.displayName,
    type: r.type as RapportType,
    status: r.status,
    receivedAt: r.receivedAt,
    company: r.company as Company,
    hasExtraction: r.extractionDone,
    extractionError: r.extractionError,
    extraction,
    client: r.client ? { id: r.client.id, nom: r.client.nom } : null,
    clientNomFromAi: r.clientNom,
    adresseFromAi: { rue: r.adresse, codePostal: r.codePostal, ville: r.ville },
    needsClient: !r.clientId,
    needsType: !r.type || r.type === 'Autre',
    needsObjet: false, // toujours auto-suggéré
    hasMissingPrices,
    suggestedObjet: OBJET_PAR_TYPE[(r.type as RapportType) || 'Autre'],
  }
}

interface CompletionInput {
  rapportId: string
  // Choix utilisateur via questions à choix multiples (overrides l'IA)
  clientId?: string                  // si "client existant" choisi
  newClient?: {                      // si "nouveau client" choisi
    nom: string
    type?: string
    email?: string | null
    telephone?: string | null
    adresse?: string | null
    codePostal?: string | null
    ville?: string | null
  }
  type?: RapportType                 // si type override
  objet?: string                     // si surcharge objet
  acompteRate?: number               // 30, 50, 70
  validiteJours?: number             // 30, 60, 90
  tauxTVA?: number                   // 10, 20
  complexite?: 'simple' | 'moyen' | 'complexe'  // pioche dans fourchette catalogue
  coefAjustement?: number            // 0.7 à 1.5, multiplicateur global appliqué après
}

/**
 * Génère un devis BROUILLON depuis un rapport :
 * - Crée le client si besoin (newClient)
 * - Reprend les lignes de l'extraction IA, marque "à confirmer" celles sans prix
 * - Si pas d'extraction du tout : crée une seule ligne placeholder "à confirmer"
 */
export async function createDevisFromRapport(input: CompletionInput): Promise<ActionResult<{ id: string; numero: string; aConfirmer: number }>> {
  const r = await db.rapport.findUnique({ where: { id: input.rapportId } })
  if (!r) return { ok: false, error: 'Rapport introuvable' }
  const company = ZCompany.safeParse(r.company)
  if (!company.success) return { ok: false, error: 'Société invalide sur le rapport' }

  // 1. Résoudre le client
  let clientId: string | null = input.clientId || r.clientId || null
  if (!clientId && input.newClient) {
    const c = await db.client.create({
      data: {
        company: company.data,
        type: input.newClient.type || 'particulier',
        nom: input.newClient.nom,
        email: input.newClient.email || null,
        telephone: input.newClient.telephone || null,
        adresse: input.newClient.adresse || r.adresse || null,
        codePostal: input.newClient.codePostal || r.codePostal || null,
        ville: input.newClient.ville || r.ville || null,
      },
    })
    clientId = c.id
  }
  if (!clientId) return { ok: false, error: 'Aucun client choisi (ni existant, ni nouveau)' }

  // 2. Type final
  const type: RapportType = input.type || (r.type as RapportType) || 'Autre'
  const objet = input.objet || OBJET_PAR_TYPE[type]

  // 3. Lignes : depuis l'extraction si présente
  let extraction: Extraction | null = null
  try { if (r.extractionRaw) extraction = JSON.parse(r.extractionRaw) as Extraction } catch {/* ignore */}

  const lignesSrc: Travail[] = extraction?.travaux_proposes && extraction.travaux_proposes.length > 0
    ? extraction.travaux_proposes
    : [{ designation: 'Intervention selon rapport', quantite: 1, unite: 'forfait', prixUnitHT_estime: null }]

  const tauxTVA = input.tauxTVA ?? (type === 'SPANC' || type === 'ConformiteCollectif' ? 10 : 20)
  const acompteRate = input.acompteRate ?? 50 // 50% par défaut
  const validiteJours = input.validiteJours ?? 30

  // Catalogue : si la prestation matche, on pioche dans la fourchette selon complexité
  const { findPrestation, priceForComplexite } = await import('@/lib/catalog')
  const complexite = input.complexite || 'moyen'
  const coef = input.coefAjustement ?? 1

  const lignes = lignesSrc.map((t, i) => {
    let prix = t.prixUnitHT_estime ?? 0
    // Si on trouve la prestation dans le catalogue, on PRÉFÈRE le prix catalogue
    // ajusté à la complexité (plus fiable que l'estimation IA brute)
    const match = findPrestation(t.designation)
    if (match) prix = priceForComplexite(match, complexite)
    // Coefficient global d'ajustement (ex: 110% pour ajout 10% urgence/contrainte)
    if (coef !== 1) prix = Math.round(prix * coef)

    const qte = t.quantite ?? 1
    return {
      position: i,
      designation: t.designation,
      description: t.description || null,
      quantite: qte,
      unite: t.unite || 'forfait',
      prixUnitHT: prix,
      remisePct: 0,
      totalHT: calcLigneTotal({ quantite: qte, prixUnitHT: prix, remisePct: 0 }),
      aConfirmer: prix === 0,
    }
  })

  const { montantHT, montantTVA, montantTTC } = calcMontants(lignes, tauxTVA)
  const expireLe = new Date()
  expireLe.setDate(expireLe.getDate() + validiteJours)

  // 4. Création
  const numero = await nextDevisNumero(company.data)
  const devis = await db.devis.create({
    data: {
      numero,
      company: company.data,
      clientId,
      rapportId: r.id,
      objet,
      tauxTVA,
      acompteRate,
      validiteJours,
      // Pas de doublon : le bloc "Conditions" du PDF a déjà toutes les mentions standards
      conditions: null,
      notes: lignes.some((l) => l.aConfirmer)
        ? '⚠️ Certaines lignes sont marquées "À confirmer" — prix à vérifier avant envoi au client.'
        : null,
      montantHT, montantTVA, montantTTC, expireLe,
      lignes: { create: lignes },
    },
  })

  // Mettre à jour le rapport
  await db.rapport.update({
    where: { id: r.id },
    data: { status: 'traite', clientId, type },
  })

  const aConfirmer = lignes.filter((l) => l.aConfirmer).length
  revalidatePath('/devis')
  revalidatePath('/rapports')
  revalidatePath(`/rapports/${r.id}`)
  return { ok: true, data: { id: devis.id, numero, aConfirmer } }
}
