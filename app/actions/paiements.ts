'use server'

import { revalidatePath } from 'next/cache'
import { db } from '@/lib/db'
import { ZPaiementInput, type PaiementInput, type Company } from '@/lib/types'
import { nextPaiementReference } from '@/lib/numbering'
import type { ActionResult } from './clients'

export async function listPaiements(opts: { company?: Company; search?: string } = {}) {
  return db.paiement.findMany({
    where: {
      ...(opts.company ? { company: opts.company } : {}),
      ...(opts.search
        ? {
            OR: [
              { reference: { contains: opts.search } },
              { facture: { numero: { contains: opts.search } } },
              { facture: { client: { nom: { contains: opts.search } } } },
            ],
          }
        : {}),
    },
    orderBy: { recuLe: 'desc' },
    include: { facture: { include: { client: true } } },
  })
}

export async function recordPaiement(input: PaiementInput): Promise<ActionResult<{ id: string }>> {
  const parsed = ZPaiementInput.safeParse(input)
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message }
  const p = parsed.data

  const facture = await db.facture.findUnique({ where: { id: p.factureId }, include: { paiements: true } })
  if (!facture) return { ok: false, error: 'Facture introuvable' }

  const reference = await nextPaiementReference(facture.company as Company)
  const created = await db.paiement.create({
    data: {
      reference,
      company: facture.company,
      factureId: p.factureId,
      montant: p.montant,
      methode: p.methode,
      recuLe: p.recuLe,
      notes: p.notes || null,
      status: 'valide',
    },
  })

  // Calcul total payé
  const totalPaye = facture.paiements.reduce((s, x) => s + x.montant, 0) + p.montant
  if (totalPaye + 0.01 >= facture.montantTTC) {
    await db.facture.update({ where: { id: facture.id }, data: { status: 'payee', payeeLe: new Date() } })
  }

  revalidatePath('/paiements')
  revalidatePath('/factures')
  revalidatePath('/')
  return { ok: true, data: { id: created.id } }
}
