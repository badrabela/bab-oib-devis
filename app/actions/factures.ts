'use server'

import { revalidatePath } from 'next/cache'
import { db } from '@/lib/db'
import {
  ZFactureInput,
  type FactureInput,
  type Company,
  type FactureStatus,
} from '@/lib/types'
import { nextFactureNumero } from '@/lib/numbering'
import type { ActionResult } from './clients'

export async function listFactures(opts: {
  company?: Company
  status?: FactureStatus
  search?: string
} = {}) {
  return db.facture.findMany({
    where: {
      ...(opts.company ? { company: opts.company } : {}),
      ...(opts.status ? { status: opts.status } : {}),
      ...(opts.search
        ? {
            OR: [
              { numero: { contains: opts.search } },
              { client: { nom: { contains: opts.search } } },
              { devis: { numero: { contains: opts.search } } },
            ],
          }
        : {}),
    },
    orderBy: { emisLe: 'desc' },
    include: { client: true, devis: true, _count: { select: { paiements: true } } },
  })
}

export async function getFacture(id: string) {
  return db.facture.findUnique({
    where: { id },
    include: { client: true, devis: { include: { lignes: true } }, paiements: true },
  })
}

export async function createFacture(input: FactureInput): Promise<ActionResult<{ id: string; numero: string }>> {
  const parsed = ZFactureInput.safeParse(input)
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message }
  const f = parsed.data

  const numero = await nextFactureNumero(f.company)
  const montantTVA = Math.round(f.montantHT * (f.tauxTVA / 100) * 100) / 100
  const montantTTC = Math.round((f.montantHT + montantTVA) * 100) / 100

  const created = await db.facture.create({
    data: {
      numero,
      company: f.company,
      clientId: f.clientId,
      devisId: f.devisId || null,
      type: f.type,
      montantHT: f.montantHT,
      tauxTVA: f.tauxTVA,
      montantTVA,
      montantTTC,
      echeanceLe: f.echeanceLe || null,
      notes: f.notes || null,
    },
  })

  revalidatePath('/factures')
  revalidatePath('/dossiers')
  revalidatePath('/')
  return { ok: true, data: { id: created.id, numero } }
}

export async function setFactureStatus(id: string, status: FactureStatus): Promise<ActionResult> {
  const data: Record<string, unknown> = { status }
  if (status === 'envoyee') data.envoyeeLe = new Date()
  if (status === 'payee') data.payeeLe = new Date()
  await db.facture.update({ where: { id }, data })
  revalidatePath('/factures')
  revalidatePath(`/factures/${id}`)
  return { ok: true, data: null }
}

// Utilitaire : générer une facture d'acompte depuis un devis signé
export async function createAcompteFromDevis(devisId: string): Promise<ActionResult<{ id: string; numero: string }>> {
  const d = await db.devis.findUnique({ where: { id: devisId } })
  if (!d) return { ok: false, error: 'Devis introuvable' }
  const montantHT = Math.round(d.montantHT * (d.acompteRate / 100) * 100) / 100
  return createFacture({
    company: d.company as Company,
    clientId: d.clientId,
    devisId: d.id,
    type: 'acompte',
    montantHT,
    tauxTVA: d.tauxTVA,
    notes: `Acompte ${d.acompteRate}% sur devis ${d.numero}`,
  })
}

// Générer la facture de solde : déduit l'acompte déjà facturé.
// Crée une facture pour le reste à payer.
export async function createSoldeFromDevis(devisId: string): Promise<ActionResult<{ id: string; numero: string }>> {
  const d = await db.devis.findUnique({ where: { id: devisId } })
  if (!d) return { ok: false, error: 'Devis introuvable' }
  const acomptes = await db.facture.findMany({
    where: { devisId, type: 'acompte' },
  })
  const dejaFactureHT = acomptes.reduce((s, a) => s + a.montantHT, 0)
  const resteHT = Math.max(0, Math.round((d.montantHT - dejaFactureHT) * 100) / 100)
  if (resteHT === 0) return { ok: false, error: 'Aucun solde à facturer (déjà couvert par les acomptes)' }
  return createFacture({
    company: d.company as Company,
    clientId: d.clientId,
    devisId: d.id,
    type: 'solde',
    montantHT: resteHT,
    tauxTVA: d.tauxTVA,
    notes: `Solde du devis ${d.numero}`,
  })
}
