import { NextResponse } from 'next/server'
import { renderToStream } from '@react-pdf/renderer'
import React from 'react'
import { db } from '@/lib/db'
import { getCompanyInfo } from '@/lib/company-info'
import { DocumentPdf } from '@/lib/pdf/document-template'
import { loadCompanyLogo } from '@/lib/pdf/logo-loader'
import type { Company } from '@/lib/types'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const d = await db.devis.findUnique({
    where: { id },
    include: { client: true, lignes: { orderBy: { position: 'asc' } } },
  })
  if (!d) return new NextResponse('Devis introuvable', { status: 404 })

  const company = getCompanyInfo(d.company as Company)

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const element = React.createElement(DocumentPdf as any, {
    mode: 'devis',
    data: {
      numero: d.numero,
      emisLe: d.emisLe,
      expireLe: d.expireLe,
      validiteJours: d.validiteJours,
      objet: d.objet,
      client: d.client,
      lignes: d.lignes,
      tauxTVA: d.tauxTVA,
      montantHT: d.montantHT,
      montantTVA: d.montantTVA,
      montantTTC: d.montantTTC,
      acompteRate: d.acompteRate,
      conditions: d.conditions,
      notes: d.notes,
      company,
      logoSrc: loadCompanyLogo(d.company as Company),
    },
  })
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const stream = await renderToStream(element as any)

  // Nom de fichier : OIB-2026-0319_DUPONT.pdf
  const cleanNom = d.client.nom
    .replace(/^(M\.|Mme|Mlle|Mr|Madame|Monsieur)\s+/i, '')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .join('-')
    .replace(/[^A-Za-z0-9_-]/g, '')
    .toUpperCase() || 'CLIENT'
  const filename = `${d.numero}_${cleanNom}.pdf`

  return new NextResponse(stream as unknown as ReadableStream, {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `inline; filename="${filename}"`,
    },
  })
}
