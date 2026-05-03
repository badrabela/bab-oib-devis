import Link from 'next/link'
import { MainLayout } from '@/components/layout/main-layout'
import { ListFilters } from '@/components/devis/list-filters'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { FileText, Sparkles } from 'lucide-react'
import { listRapports } from '@/app/actions/rapports'
import { ZCompany } from '@/lib/types'

export const dynamic = 'force-dynamic'

interface SP { company?: string; q?: string; status?: string }

const STATUS: Record<string, string> = {
  non_traite: 'bg-amber-100 text-amber-700',
  traite: 'bg-green-100 text-green-700',
  archive: 'bg-slate-100 text-slate-700',
}

export default async function RapportsPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams
  const company = ZCompany.safeParse(sp.company).success ? (sp.company as 'OIB' | 'BAB') : undefined
  const rapports = await listRapports({ company, search: sp.q, status: sp.status })

  return (
    <MainLayout>
      <div className="space-y-6 mt-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold">Rapports</h2>
            <p className="text-sm text-muted-foreground">{rapports.length} rapport(s) · filtre {company || 'tous'}</p>
          </div>
        </div>

        <ListFilters placeholder="Rechercher (fichier, client, ville)…" />

        <Card className="border-0 shadow-sm">
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Fichier</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Client</TableHead>
                  <TableHead>Localisation</TableHead>
                  <TableHead>Reçu le</TableHead>
                  <TableHead>Extraction</TableHead>
                  <TableHead>Statut</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rapports.length === 0 && (
                  <TableRow><TableCell colSpan={8} className="text-center py-8 text-muted-foreground">
                    <FileText className="h-8 w-8 mx-auto mb-2 opacity-40" />
                    Aucun rapport. Importez-en un depuis le tableau de bord.
                  </TableCell></TableRow>
                )}
                {rapports.map((r) => (
                  <TableRow key={r.id} className="hover:bg-muted/50">
                    <TableCell className="font-medium">
                      <Link href={`/rapports/${r.id}`} className="hover:underline">{r.filename}</Link>
                    </TableCell>
                    <TableCell><Badge variant="outline">{r.type}</Badge></TableCell>
                    <TableCell>{r.client?.nom || r.clientNom || '—'}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">{r.ville || ''} {r.codePostal ? `(${r.codePostal})` : ''}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">{new Date(r.receivedAt).toLocaleDateString('fr-FR')}</TableCell>
                    <TableCell>
                      {r.extractionDone ? <Badge className="bg-green-100 text-green-700"><Sparkles className="h-3 w-3 mr-1" />OK</Badge>
                        : r.extractionError ? <Badge variant="destructive">Erreur</Badge>
                        : <Badge variant="outline">en cours…</Badge>}
                    </TableCell>
                    <TableCell><Badge variant="outline" className={STATUS[r.status]}>{r.status}</Badge></TableCell>
                    <TableCell className="text-right">
                      {r.status !== 'archive' && (
                        <Button asChild size="sm" className="bg-[#003A70] hover:bg-[#003A70]/90">
                          <Link href={`/devis/nouveau?rapportId=${r.id}`}>Générer devis</Link>
                        </Button>
                      )}
                    </TableCell>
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
