import Link from 'next/link'
import { MainLayout } from '@/components/layout/main-layout'
import { ListFilters } from '@/components/devis/list-filters'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { CreditCard } from 'lucide-react'
import { listPaiements } from '@/app/actions/paiements'
import { ZCompany } from '@/lib/types'

export const dynamic = 'force-dynamic'

interface SP { company?: string; q?: string }

export default async function PaiementsPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams
  const company = ZCompany.safeParse(sp.company).success ? (sp.company as 'OIB' | 'BAB') : undefined
  const paiements = await listPaiements({ company, search: sp.q })
  const total = paiements.reduce((s, p) => s + p.montant, 0)

  return (
    <MainLayout>
      <div className="space-y-6 mt-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold">Paiements</h2>
            <p className="text-sm text-muted-foreground">{paiements.length} paiement(s) — total {total.toLocaleString('fr-FR')} €</p>
          </div>
        </div>

        <ListFilters placeholder="Rechercher (référence, facture, client)…" />

        <Card className="border-0 shadow-sm">
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Référence</TableHead>
                  <TableHead>Facture</TableHead>
                  <TableHead>Client</TableHead>
                  <TableHead>Méthode</TableHead>
                  <TableHead>Reçu le</TableHead>
                  <TableHead className="text-right">Montant</TableHead>
                  <TableHead>Statut</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {paiements.length === 0 && (
                  <TableRow><TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                    <CreditCard className="h-8 w-8 mx-auto mb-2 opacity-40" />
                    Aucun paiement.
                  </TableCell></TableRow>
                )}
                {paiements.map((p) => (
                  <TableRow key={p.id} className="hover:bg-muted/50">
                    <TableCell className="font-medium">{p.reference}</TableCell>
                    <TableCell><Link href={`/factures/${p.facture.id}`} className="text-sm hover:underline">{p.facture.numero}</Link></TableCell>
                    <TableCell>{p.facture.client.nom}</TableCell>
                    <TableCell className="text-sm capitalize">{p.methode}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">{new Date(p.recuLe).toLocaleDateString('fr-FR')}</TableCell>
                    <TableCell className="text-right font-medium">{p.montant.toLocaleString('fr-FR')} €</TableCell>
                    <TableCell><Badge variant="outline">{p.status}</Badge></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </MainLayout>
  )
}
