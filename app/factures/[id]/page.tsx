import { notFound } from 'next/navigation'
import Link from 'next/link'
import { MainLayout } from '@/components/layout/main-layout'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { FileDown } from 'lucide-react'
import { getFacture } from '@/app/actions/factures'
import { FactureActions } from '@/components/devis/facture-actions'
import { PaiementForm } from '@/components/forms/paiement-form'


export const dynamic = 'force-dynamic'

const STATUS_COLOR: Record<string, string> = {
  brouillon: 'bg-slate-100 text-slate-700',
  envoyee: 'bg-purple-100 text-purple-700',
  payee: 'bg-green-100 text-green-700',
  en_retard: 'bg-red-100 text-red-700',
  annulee: 'bg-amber-100 text-amber-700',
}

export default async function FactureDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const f = await getFacture(id)
  if (!f) notFound()
  const totalPaye = f.paiements.reduce((s, p) => s + p.montant, 0)
  const reste = Math.max(0, f.montantTTC - totalPaye)

  return (
    <MainLayout>
      <div className="space-y-6 mt-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-3">
              <h2 className="text-2xl font-bold">{f.numero}</h2>
              <Badge className={STATUS_COLOR[f.status] || ''}>{f.status}</Badge>
              <Badge variant="outline">{f.type}</Badge>
            </div>
            <p className="text-sm text-muted-foreground">
              {f.client.nom} · {f.montantTTC.toLocaleString('fr-FR')} € TTC
              {f.devis && <> · issue de <Link href={`/devis/${f.devis.id}`} className="underline">{f.devis.numero}</Link></>}
            </p>
          </div>
          <div className="flex gap-2">
            <Button asChild variant="outline">
              <Link href={`/api/factures/${f.id}/pdf`} target="_blank"><FileDown className="h-4 w-4 mr-2" />PDF</Link>
            </Button>
            <FactureActions factureId={f.id} status={f.status} />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card className="border-0 shadow-sm">
            <CardHeader><CardTitle className="text-sm">Total facturé</CardTitle></CardHeader>
            <CardContent><p className="text-2xl font-bold">{f.montantTTC.toLocaleString('fr-FR')} €</p></CardContent>
          </Card>
          <Card className="border-0 shadow-sm">
            <CardHeader><CardTitle className="text-sm">Total reçu</CardTitle></CardHeader>
            <CardContent><p className="text-2xl font-bold text-green-600">{totalPaye.toLocaleString('fr-FR')} €</p></CardContent>
          </Card>
          <Card className="border-0 shadow-sm">
            <CardHeader><CardTitle className="text-sm">Reste dû</CardTitle></CardHeader>
            <CardContent><p className="text-2xl font-bold">{reste.toLocaleString('fr-FR')} €</p></CardContent>
          </Card>
        </div>

        <Card className="border-0 shadow-sm">
          <CardHeader><CardTitle className="text-lg">Paiements reçus</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {f.paiements.length === 0 && <p className="text-sm text-muted-foreground">Aucun paiement enregistré.</p>}
            {f.paiements.map((p) => (
              <div key={p.id} className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
                <div>
                  <p className="text-sm font-medium">{p.reference}</p>
                  <p className="text-xs text-muted-foreground">{p.methode} · {new Date(p.recuLe).toLocaleDateString('fr-FR')}</p>
                </div>
                <p className="text-sm font-medium">{p.montant.toLocaleString('fr-FR')} €</p>
              </div>
            ))}
            {reste > 0 && f.status !== 'annulee' && (
              <div className="pt-3 border-t">
                <PaiementForm factureId={f.id} resteSuggere={reste} />
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </MainLayout>
  )
}
