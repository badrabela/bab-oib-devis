'use server'

import { revalidatePath } from 'next/cache'
import { db } from '@/lib/db'
import { ZClientInput, type ClientInput, type Company } from '@/lib/types'

export type ActionResult<T = unknown> = { ok: true; data: T } | { ok: false; error: string }

export async function listClients(company?: Company, search?: string) {
  return db.client.findMany({
    where: {
      ...(company ? { company } : {}),
      ...(search
        ? {
            OR: [
              { nom: { contains: search } },
              { email: { contains: search } },
              { ville: { contains: search } },
            ],
          }
        : {}),
    },
    orderBy: { createdAt: 'desc' },
    include: { _count: { select: { devis: true, factures: true } } },
  })
}

export async function getClient(id: string) {
  return db.client.findUnique({
    where: { id },
    include: {
      devis: { orderBy: { createdAt: 'desc' } },
      factures: { orderBy: { createdAt: 'desc' } },
      rapports: { orderBy: { receivedAt: 'desc' } },
    },
  })
}

export async function createClient(input: ClientInput): Promise<ActionResult<{ id: string }>> {
  const parsed = ZClientInput.safeParse(input)
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message }
  const c = await db.client.create({
    data: {
      ...parsed.data,
      email: parsed.data.email || null,
    },
  })
  revalidatePath('/clients')
  return { ok: true, data: { id: c.id } }
}

export async function updateClient(id: string, input: Partial<ClientInput>): Promise<ActionResult> {
  const parsed = ZClientInput.partial().safeParse(input)
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message }
  await db.client.update({
    where: { id },
    data: { ...parsed.data, email: parsed.data.email || null },
  })
  revalidatePath('/clients')
  revalidatePath(`/clients/${id}`)
  return { ok: true, data: null }
}

export async function deleteClient(id: string): Promise<ActionResult> {
  // Sécurité : on refuse si le client a des devis ou factures
  const c = await db.client.findUnique({
    where: { id },
    include: { _count: { select: { devis: true, factures: true } } },
  })
  if (!c) return { ok: false, error: 'Client introuvable' }
  if (c._count.devis + c._count.factures > 0) {
    return { ok: false, error: 'Client avec devis/factures : suppression impossible' }
  }
  await db.client.delete({ where: { id } })
  revalidatePath('/clients')
  return { ok: true, data: null }
}
