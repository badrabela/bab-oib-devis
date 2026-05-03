'use server'

import path from 'node:path'
import fs from 'node:fs/promises'
import crypto from 'node:crypto'
import { revalidatePath } from 'next/cache'
import { db } from '@/lib/db'
import { downloadAttachment, listIncomingWithAttachments, type GmailMessageSummary } from '@/lib/gmail'
import { extractRapport } from '@/lib/ai/extract-rapport'
import { ZCompany, type Company } from '@/lib/types'
import type { ActionResult } from './clients'

const UPLOADS_DIR = process.env.UPLOADS_DIR || './uploads'

function detectType(filename: string): string {
  const f = filename.toLowerCase()
  if (f.includes('raccord') || f.includes('branchement') || f.includes('collectif')) return 'ConformiteCollectif'
  if (f.includes('spanc') || f.includes('anc') || f.includes('fosse')) return 'SPANC'
  if (f.includes('itv') || f.includes('camera') || f.includes('caméra')) return 'ITV'
  if (f.includes('etude') || f.includes('étude') || f.includes('sondage')) return 'EtudeSol'
  return 'Autre'
}

export async function listGmailIncoming(opts: { days?: number } = {}) {
  return await listIncomingWithAttachments(opts)
}

/**
 * Importe un email Gmail dans l'app :
 * - Télécharge la PJ PDF
 * - Crée le rapport
 * - Crée/lie le client (à partir de From)
 * - Lance l'extraction IA en arrière-plan
 */
export async function importGmailMessage(input: {
  messageId: string
  attachmentId: string
  filename: string
  mimeType: string
  fromName: string
  fromEmail: string
  subject: string
  receivedAt: Date | string
  company: Company
}): Promise<ActionResult<{ rapportId: string; clientId: string }>> {
  const company = ZCompany.safeParse(input.company)
  if (!company.success) return { ok: false, error: 'Société invalide' }

  // 1. Vérif déduplication
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const already = await (db as any).emailImported.findUnique({
    where: { provider_externalId: { provider: 'gmail', externalId: input.messageId } },
  })
  if (already) return { ok: false, error: 'Déjà importé' }

  // 2. Télécharger la PJ
  const buf = await downloadAttachment(input.messageId, input.attachmentId)
  const ext = path.extname(input.filename) || '.pdf'
  const id = crypto.randomBytes(8).toString('hex')
  const dir = path.resolve(UPLOADS_DIR, company.data, 'gmail')
  await fs.mkdir(dir, { recursive: true })
  const storagePath = path.join(dir, `${Date.now()}-${id}${ext}`)
  await fs.writeFile(storagePath, buf)

  // 3. Trouver/créer le client
  const cleanName = (input.fromName || input.fromEmail.split('@')[0])
    .replace(/^"|"$/g, '').trim()
  let client = await db.client.findFirst({
    where: { company: company.data, OR: [{ email: input.fromEmail }, { nom: { contains: cleanName } }] },
  })
  if (!client) {
    client = await db.client.create({
      data: {
        company: company.data,
        type: 'particulier',
        nom: cleanName,
        email: input.fromEmail,
      },
    })
  }

  // 4. Créer le rapport
  const r = await db.rapport.create({
    data: {
      company: company.data,
      filename: input.filename,
      displayName: input.filename,
      storagePath,
      mimeType: input.mimeType,
      sizeBytes: buf.length,
      type: detectType(input.filename),
      status: 'non_traite',
      receivedAt: new Date(input.receivedAt),
      clientId: client.id,
      clientNom: cleanName,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      ...(({ workflowStatus: 'rapport_recu' } as any)),
    },
  })

  // 5. Marquer l'email comme importé
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  await (db as any).emailImported.create({
    data: {
      provider: 'gmail',
      externalId: input.messageId,
      subject: input.subject,
      fromAddress: input.fromEmail,
      receivedAt: new Date(input.receivedAt),
      rapportId: r.id,
      clientId: client.id,
    },
  })

  // 6. Extraction IA en arrière-plan (best-effort)
  extractRapport(r.id).catch((e) => console.error('[gmail-import extract]', e))

  revalidatePath('/rapports')
  revalidatePath('/gmail-sync')
  revalidatePath('/')
  return { ok: true, data: { rapportId: r.id, clientId: client.id } }
}

export async function importBatch(messages: Array<Parameters<typeof importGmailMessage>[0]>): Promise<{ ok: number; ko: number; errors: string[] }> {
  let ok = 0, ko = 0
  const errors: string[] = []
  for (const m of messages) {
    const r = await importGmailMessage(m)
    if (r.ok) ok++
    else { ko++; errors.push(`${m.subject}: ${r.error}`) }
  }
  return { ok, ko, errors }
}

export type { GmailMessageSummary }
