import { NextResponse } from 'next/server'
import { renderToStream } from '@react-pdf/renderer'
import React from 'react'
import { db } from '@/lib/db'
import { getCompanyInfo } from '@/lib/company-info'
import { FacturePdf } from '@/lib/pdf/facture-template'
import type { Company } from '@/lib/types'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const f = await db.facture.findUnique({ where: { id }, include: { client: true, devis: true } })
  if (!f) return new NextResponse('Facture introuvable', { status: 404 })

  const company = getCompanyInfo(f.company as Company)
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const element = React.createElement(FacturePdf as any, {
    data: {
      numero: f.numero,
      type: f.type,
      emisLe: f.emisLe,
      echeanceLe: f.echeanceLe,
      client: f.client,
      devisNumero: f.devis?.numero || null,
      montantHT: f.montantHT,
      tauxTVA: f.tauxTVA,
      montantTVA: f.montantTVA,
      montantTTC: f.montantTTC,
      notes: f.notes,
      company,
    },
  })
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const stream = await renderToStream(element as any)

  return new NextResponse(stream as unknown as ReadableStream, {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `inline; filename="${f.numero}.pdf"`,
    },
  })
}
