import { NextResponse } from 'next/server'
import { renderToStream } from '@react-pdf/renderer'
import React from 'react'
import { db } from '@/lib/db'
import { getCompanyInfo } from '@/lib/company-info'
import { DocumentPdf, type DocumentMode } from '@/lib/pdf/document-template'
import { loadCompanyLogo } from '@/lib/pdf/logo-loader'
import type { Company } from '@/lib/types'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

/**
 * Mode du document déduit du champ Facture.type ET du statut :
 * - type='acompte'        -> 'acompte'
 * - type='solde'          -> 'solde'   (avec déduction acompte si trouvé)
 * - type='totale'/'avoir' -> 'acompte' visuellement (1 ligne montant)
 * - status='payee'        -> bascule en 'acquittee' quel que soit le type
 */
function pickMode(type: string, status: string): DocumentMode {
  if (status === 'payee') return 'acquittee'
  if (type === 'solde') return 'solde'
  if (type === 'acompte') return 'acompte'
  return 'acompte'
}

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const f = await db.facture.findUnique({
    where: { id },
    include: {
      client: true,
      devis: { include: { lignes: { orderBy: { position: 'asc' } } } },
      paiements: { orderBy: { recuLe: 'asc' } },
    },
  })
  if (!f) return new NextResponse('Facture introuvable', { status: 404 })

  const company = getCompanyInfo(f.company as Company)
  const mode = pickMode(f.type, f.status)

  // Lignes : on prend celles du devis lié si présent, sinon une seule ligne récapitulative
  const lignes = f.devis?.lignes && f.devis.lignes.length > 0
    ? f.devis.lignes
    : [{
        designation: f.notes || `Facture ${f.numero}`,
        description: null,
        unite: 'forfait',
        quantite: 1,
        prixUnitHT: f.montantHT,
        remisePct: 0,
        totalHT: f.montantHT,
      }]

  // Pour mode 'solde' : retrouver l'acompte associé pour le déduire et référencer son numéro
  let factureAcompteNumero: string | null = null
  let dejaPaye = 0
  if (mode === 'solde' && f.devisId) {
    const acompte = await db.facture.findFirst({
      where: { devisId: f.devisId, type: 'acompte', id: { not: f.id } },
      orderBy: { emisLe: 'asc' },
    })
    if (acompte) {
      factureAcompteNumero = acompte.numero
      dejaPaye = acompte.montantTTC
    }
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const element = React.createElement(DocumentPdf as any, {
    mode,
    data: {
      numero: f.numero,
      emisLe: f.emisLe,
      validiteJours: undefined,
      objet: f.devis?.objet || f.notes || `Facture ${f.numero}`,
      client: f.client,
      lignes,
      tauxTVA: f.tauxTVA,
      montantHT: f.devis?.montantHT ?? f.montantHT,
      montantTVA: f.devis?.montantTVA ?? f.montantTVA,
      montantTTC: f.devis?.montantTTC ?? f.montantTTC,
      acompteRate: f.devis?.acompteRate ?? 50,
      dejaPaye,
      devisNumero: f.devis?.numero || null,
      factureAcompteNumero,
      payeeLe: f.payeeLe,
      conditions: null,
      notes: f.notes,
      company,
      logoSrc: loadCompanyLogo(f.company as Company),
    },
  })
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const stream = await renderToStream(element as any)

  const cleanNom = f.client.nom
    .replace(/^(M\.|Mme|Mlle|Mr|Madame|Monsieur)\s+/i, '')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .join('-')
    .replace(/[^A-Za-z0-9_-]/g, '')
    .toUpperCase() || 'CLIENT'
  const filename = `${f.numero}_${cleanNom}.pdf`

  return new NextResponse(stream as unknown as ReadableStream, {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `inline; filename="${filename}"`,
    },
  })
}
