import { notFound } from 'next/navigation'
import Link from 'next/link'
import { MainLayout } from '@/components/layout/main-layout'
import { DevisForm } from '@/components/forms/devis-form'
import { DevisActions } from '@/components/devis/devis-actions'
import { AiEditBar } from '@/components/devis/ai-edit-bar'
import { DevisPdfPreview } from '@/components/devis/devis-pdf-preview'
import { getDevis } from '@/app/actions/devis'
import { listClients } from '@/app/actions/clients'
import { isLlmConfigured } from '@/lib/ai/llm'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { FileDown } from 'lucide-react'
import type { Company } from '@/lib/types'


export const dynamic = 'force-dynamic'

const STATUS_COLOR: Record<string, string> = {
  brouillon: 'bg-slate-100 text-slate-700',
  envoye: 'bg-purple-100 text-purple-700',
  signe: 'bg-green-100 text-green-700',
  refuse: 'bg-red-100 text-red-700',
  expire: 'bg-amber-100 text-amber-700',
}

export default async function DevisDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const [devis, clients] = await Promise.all([getDevis(id), listClients()])
  if (!devis) notFound()
  const clientOpts = clients.map((c) => ({ id: c.id, nom: c.nom, company: c.company }))
  const hasLlm = isLlmConfigured()

  return (
    <MainLayout>
      <div className="space-y-4 mt-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-3">
              <h2 className="text-2xl font-bold">{devis.numero}</h2>
              <Badge className={STATUS_COLOR[devis.status] || ''}>{devis.status}</Badge>
            </div>
            <p className="text-sm text-muted-foreground">
              {devis.client.nom} · {devis.objet} · {devis.montantTTC.toLocaleString('fr-FR')} € TTC
            </p>
          </div>
          <div className="flex gap-2">
            <Button asChild variant="outline">
              <Link href={`/api/devis/${devis.id}/pdf`} target="_blank"><FileDown className="h-4 w-4 mr-2" />PDF</Link>
            </Button>
            <DevisActions devisId={devis.id} status={devis.status} />
          </div>
        </div>

        {devis.rapport && (
          <Card className="border-0 shadow-sm bg-blue-50">
            <CardContent className="p-3">
              <Link href={`/rapports/${devis.rapport.id}`} className="text-sm text-blue-700 underline">
                ↳ Issu du rapport {devis.rapport.displayName || devis.rapport.filename} ({devis.rapport.type})
              </Link>
            </CardContent>
          </Card>
        )}

        {hasLlm && <AiEditBar devisId={devis.id} />}

        {/* Split view : formulaire à gauche, preview PDF live à droite */}
        <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_minmax(0,520px)] gap-4">
          <div className="space-y-4 min-w-0">
            <DevisForm
              clients={clientOpts}
              devisId={devis.id}
              defaultValues={{
                company: devis.company as Company,
                clientId: devis.clientId,
                rapportId: devis.rapportId,
                objet: devis.objet,
                tauxTVA: devis.tauxTVA,
                acompteRate: devis.acompteRate,
                validiteJours: devis.validiteJours,
                conditions: devis.conditions || '',
                notes: devis.notes || '',
                lignes: devis.lignes.map((l) => ({
                  position: l.position,
                  designation: l.designation,
                  description: l.description || '',
                  quantite: l.quantite,
                  unite: l.unite,
                  prixUnitHT: l.prixUnitHT,
                  remisePct: l.remisePct,
                  // eslint-disable-next-line @typescript-eslint/no-explicit-any
                  aConfirmer: (l as any).aConfirmer ?? false,
                })),
              }}
            />

            {devis.factures.length > 0 && (
              <Card className="border-0 shadow-sm">
                <CardHeader><CardTitle className="text-lg">Factures liées</CardTitle></CardHeader>
                <CardContent className="space-y-2">
                  {devis.factures.map((f) => (
                    <Link key={f.id} href={`/factures/${f.id}`} className="flex items-center justify-between p-3 rounded-lg hover:bg-muted">
                      <div>
                        <p className="text-sm font-medium">{f.numero}</p>
                        <p className="text-xs text-muted-foreground">{f.type}</p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-sm font-medium">{f.montantTTC.toLocaleString('fr-FR')} €</span>
                        <Badge variant="outline">{f.status}</Badge>
                      </div>
                    </Link>
                  ))}
                </CardContent>
              </Card>
            )}
          </div>

          {/* Preview PDF (visible XL+ ; sur petit écran on a juste le bouton PDF en haut) */}
          <div className="hidden xl:block">
            <DevisPdfPreview devisId={devis.id} />
          </div>
        </div>
      </div>
    </MainLayout>
  )
}
