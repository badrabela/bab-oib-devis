import fs from 'node:fs/promises'
import { NextResponse } from 'next/server'
import { db } from '@/lib/db'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const r = await db.rapport.findUnique({ where: { id } })
  if (!r) return new NextResponse('Rapport introuvable', { status: 404 })
  try {
    const buf = await fs.readFile(r.storagePath)
    return new NextResponse(buf, {
      headers: {
        'Content-Type': r.mimeType || 'application/pdf',
        'Content-Disposition': `inline; filename="${r.filename}"`,
      },
    })
  } catch {
    return new NextResponse('Fichier introuvable sur le serveur', { status: 404 })
  }
}
