'use server'

import { revalidatePath } from 'next/cache'
import { db } from '@/lib/db'
import type { WorkflowStatus } from '@/lib/workflow'
import type { ActionResult } from './clients'

export async function setRapportWorkflow(rapportId: string, status: WorkflowStatus): Promise<ActionResult> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  await db.rapport.update({ where: { id: rapportId }, data: { workflowStatus: status } as any })
  revalidatePath('/rapports')
  revalidatePath(`/rapports/${rapportId}`)
  revalidatePath('/')
  return { ok: true, data: null }
}

export async function addCommentaire(input: {
  rapportId?: string
  devisId?: string
  auteur: string
  role?: 'bureau' | 'terrain'
  type?: 'note' | 'question' | 'reponse' | 'validation' | 'refus'
  texte: string
}): Promise<ActionResult> {
  if (!input.rapportId && !input.devisId) return { ok: false, error: 'Cible manquante' }
  if (!input.texte.trim()) return { ok: false, error: 'Commentaire vide' }
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  await (db as any).commentaire.create({
    data: {
      rapportId: input.rapportId || null,
      devisId: input.devisId || null,
      auteur: input.auteur,
      role: input.role || 'bureau',
      type: input.type || 'note',
      texte: input.texte,
    },
  })
  if (input.rapportId) {
    revalidatePath(`/rapports/${input.rapportId}`)
    // Si question terrain → bascule auto en infos_manquantes
    if (input.type === 'question' && input.role === 'bureau') {
      await db.rapport.update({
        where: { id: input.rapportId },
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        data: { workflowStatus: 'infos_manquantes' } as any,
      })
    }
  }
  if (input.devisId) revalidatePath(`/devis/${input.devisId}`)
  return { ok: true, data: null }
}

export async function listCommentaires(opts: { rapportId?: string; devisId?: string }) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return await (db as any).commentaire.findMany({
    where: {
      ...(opts.rapportId ? { rapportId: opts.rapportId } : {}),
      ...(opts.devisId ? { devisId: opts.devisId } : {}),
    },
    orderBy: { createdAt: 'asc' },
  })
}
