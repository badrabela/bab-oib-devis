// Identité légale des deux entreprises pour mentions PDF
import type { Company } from './types'

export interface CompanyInfo {
  raisonSociale: string
  siren: string
  tva: string
  adresse: string
  telephone: string
  email: string
  iban?: string
  couleur: string
}

export function getCompanyInfo(c: Company): CompanyInfo {
  if (c === 'OIB') {
    return {
      raisonSociale: process.env.OIB_RAISON_SOCIALE || 'OIB Assainissement',
      siren: process.env.OIB_SIREN || '000000000',
      tva: process.env.OIB_TVA || 'FR00000000000',
      adresse: process.env.OIB_ADRESSE || '93600 Aulnay-sous-Bois',
      telephone: process.env.OIB_TELEPHONE || '01 00 00 00 00',
      email: process.env.OIB_EMAIL || 'contact@oib-assainissement.fr',
      iban: process.env.OIB_IBAN || '',
      couleur: '#003A70',
    }
  }
  return {
    raisonSociale: process.env.BAB_RAISON_SOCIALE || 'BAB Assainissement',
    siren: process.env.BAB_SIREN || '933127995',
    tva: process.env.BAB_TVA || 'FR00933127995',
    adresse: process.env.BAB_ADRESSE || '94160 Saint-Mandé',
    telephone: process.env.BAB_TELEPHONE || '01 00 00 00 00',
    email: process.env.BAB_EMAIL || 'contact@bab-assainissement.fr',
    iban: process.env.BAB_IBAN || '',
    couleur: '#E63900',
  }
}
