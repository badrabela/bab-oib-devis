import Link from 'next/link'
import { MainLayout } from '@/components/layout/main-layout'
import { ListFilters } from '@/components/devis/list-filters'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { FileText, Sparkles, Folder, List as ListIcon } from 'lucide-react'
import { listRapports } from '@/app/actions/rapports'
import { ZCompany } from '@/lib/types'

export const dynamic = 'force-dynamic'

interface SP { company?: string; q?: string; status?: string; vue?: 'liste' | 'dossier' }

const STATUS: Record<string, string> = {
  non_traite: 'bg-amber-100 text-amber-700',
  traite: 'bg-green-100 text-green-700',
  archive: 'bg-slate-100 text-slate-700',
}

interface RowItem {
  id: string; filename: string; displayName?: string | null; type: string
  clientNom?: string | null; ville?: string | null; codePostal?: string | null
  receivedAt: Date; status: string
  extractionDone: boolean; extractionError?: string | null
  client?: { id: string; nom: string } | null
}

function RapportRowFlat({ r }: { r: RowItem }) {
  return (
    <TableRow className="hover:bg-muted/50">
      <TableCell className="font-medium">
        <Link href={`/rapports/${r.id}`} className="hover:underline">{r.displayName || r.filename}</Link>
        {r.displayName && r.displayName !== r.filename && (
          <p className="text-xs text-muted-foreground truncate max-w-xs">orig. {r.filename}</p>
        )}
      </TableCell>
      <TableCell><Badge variant="outline">{r.type}</Badge></TableCell>
      <TableCell>{r.client?.nom || r.clientNom || '—'}</TableCell>
      <TableCell className="text-sm text-muted-foreground">{r.ville || ''} {r.codePostal ? `(${r.codePostal})` : ''}</TableCell>
      <TableCell className="text-sm text-muted-foreground">{new Date(r.receivedAt).toLocaleDateString('fr-FR')}</TableCell>
      <TableCell>
        {r.extractionDone ? <Badge className="bg-green-100 text-green-700"><Sparkles className="h-3 w-3 mr-1" />OK</Badge>
          : r.extractionError ? <Badge variant="destructive">Erreur</Badge>
          : <Badge variant="outline">à extraire</Badge>}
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
  )
}

export default async function RapportsPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams
  const company = ZCompany.safeParse(sp.company).success ? (sp.company as 'OIB' | 'BAB') : undefined
  const vue = sp.vue === 'dossier' ? 'dossier' : 'liste'
  const rapports = await listRapports({ company, search: sp.q, status: sp.status })

  // Group par client (id ou nom-fallback) pour la vue dossier
  type Bucket = { key: string; clientId?: string; nom: string; rapports: RowItem[] }
  const buckets = new Map<string, Bucket>()
  for (const r of rapports as RowItem[]) {
    const key = r.client?.id || r.clientNom || 'sans-client'
    const nom = r.client?.nom || r.clientNom || '— sans client identifié —'
    const b = buckets.get(key) || { key, clientId: r.client?.id, nom, rapports: [] }
    b.rapports.push(r)
    buckets.set(key, b)
  }
  const dossiers = Array.from(buckets.values()).sort((a, b) => a.nom.localeCompare(b.nom))

  const baseQs = new URLSearchParams()
  if (company) baseQs.set('company', company)
  if (sp.q) baseQs.set('q', sp.q)

  return (
    <MainLayout>
      <div className="space-y-6 mt-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold">Rapports</h2>
            <p className="text-sm text-muted-foreground">{rapports.length} rapport(s) · filtre {company || 'tous'}</p>
          </div>
          <div className="flex gap-2 rounded-lg border p-1 bg-muted/50">
            <Button asChild size="sm" variant={vue === 'liste' ? 'default' : 'ghost'} className={vue === 'liste' ? 'bg-[#003A70] hover:bg-[#003A70]/90' : ''}>
              <Link href={`?${new URLSearchParams({ ...Object.fromEntries(baseQs), vue: 'liste' }).toString()}`}>
                <ListIcon className="h-4 w-4 mr-2" />Liste
              </Link>
            </Button>
            <Button asChild size="sm" variant={vue === 'dossier' ? 'default' : 'ghost'} className={vue === 'dossier' ? 'bg-[#003A70] hover:bg-[#003A70]/90' : ''}>
              <Link href={`?${new URLSearchParams({ ...Object.fromEntries(baseQs), vue: 'dossier' }).toString()}`}>
                <Folder className="h-4 w-4 mr-2" />Par client
              </Link>
            </Button>
          </div>
        </div>

        <ListFilters placeholder="Rechercher (fichier, client, ville)…" />

        {vue === 'liste' ? (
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
                  {(rapports as RowItem[]).map((r) => <RapportRowFlat key={r.id} r={r} />)}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {dossiers.length === 0 && (
              <Card className="border-0 shadow-sm">
                <CardContent className="text-center py-8 text-muted-foreground">
                  <Folder className="h-8 w-8 mx-auto mb-2 opacity-40" />
                  Aucun rapport.
                </CardContent>
              </Card>
            )}
            {dossiers.map((d) => (
              <Card key={d.key} className="border-0 shadow-sm">
                <CardContent className="p-0">
                  <div className="flex items-center justify-between px-4 py-3 bg-muted/40 border-b">
                    <div className="flex items-center gap-3">
                      <div className="flex items-center justify-center w-9 h-9 rounded-lg bg-amber-100">
                        <Folder className="h-5 w-5 text-amber-700" />
                      </div>
                      <div>
                        {d.clientId ? (
                          <Link href={`/clients/${d.clientId}`} className="font-medium text-sm hover:underline">{d.nom}</Link>
                        ) : (
                          <p className="font-medium text-sm">{d.nom}</p>
                        )}
                        <p className="text-xs text-muted-foreground">{d.rapports.length} rapport(s)</p>
                      </div>
                    </div>
                  </div>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Fichier</TableHead>
                        <TableHead>Type</TableHead>
                        <TableHead>Localisation</TableHead>
                        <TableHead>Reçu le</TableHead>
                        <TableHead>Extraction</TableHead>
                        <TableHead>Statut</TableHead>
                        <TableHead className="text-right">Action</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {d.rapports.map((r) => (
                        <TableRow key={r.id} className="hover:bg-muted/50">
                          <TableCell className="font-medium">
                            <Link href={`/rapports/${r.id}`} className="hover:underline">{r.displayName || r.filename}</Link>
                          </TableCell>
                          <TableCell><Badge variant="outline">{r.type}</Badge></TableCell>
                          <TableCell className="text-sm text-muted-foreground">{r.ville || ''} {r.codePostal ? `(${r.codePostal})` : ''}</TableCell>
                          <TableCell className="text-sm text-muted-foreground">{new Date(r.receivedAt).toLocaleDateString('fr-FR')}</TableCell>
                          <TableCell>
                            {r.extractionDone ? <Badge className="bg-green-100 text-green-700"><Sparkles className="h-3 w-3 mr-1" />OK</Badge>
                              : r.extractionError ? <Badge variant="destructive">Erreur</Badge>
                              : <Badge variant="outline">à extraire</Badge>}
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
            ))}
          </div>
        )}
      </div>
    </MainLayout>
  )
}
