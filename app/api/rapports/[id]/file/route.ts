import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { readFile, signedUrl } from '@/lib/storage'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const r = await db.rapport.findUnique({ where: { id } })
  if (!r) return new NextResponse('Rapport introuvable', { status: 404 })

  // Si Supabase, on redirige vers une URL signée (plus efficace, pas de proxy serveur)
  const url = await signedUrl(r.storagePath, 600)
  if (url) return NextResponse.redirect(url)

  // Sinon, lecture locale et stream
  try {
    const buf = await readFile(r.storagePath)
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
