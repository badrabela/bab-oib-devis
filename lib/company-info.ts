// Identité légale des deux entreprises (mentions PDF + footer + IBAN)
// Source : template_devis_factures.py (référence visuelle Badr).
// Toutes les valeurs peuvent être surchargées via .env.local.
import type { Company } from './types'

export interface CompanyInfo {
  key: 'oib' | 'bab'
  raisonSociale: string       // "OIB ASSAINISSEMENT"
  forme: string               // "SASU"
  adresse1: string
  adresse2: string            // "93600 Aulnay-sous-Bois"
  telephone: string
  email: string
  site: string
  siret: string               // "984 206 938 00016"
  siren: string               // 9 chiffres
  tva: string                 // "FR93984206938"
  iban: string
  bic: string
  banque: string
  assurance: string           // "Assurance Décennale QBE n°008527523390"
  specialite: string          // bandeau sous le header

  // Palette
  couleurP: string            // primaire
  couleurS: string            // secondaire (filets, bandeaux)
  couleurBg: string           // bg pavé acompte
  couleurAlt: string          // alternance tableau / pied facture
}

const DEFAULTS: Record<Company, CompanyInfo> = {
  OIB: {
    key: 'oib',
    raisonSociale: 'OIB ASSAINISSEMENT',
    forme: 'SASU',
    adresse1: "7 Place de l'Hôtel de Ville",
    adresse2: '93600 Aulnay-sous-Bois',
    telephone: '01 89 48 01 14',
    email: 'contact@oib-assainissement.fr',
    site: 'www.oib-assainissement.fr',
    siret: '984 206 938 00016',
    siren: '984206938',
    tva: 'FR93984206938',
    iban: 'FR76 1695 8000 0107 8604 0226 476',
    bic: 'QNTOFRP1XXX',
    banque: 'Qonto (Olinda SAS), 18 rue de Navarin, 75009 Paris',
    assurance: 'Assurance Décennale QBE n°008527523390',
    specialite: "ANC · Terrassement · Réseaux EU/EP · Conformité SPANC · Maîtrise d'œuvre",
    couleurP: '#003A70',
    couleurS: '#00A86B',
    couleurBg: '#EAF4FF',
    couleurAlt: '#F4F9FF',
  },
  BAB: {
    key: 'bab',
    raisonSociale: 'BAB ASSAINISSEMENT',
    forme: 'SASU',
    adresse1: '14 Avenue du Général de Gaulle',
    adresse2: '94160 Saint-Mandé',
    telephone: '01 89 48 09 64',
    email: 'contact@babassainissement.fr',
    site: 'www.babassainissement.fr',
    siret: '933 127 995 00019',
    siren: '933127995',
    tva: 'FR81933127995',
    iban: 'FR76 1695 8000 0121 4575 9638 679',
    bic: 'QNTOFRP1XXX',
    banque: 'Qonto (Olinda SAS), 18 rue de Navarin, 75009 Paris',
    assurance: 'RC Pro + Décennale',
    // ⚠️ "interventions rapides" volontairement remplacé : règle interne
    // BAB ne fait pas d'urgence (sous-traitée).
    specialite: 'Mise en conformité · Curage · Inspection caméra · Travaux planifiés Île-de-France',
    couleurP: '#E63900',
    couleurS: '#1A1A2E',
    couleurBg: '#FFF5F2',
    couleurAlt: '#FFF9F7',
  },
}

function envOr<T extends string>(envKey: string, fallback: T): T {
  return (process.env[envKey] as T) || fallback
}

export function getCompanyInfo(c: Company): CompanyInfo {
  const d = DEFAULTS[c]
  const prefix = c // OIB / BAB
  return {
    ...d,
    raisonSociale: envOr(`${prefix}_RAISON_SOCIALE`, d.raisonSociale),
    forme:        envOr(`${prefix}_FORME`,         d.forme),
    adresse1:     envOr(`${prefix}_ADRESSE1`,      d.adresse1),
    adresse2:     envOr(`${prefix}_ADRESSE2`,      d.adresse2),
    telephone:    envOr(`${prefix}_TELEPHONE`,     d.telephone),
    email:        envOr(`${prefix}_EMAIL`,         d.email),
    site:         envOr(`${prefix}_SITE`,          d.site),
    siret:        envOr(`${prefix}_SIRET`,         d.siret),
    siren:        envOr(`${prefix}_SIREN`,         d.siren),
    tva:          envOr(`${prefix}_TVA`,           d.tva),
    iban:         envOr(`${prefix}_IBAN`,          d.iban),
    bic:          envOr(`${prefix}_BIC`,           d.bic),
    banque:       envOr(`${prefix}_BANQUE`,        d.banque),
    assurance:    envOr(`${prefix}_ASSURANCE`,     d.assurance),
    specialite:   envOr(`${prefix}_SPECIALITE`,    d.specialite),
  }
}
