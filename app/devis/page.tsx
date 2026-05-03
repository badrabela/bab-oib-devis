import Link from 'next/link'
import { MainLayout } from '@/components/layout/main-layout'
import { ListFilters } from '@/components/devis/list-filters'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Plus, FileCheck, Home } from 'lucide-react'
import { listDevis } from '@/app/actions/devis'
import { ZCompany, type DevisStatus } from '@/lib/types'
import { cn } from '@/lib/utils'

export const dynamic = 'force-dynamic'

const STATUS: Record<string, string> = {
  brouillon: 'bg-slate-100 text-slate-700',
  envoye: 'bg-purple-100 text-purple-700',
  signe: 'bg-green-100 text-green-700',
  refuse: 'bg-red-100 text-red-700',
  expire: 'bg-amber-100 text-amber-700',
}

interface SP { company?: string; q?: string; status?: string }

export default async function DevisPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams
  const company = ZCompany.safeParse(sp.company).success ? (sp.company as 'OIB' | 'BAB') : undefined
  const devis = await listDevis({ company, search: sp.q, status: sp.status as DevisStatus | undefined })

  return (
    <MainLayout>
      <div className="space-y-6 mt-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold">Devis</h2>
            <p className="text-sm text-muted-foreground">{devis.length} devis · filtre {company || 'tous'}</p>
          </div>
          <Button asChild className="bg-[#003A70] hover:bg-[#003A70]/90">
            <Link href="/devis/nouveau"><Plus className="h-4 w-4 mr-2" />Nouveau devis</Link>
          </Button>
        </div>

        <ListFilters placeholder="Rechercher (numéro, client, objet)…" />

        <Card className="border-0 shadow-sm">
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>N°</TableHead>
                  <TableHead>Client</TableHead>
                  <TableHead>Société</TableHead>
                  <TableHead>Objet</TableHead>
                  <TableHead className="text-right">Montant TTC</TableHead>
                  <TableHead>Statut</TableHead>
                  <TableHead>Émis le</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {devis.length === 0 && (
                  <TableRow><TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                    <FileCheck className="h-8 w-8 mx-auto mb-2 opacity-40" />
                    Aucun devis. <Link href="/devis/nouveau" className="underline">Créer le premier</Link>
                  </TableCell></TableRow>
                )}
                {devis.map((d) => (
                  <TableRow key={d.id} className="hover:bg-muted/50">
                    <TableCell className="font-medium"><Link href={`/devis/${d.id}`} className="hover:underline">{d.numero}</Link></TableCell>
                    <TableCell>{d.client.nom}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <div className={cn(
                          'flex items-center justify-center w-6 h-6 rounded',
                          d.company === 'OIB' ? 'bg-gradient-to-br from-[#003A70] to-[#00A86B]' : 'bg-gradient-to-br from-[#E63900] to-[#1A1A2E]',
                        )}><Home className="h-3 w-3 text-white" /></div>
                        <span className={cn('text-sm font-medium', d.company === 'OIB' ? 'text-[#003A70]' : 'text-[#E63900]')}>{d.company}</span>
                      </div>
                    </TableCell>
                    <TableCell className="text-sm">{d.objet}</TableCell>
                    <TableCell className="text-right font-medium">{d.montantTTC.toLocaleString('fr-FR')} €</TableCell>
                    <TableCell><Badge variant="outline" className={STATUS[d.status]}>{d.status}</Badge></TableCell>
                    <TableCell className="text-sm text-muted-foreground">{new Date(d.emisLe).toLocaleDateString('fr-FR')}</TableCell>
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
