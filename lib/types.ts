// Types métier partagés (sources : Prisma + champs UI)
import { z } from 'zod'

export const COMPANIES = ['OIB', 'BAB'] as const
export type Company = (typeof COMPANIES)[number]

// SPANC          = contrôle ANC (Service Public d'Assainissement Non Collectif),
//                  uniquement maisons non raccordées au réseau public (fosses, microstations)
// ConformiteCollectif = raccordement au réseau public d'égout (séparatif EU/EP, branchement)
// ITV            = inspection télévisée (peut s'appliquer aux deux régimes)
// EtudeSol       = étude géotechnique (souvent pour dimensionner ANC)
// Autre          = tout le reste
export const RAPPORT_TYPES = ['SPANC', 'ConformiteCollectif', 'ITV', 'EtudeSol', 'Autre'] as const
export type RapportType = (typeof RAPPORT_TYPES)[number]

export const RAPPORT_STATUSES = ['non_traite', 'traite', 'archive'] as const
export type RapportStatus = (typeof RAPPORT_STATUSES)[number]

export const DEVIS_STATUSES = ['brouillon', 'envoye', 'signe', 'refuse', 'expire'] as const
export type DevisStatus = (typeof DEVIS_STATUSES)[number]

export const FACTURE_TYPES = ['acompte', 'solde', 'totale', 'avoir'] as const
export type FactureType = (typeof FACTURE_TYPES)[number]

export const FACTURE_STATUSES = ['brouillon', 'envoyee', 'payee', 'en_retard', 'annulee'] as const
export type FactureStatus = (typeof FACTURE_STATUSES)[number]

export const PAIEMENT_METHODES = ['virement', 'cheque', 'carte', 'especes'] as const
export type PaiementMethode = (typeof PAIEMENT_METHODES)[number]

export const CLIENT_TYPES = ['particulier', 'pro', 'sci', 'mairie'] as const
export type ClientType = (typeof CLIENT_TYPES)[number]

export const UNITES = ['u', 'h', 'jour', 'forfait', 'm', 'm²', 'm³', 'kg', 't'] as const

// ===== Schemas Zod =====

export const ZCompany = z.enum(COMPANIES)

export const ZClientInput = z.object({
  company: ZCompany,
  type: z.enum(CLIENT_TYPES).default('particulier'),
  nom: z.string().min(2, 'Nom trop court'),
  email: z.string().email().optional().or(z.literal('')),
  telephone: z.string().optional(),
  adresse: z.string().optional(),
  codePostal: z.string().optional(),
  ville: z.string().optional(),
  siren: z.string().optional(),
  notes: z.string().optional(),
})
export type ClientInput = z.infer<typeof ZClientInput>

export const ZLigneDevisInput = z.object({
  position: z.number().int().nonnegative().default(0),
  designation: z.string().min(1),
  description: z.string().optional().nullable(),
  quantite: z.coerce.number().nonnegative().default(1),
  unite: z.string().default('u'),
  prixUnitHT: z.coerce.number().nonnegative().default(0),
  remisePct: z.coerce.number().min(0).max(100).default(0),
  aConfirmer: z.boolean().optional().default(false),
})
export type LigneDevisInput = z.infer<typeof ZLigneDevisInput>

export const ZDevisInput = z.object({
  company: ZCompany,
  clientId: z.string().min(1, 'Client requis'),
  rapportId: z.string().optional().nullable(),
  objet: z.string().min(2),
  tauxTVA: z.coerce.number().min(0).max(20).default(20),
  acompteRate: z.coerce.number().min(0).max(100).default(30),
  validiteJours: z.coerce.number().int().min(1).default(30),
  conditions: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
  lignes: z.array(ZLigneDevisInput).min(1, 'Au moins une ligne'),
})
export type DevisInput = z.infer<typeof ZDevisInput>

export const ZFactureInput = z.object({
  company: ZCompany,
  clientId: z.string().min(1),
  devisId: z.string().optional().nullable(),
  type: z.enum(FACTURE_TYPES).default('acompte'),
  montantHT: z.coerce.number().nonnegative(),
  tauxTVA: z.coerce.number().min(0).max(20).default(20),
  echeanceLe: z.coerce.date().optional().nullable(),
  notes: z.string().optional().nullable(),
})
export type FactureInput = z.infer<typeof ZFactureInput>

export const ZPaiementInput = z.object({
  factureId: z.string().min(1),
  montant: z.coerce.number().positive(),
  methode: z.enum(PAIEMENT_METHODES),
  recuLe: z.coerce.date().default(() => new Date()),
  notes: z.string().optional().nullable(),
})
export type PaiementInput = z.infer<typeof ZPaiementInput>

// ===== Calculs =====

export function calcLigneTotal(l: { quantite: number; prixUnitHT: number; remisePct: number }) {
  const brut = l.quantite * l.prixUnitHT
  return Math.round(brut * (1 - l.remisePct / 100) * 100) / 100
}

export function calcMontants(
  lignes: Array<{ quantite: number; prixUnitHT: number; remisePct: number }>,
  tauxTVA: number,
) {
  const montantHT = Math.round(lignes.reduce((s, l) => s + calcLigneTotal(l), 0) * 100) / 100
  const montantTVA = Math.round(montantHT * (tauxTVA / 100) * 100) / 100
  const montantTTC = Math.round((montantHT + montantTVA) * 100) / 100
  return { montantHT, montantTVA, montantTTC }
}
