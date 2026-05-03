// "Dossier" = vue agrégée client + devis + factures + paiements
import Link from 'next/link'
import { MainLayout } from '@/components/layout/main-layout'
import { ListFilters } from '@/components/devis/list-filters'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { FolderOpen, Home } from 'lucide-react'
import { db } from '@/lib/db'
import { ZCompany } from '@/lib/types'
import { cn } from '@/lib/utils'

export const dynamic = 'force-dynamic'

interface SP { company?: string; q?: string }

export default async function DossiersPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams
  const company = ZCompany.safeParse(sp.company).success ? (sp.company as 'OIB' | 'BAB') : undefined

  const devis = await db.devis.findMany({
    where: {
      ...(company ? { company } : {}),
      ...(sp.q
        ? {
            OR: [
              { numero: { contains: sp.q } },
              { client: { nom: { contains: sp.q } } },
            ],
          }
        : {}),
    },
    include: {
      client: true,
      factures: { include: { paiements: true } },
    },
    orderBy: { emisLe: 'desc' },
  })

  function dossierStatus(d: typeof devis[number]): { label: string; cls: string } {
    if (d.status === 'refuse' || d.status === 'expire') return { label: 'Devis ' + d.status, cls: 'bg-red-100 text-red-700' }
    if (d.factures.length === 0) return { label: 'Devis ' + d.status, cls: 'bg-purple-100 text-purple-700' }
    const totalTTC = d.factures.reduce((s, f) => s + f.montantTTC, 0)
    const totalPaye = d.factures.reduce((s, f) => s + f.paiements.reduce((s2, p) => s2 + p.montant, 0), 0)
    if (totalPaye + 0.01 >= totalTTC) return { label: 'Soldé', cls: 'bg-blue-100 text-blue-700' }
    if (totalPaye > 0) return { label: 'Acompte payé', cls: 'bg-amber-100 text-amber-700' }
    return { label: 'Facturé', cls: 'bg-slate-100 text-slate-700' }
  }

  return (
    <MainLayout>
      <div className="space-y-6 mt-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold">Dossiers</h2>
            <p className="text-sm text-muted-foreground">Vue agrégée par devis · {devis.length} dossier(s)</p>
          </div>
        </div>

        <ListFilters placeholder="Rechercher (numéro, client)…" />

        <Card className="border-0 shadow-sm">
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>N° Devis</TableHead>
                  <TableHead>Client</TableHead>
                  <TableHead>Société</TableHead>
                  <TableHead>Statut</TableHead>
                  <TableHead className="text-right">Montant TTC</TableHead>
                  <TableHead className="text-right">Reçu</TableHead>
                  <TableHead>Dernière action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {devis.length === 0 && (
                  <TableRow><TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                    <FolderOpen className="h-8 w-8 mx-auto mb-2 opacity-40" /> Aucun dossier.
                  </TableCell></TableRow>
                )}
                {devis.map((d) => {
                  const st = dossierStatus(d)
                  const totalPaye = d.factures.reduce((s, f) => s + f.paiements.reduce((s2, p) => s2 + p.montant, 0), 0)
                  const lastAction = [d.signeLe, d.envoyeLe, d.emisLe].filter(Boolean)[0] || d.emisLe
                  return (
                    <TableRow key={d.id} className="hover:bg-muted/50">
                      <TableCell className="font-medium"><Link href={`/dossiers/${d.id}`} className="hover:underline">{d.numero}</Link></TableCell>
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
                      <TableCell><Badge variant="outline" className={st.cls}>{st.label}</Badge></TableCell>
                      <TableCell className="text-right font-medium">{d.montantTTC.toLocaleString('fr-FR')} €</TableCell>
                      <TableCell className="text-right text-sm text-green-600">{totalPaye.toLocaleString('fr-FR')} €</TableCell>
                      <TableCell className="text-sm text-muted-foreground">{new Date(lastAction).toLocaleDateString('fr-FR')}</TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </MainLayout>
  )
}
