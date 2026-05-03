import Link from 'next/link'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { FileText, Calendar } from 'lucide-react'

interface RapportRow {
  id: string
  filename: string
  displayName?: string | null
  type: string
  clientNom?: string | null
  ville?: string | null
  receivedAt: Date
  client?: { id: string; nom: string } | null
}

function distance(d: Date) {
  const days = Math.floor((Date.now() - new Date(d).getTime()) / (1000 * 60 * 60 * 24))
  if (days === 0) return "Reçu aujourd'hui"
  if (days === 1) return 'Reçu hier'
  return `Reçu il y a ${days} jours`
}

export function UnprocessedReports({ rapports, totalCount }: { rapports: RapportRow[]; totalCount: number }) {
  return (
    <Card className="border-0 shadow-sm">
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-lg font-semibold">Rapports non traités</CardTitle>
        <Link href="/rapports" className="text-sm text-[#003A70] hover:underline font-medium">
          Voir tous ({totalCount})
        </Link>
      </CardHeader>
      <CardContent className="space-y-3">
        {rapports.length === 0 && (
          <p className="text-sm text-muted-foreground py-6 text-center">Aucun rapport en attente. 🎉</p>
        )}
        {rapports.map((r) => (
          <div key={r.id} className="flex items-center gap-4 p-3 rounded-lg bg-muted/50 hover:bg-muted transition-colors">
            <Link href={`/rapports/${r.id}`} className="flex items-center justify-center w-10 h-10 rounded-lg bg-red-100">
              <FileText className="h-5 w-5 text-red-600" />
            </Link>
            <Link href={`/rapports/${r.id}`} className="flex-1 min-w-0 hover:underline">
              <p className="text-sm font-medium truncate">{r.displayName || r.filename}</p>
              <p className="text-xs text-muted-foreground">{r.type}</p>
            </Link>
            <div className="hidden md:block min-w-[140px]">
              <p className="text-sm font-medium">{r.client?.nom || r.clientNom || '—'}</p>
              <p className="text-xs text-muted-foreground">{r.ville || ''}</p>
            </div>
            <div className="hidden lg:flex items-center gap-1 min-w-[140px]">
              <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
              <div>
                <p className="text-xs text-muted-foreground">{distance(r.receivedAt)}</p>
                <p className="text-xs text-muted-foreground">{new Date(r.receivedAt).toLocaleDateString('fr-FR')}</p>
              </div>
            </div>
            <Button asChild size="sm" className="bg-[#003A70] hover:bg-[#003A70]/90">
              <Link href={`/devis/nouveau?rapportId=${r.id}`}>Générer devis</Link>
            </Button>
          </div>
        ))}
      </CardContent>
    </Card>
  )
}
