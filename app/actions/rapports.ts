'use server'

import path from 'node:path'
import fs from 'node:fs/promises'
import crypto from 'node:crypto'
import { revalidatePath } from 'next/cache'
import { db } from '@/lib/db'
import { ZCompany, type Company } from '@/lib/types'
import { extractRapport } from '@/lib/ai/extract-rapport'
import { buildRapportDisplayName } from '@/lib/rapport-naming'
import type { ActionResult } from './clients'

const UPLOADS_DIR = process.env.UPLOADS_DIR || './uploads'

function detectType(filename: string): string {
  const f = filename.toLowerCase()
  if (f.includes('raccord') || f.includes('branchement') || f.includes('collectif') || f.includes('conformite_eu')) return 'ConformiteCollectif'
  if (f.includes('spanc') || f.includes('anc') || f.includes('fosse') || f.includes('microstation')) return 'SPANC'
  if (f.includes('itv') || f.includes('camera') || f.includes('caméra') || f.includes('inspection')) return 'ITV'
  if (f.includes('etude') || f.includes('étude') || f.includes('geotech') || f.includes('géotech') || f.includes('sondage')) return 'EtudeSol'
  return 'Autre'
}

export async function listRapports(opts: { company?: Company; status?: string; search?: string } = {}) {
  return db.rapport.findMany({
    where: {
      ...(opts.company ? { company: opts.company } : {}),
      ...(opts.status ? { status: opts.status } : {}),
      ...(opts.search
        ? {
            OR: [
              { filename: { contains: opts.search } },
              { clientNom: { contains: opts.search } },
              { ville: { contains: opts.search } },
            ],
          }
        : {}),
    },
    orderBy: { receivedAt: 'desc' },
    include: { client: true },
  })
}

export async function getRapport(id: string) {
  return db.rapport.findUnique({ where: { id }, include: { client: true, devis: true } })
}

export async function uploadRapport(formData: FormData): Promise<ActionResult<{ id: string }>> {
  const file = formData.get('file') as File | null
  const companyRaw = formData.get('company')
  const companyParsed = ZCompany.safeParse(companyRaw)
  if (!file) return { ok: false, error: 'Fichier manquant' }
  if (!companyParsed.success) return { ok: false, error: 'Société invalide' }
  if (file.size > 20 * 1024 * 1024) return { ok: false, error: 'Fichier > 20 Mo' }

  const company = companyParsed.data
  const ext = path.extname(file.name) || '.pdf'
  const id = crypto.randomBytes(8).toString('hex')
  const dir = path.resolve(UPLOADS_DIR, company)
  await fs.mkdir(dir, { recursive: true })
  const storagePath = path.join(dir, `${Date.now()}-${id}${ext}`)
  const buf = Buffer.from(await file.arrayBuffer())
  await fs.writeFile(storagePath, buf)

  const detectedType = detectType(file.name)
  const r = await db.rapport.create({
    data: {
      company,
      filename: file.name,
      // Pas encore de client identifié → on garde le nom original par défaut
      displayName: file.name,
      storagePath,
      mimeType: file.type || 'application/pdf',
      sizeBytes: file.size,
      type: detectedType,
      status: 'non_traite',
    },
  })

  // Extraction asynchrone (best-effort, on n'attend pas)
  extractRapport(r.id).catch((e) => console.error('[extract]', e))

  revalidatePath('/rapports')
  revalidatePath('/')
  return { ok: true, data: { id: r.id } }
}

export async function archiveRapport(id: string): Promise<ActionResult> {
  await db.rapport.update({ where: { id }, data: { status: 'archive' } })
  revalidatePath('/rapports')
  return { ok: true, data: null }
}

export async function deleteRapport(id: string): Promise<ActionResult> {
  const r = await db.rapport.findUnique({ where: { id }, include: { _count: { select: { devis: true } } } })
  if (!r) return { ok: false, error: 'Rapport introuvable' }
  if (r._count.devis > 0) return { ok: false, error: 'Rapport lié à un devis : suppression impossible' }
  try {
    await fs.unlink(r.storagePath)
  } catch {
    /* fichier déjà absent : on ignore */
  }
  await db.rapport.delete({ where: { id } })
  revalidatePath('/rapports')
  return { ok: true, data: null }
}

export async function reExtractRapport(id: string): Promise<ActionResult> {
  await extractRapport(id)
  revalidatePath('/rapports')
  revalidatePath(`/rapports/${id}`)
  return { ok: true, data: null }
}

/**
 * Recalcule le displayName d'un rapport à partir des données IA / client liés.
 * Appelée après pasteExtraction.
 */
export async function refreshRapportDisplayName(id: string): Promise<void> {
  const r = await db.rapport.findUnique({ where: { id } })
  if (!r) return
  const display = buildRapportDisplayName({
    clientNom: r.clientNom,
    type: r.type,
    receivedAt: r.receivedAt,
    fallback: r.filename,
  })
  if (display !== r.displayName) {
    await db.rapport.update({ where: { id }, data: { displayName: display } })
  }
}
