import Link from 'next/link'
import { MainLayout } from '@/components/layout/main-layout'
import { ListFilters } from '@/components/devis/list-filters'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Plus, Receipt, Home } from 'lucide-react'
import { listFactures } from '@/app/actions/factures'
import { ZCompany, type FactureStatus } from '@/lib/types'
import { cn } from '@/lib/utils'

export const dynamic = 'force-dynamic'

const STATUS: Record<string, string> = {
  brouillon: 'bg-slate-100 text-slate-700',
  envoyee: 'bg-purple-100 text-purple-700',
  payee: 'bg-green-100 text-green-700',
  en_retard: 'bg-red-100 text-red-700',
  annulee: 'bg-amber-100 text-amber-700',
}

interface SP { company?: string; q?: string; status?: string }

export default async function FacturesPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams
  const company = ZCompany.safeParse(sp.company).success ? (sp.company as 'OIB' | 'BAB') : undefined
  const factures = await listFactures({ company, search: sp.q, status: sp.status as FactureStatus | undefined })

  return (
    <MainLayout>
      <div className="space-y-6 mt-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold">Factures</h2>
            <p className="text-sm text-muted-foreground">{factures.length} facture(s) · filtre {company || 'tous'}</p>
          </div>
          <Button asChild className="bg-[#003A70] hover:bg-[#003A70]/90">
            <Link href="/factures/nouveau"><Plus className="h-4 w-4 mr-2" />Nouvelle facture</Link>
          </Button>
        </div>

        <ListFilters placeholder="Rechercher (numéro, client, devis)…" />

        <Card className="border-0 shadow-sm">
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>N°</TableHead>
                  <TableHead>Devis lié</TableHead>
                  <TableHead>Client</TableHead>
                  <TableHead>Société</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead className="text-right">Montant TTC</TableHead>
                  <TableHead>Statut</TableHead>
                  <TableHead>Émise le</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {factures.length === 0 && (
                  <TableRow><TableCell colSpan={8} className="text-center py-8 text-muted-foreground">
                    <Receipt className="h-8 w-8 mx-auto mb-2 opacity-40" />
                    Aucune facture.
                  </TableCell></TableRow>
                )}
                {factures.map((f) => (
                  <TableRow key={f.id} className="hover:bg-muted/50">
                    <TableCell className="font-medium"><Link href={`/factures/${f.id}`} className="hover:underline">{f.numero}</Link></TableCell>
                    <TableCell className="text-sm text-muted-foreground">{f.devis?.numero || '—'}</TableCell>
                    <TableCell>{f.client.nom}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <div className={cn(
                          'flex items-center justify-center w-6 h-6 rounded',
                          f.company === 'OIB' ? 'bg-gradient-to-br from-[#003A70] to-[#00A86B]' : 'bg-gradient-to-br from-[#E63900] to-[#1A1A2E]',
                        )}><Home className="h-3 w-3 text-white" /></div>
                        <span className={cn('text-sm font-medium', f.company === 'OIB' ? 'text-[#003A70]' : 'text-[#E63900]')}>{f.company}</span>
                      </div>
                    </TableCell>
                    <TableCell><Badge variant="outline">{f.type}</Badge></TableCell>
                    <TableCell className="text-right font-medium">{f.montantTTC.toLocaleString('fr-FR')} €</TableCell>
                    <TableCell><Badge variant="outline" className={STATUS[f.status]}>{f.status}</Badge></TableCell>
                    <TableCell className="text-sm text-muted-foreground">{new Date(f.emisLe).toLocaleDateString('fr-FR')}</TableCell>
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
