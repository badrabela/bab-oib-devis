import { notFound } from 'next/navigation'
import Link from 'next/link'
import { MainLayout } from '@/components/layout/main-layout'
import { ClientForm } from '@/components/forms/client-form'
import { getClient } from '@/app/actions/clients'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import type { Company, ClientType } from '@/lib/types'


export const dynamic = 'force-dynamic'

export default async function ClientDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const client = await getClient(id)
  if (!client) notFound()

  return (
    <MainLayout>
      <div className="space-y-6 mt-6">
        <div>
          <h2 className="text-2xl font-bold text-foreground">{client.nom}</h2>
          <p className="text-sm text-muted-foreground">
            {client.company} · {client.devis.length} devis · {client.factures.length} factures
          </p>
        </div>

        <ClientForm
          clientId={client.id}
          defaultValues={{
            company: client.company as Company,
            type: client.type as ClientType,
            nom: client.nom,
            email: client.email || '',
            telephone: client.telephone || '',
            adresse: client.adresse || '',
            codePostal: client.codePostal || '',
            ville: client.ville || '',
            siren: client.siren || '',
            notes: client.notes || '',
          }}
        />

        <Card className="border-0 shadow-sm">
          <CardHeader><CardTitle className="text-lg">Devis</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {client.devis.length === 0 && <p className="text-sm text-muted-foreground">Aucun devis pour le moment.</p>}
            {client.devis.map((d) => (
              <Link key={d.id} href={`/devis/${d.id}`} className="flex items-center justify-between p-3 rounded-lg hover:bg-muted">
                <div>
                  <p className="text-sm font-medium">{d.numero}</p>
                  <p className="text-xs text-muted-foreground">{d.objet}</p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-sm font-medium">{d.montantTTC.toLocaleString('fr-FR')} €</span>
                  <Badge variant="outline">{d.status}</Badge>
                </div>
              </Link>
            ))}
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm">
          <CardHeader><CardTitle className="text-lg">Factures</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {client.factures.length === 0 && <p className="text-sm text-muted-foreground">Aucune facture.</p>}
            {client.factures.map((f) => (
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
      </div>
    </MainLayout>
  )
}
