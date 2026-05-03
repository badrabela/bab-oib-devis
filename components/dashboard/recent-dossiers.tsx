import Link from 'next/link'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Home } from 'lucide-react'
import { cn } from '@/lib/utils'

interface DevisRow {
  id: string
  numero: string
  status: string
  montantTTC: number
  emisLe: Date
  company: string
  client: { id: string; nom: string }
}

const STATUS: Record<string, string> = {
  brouillon: 'bg-slate-100 text-slate-700',
  envoye: 'bg-purple-100 text-purple-700',
  signe: 'bg-green-100 text-green-700',
  refuse: 'bg-red-100 text-red-700',
  expire: 'bg-amber-100 text-amber-700',
}

export function RecentDossiers({ devis }: { devis: DevisRow[] }) {
  return (
    <Card className="border-0 shadow-sm">
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-lg font-semibold">Devis récents</CardTitle>
        <Link href="/devis" className="text-sm text-[#003A70] hover:underline font-medium">
          Voir tous les devis
        </Link>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className="text-xs font-medium text-muted-foreground">N° Devis</TableHead>
              <TableHead className="text-xs font-medium text-muted-foreground">Client</TableHead>
              <TableHead className="text-xs font-medium text-muted-foreground">Société</TableHead>
              <TableHead className="text-xs font-medium text-muted-foreground">Statut</TableHead>
              <TableHead className="text-xs font-medium text-muted-foreground text-right">Montant TTC</TableHead>
              <TableHead className="text-xs font-medium text-muted-foreground">Émis le</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {devis.length === 0 && (
              <TableRow>
                <TableCell colSpan={6} className="text-sm text-muted-foreground text-center py-6">
                  Aucun devis. <Link href="/devis/nouveau" className="underline">Créer le premier</Link>.
                </TableCell>
              </TableRow>
            )}
            {devis.map((d) => (
              <TableRow key={d.id} className="hover:bg-muted/50">
                <TableCell className="font-medium text-sm">
                  <Link href={`/devis/${d.id}`} className="hover:underline">{d.numero}</Link>
                </TableCell>
                <TableCell className="text-sm">{d.client.nom}</TableCell>
                <TableCell>
                  <div className="flex items-center gap-2">
                    <div className={cn(
                      'flex items-center justify-center w-6 h-6 rounded',
                      d.company === 'OIB'
                        ? 'bg-gradient-to-br from-[#003A70] to-[#00A86B]'
                        : 'bg-gradient-to-br from-[#E63900] to-[#1A1A2E]',
                    )}>
                      <Home className="h-3 w-3 text-white" />
                    </div>
                    <span className={cn('text-sm font-medium', d.company === 'OIB' ? 'text-[#003A70]' : 'text-[#E63900]')}>
                      {d.company}
                    </span>
                  </div>
                </TableCell>
                <TableCell>
                  <Badge variant="outline" className={cn('text-xs', STATUS[d.status])}>{d.status}</Badge>
                </TableCell>
                <TableCell className="text-right font-medium text-sm">
                  {d.montantTTC.toLocaleString('fr-FR')} €
                </TableCell>
                <TableCell className="text-sm text-muted-foreground">
                  {new Date(d.emisLe).toLocaleDateString('fr-FR')}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  )
}
