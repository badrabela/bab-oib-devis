'use server'

import { revalidatePath } from 'next/cache'
import { db } from '@/lib/db'
import {
  ZDevisInput,
  type DevisInput,
  type Company,
  type DevisStatus,
  calcLigneTotal,
  calcMontants,
} from '@/lib/types'
import { nextDevisNumero } from '@/lib/numbering'
import type { ActionResult } from './clients'

export async function listDevis(opts: {
  company?: Company
  status?: DevisStatus
  search?: string
} = {}) {
  return db.devis.findMany({
    where: {
      ...(opts.company ? { company: opts.company } : {}),
      ...(opts.status ? { status: opts.status } : {}),
      ...(opts.search
        ? {
            OR: [
              { numero: { contains: opts.search } },
              { objet: { contains: opts.search } },
              { client: { nom: { contains: opts.search } } },
            ],
          }
        : {}),
    },
    orderBy: { emisLe: 'desc' },
    include: { client: true, _count: { select: { lignes: true, factures: true } } },
  })
}

export async function getDevis(id: string) {
  return db.devis.findUnique({
    where: { id },
    include: {
      client: true,
      rapport: true,
      lignes: { orderBy: { position: 'asc' } },
      factures: { orderBy: { emisLe: 'desc' } },
    },
  })
}

export async function createDevis(input: DevisInput): Promise<ActionResult<{ id: string; numero: string }>> {
  const parsed = ZDevisInput.safeParse(input)
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message }
  const d = parsed.data

  const numero = await nextDevisNumero(d.company)
  const lignesAvecTotaux = d.lignes.map((l, i) => ({
    ...l,
    position: l.position ?? i,
    totalHT: calcLigneTotal(l),
  }))
  const { montantHT, montantTVA, montantTTC } = calcMontants(lignesAvecTotaux, d.tauxTVA)

  const expireLe = new Date()
  expireLe.setDate(expireLe.getDate() + d.validiteJours)

  const created = await db.devis.create({
    data: {
      numero,
      company: d.company,
      clientId: d.clientId,
      rapportId: d.rapportId || undefined,
      objet: d.objet,
      tauxTVA: d.tauxTVA,
      acompteRate: d.acompteRate,
      validiteJours: d.validiteJours,
      conditions: d.conditions || null,
      notes: d.notes || null,
      montantHT,
      montantTVA,
      montantTTC,
      expireLe,
      lignes: {
        create: lignesAvecTotaux.map((l) => ({
          position: l.position,
          designation: l.designation,
          description: l.description || null,
          quantite: l.quantite,
          unite: l.unite,
          prixUnitHT: l.prixUnitHT,
          remisePct: l.remisePct,
          totalHT: l.totalHT,
          aConfirmer: l.aConfirmer ?? false,
        })),
      },
    },
  })

  // Marquer le rapport comme traité
  if (d.rapportId) {
    await db.rapport.update({ where: { id: d.rapportId }, data: { status: 'traite' } })
  }

  revalidatePath('/devis')
  revalidatePath('/dossiers')
  revalidatePath('/')
  return { ok: true, data: { id: created.id, numero } }
}

export async function updateDevis(id: string, input: DevisInput): Promise<ActionResult> {
  const parsed = ZDevisInput.safeParse(input)
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message }
  const d = parsed.data

  const lignesAvecTotaux = d.lignes.map((l, i) => ({
    ...l, position: l.position ?? i, totalHT: calcLigneTotal(l),
  }))
  const { montantHT, montantTVA, montantTTC } = calcMontants(lignesAvecTotaux, d.tauxTVA)

  await db.$transaction([
    db.ligneDevis.deleteMany({ where: { devisId: id } }),
    db.devis.update({
      where: { id },
      data: {
        clientId: d.clientId,
        objet: d.objet,
        tauxTVA: d.tauxTVA,
        acompteRate: d.acompteRate,
        validiteJours: d.validiteJours,
        conditions: d.conditions || null,
        notes: d.notes || null,
        montantHT, montantTVA, montantTTC,
        lignes: {
          create: lignesAvecTotaux.map((l) => ({
            position: l.position,
            designation: l.designation,
            description: l.description || null,
            quantite: l.quantite, unite: l.unite,
            prixUnitHT: l.prixUnitHT, remisePct: l.remisePct, totalHT: l.totalHT,
            aConfirmer: l.aConfirmer ?? false,
          })),
        },
      },
    }),
  ])

  revalidatePath('/devis')
  revalidatePath(`/devis/${id}`)
  return { ok: true, data: null }
}

export async function setDevisStatus(id: string, status: DevisStatus): Promise<ActionResult> {
  const data: Record<string, unknown> = { status }
  if (status === 'envoye') data.envoyeLe = new Date()
  if (status === 'signe') data.signeLe = new Date()
  await db.devis.update({ where: { id }, data })
  revalidatePath('/devis')
  revalidatePath(`/devis/${id}`)
  return { ok: true, data: null }
}

export async function deleteDevis(id: string): Promise<ActionResult> {
  const d = await db.devis.findUnique({ where: { id }, include: { _count: { select: { factures: true } } } })
  if (!d) return { ok: false, error: 'Devis introuvable' }
  if (d._count.factures > 0) return { ok: false, error: 'Devis avec facture(s) : suppression impossible' }
  await db.devis.delete({ where: { id } })
  revalidatePath('/devis')
  return { ok: true, data: null }
}
