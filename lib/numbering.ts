// Numérotation atomique des devis / factures / paiements
// Format : OIB-2026-0319, BAB-2026-0043, FA-OIB-2026-0158, PAY-2026-0089
import { db } from './db'
import type { Company } from './types'

async function nextNumber(company: Company, type: 'devis' | 'facture' | 'paiement'): Promise<number> {
  const annee = new Date().getFullYear()
  // Upsert atomique côté SQLite : transaction
  return await db.$transaction(async (tx) => {
    const existing = await tx.compteur.findUnique({
      where: { company_type_annee: { company, type, annee } },
    })
    if (!existing) {
      const created = await tx.compteur.create({
        data: { company, type, annee, valeur: 1 },
      })
      return created.valeur
    }
    const updated = await tx.compteur.update({
      where: { id: existing.id },
      data: { valeur: { increment: 1 } },
    })
    return updated.valeur
  })
}

export async function nextDevisNumero(company: Company): Promise<string> {
  const n = await nextNumber(company, 'devis')
  const annee = new Date().getFullYear()
  return `${company}-${annee}-${String(n).padStart(4, '0')}`
}

export async function nextFactureNumero(company: Company): Promise<string> {
  const n = await nextNumber(company, 'facture')
  const annee = new Date().getFullYear()
  return `FA-${company}-${annee}-${String(n).padStart(4, '0')}`
}

export async function nextPaiementReference(company: Company): Promise<string> {
  const n = await nextNumber(company, 'paiement')
  const annee = new Date().getFullYear()
  return `PAY-${annee}-${String(n).padStart(4, '0')}`
}
