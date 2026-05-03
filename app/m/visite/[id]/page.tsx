import Link from 'next/link'
import { notFound } from 'next/navigation'
import { db } from '@/lib/db'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { ChevronLeft, MapPin, FileText } from 'lucide-react'
import { listCommentaires } from '@/app/actions/workflow'
import { CommentairesThread } from '@/components/devis/commentaires-thread'
import { WorkflowSelector } from '@/components/devis/workflow-badge'
import type { WorkflowStatus } from '@/lib/workflow'

export const dynamic = 'force-dynamic'

export default async function MobileVisitePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const r = await db.rapport.findUnique({ where: { id }, include: { client: true, devis: true } })
  if (!r) notFound()
  const commentaires = await listCommentaires({ rapportId: id })
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const workflow = ((r as any).workflowStatus || 'rapport_recu') as WorkflowStatus

  return (
    <div className="space-y-4">
      {/* Header */}
      <Link href="/m" className="flex items-center gap-2 text-sm text-muted-foreground -ml-1">
        <ChevronLeft className="h-4 w-4" /> Retour
      </Link>

      <div>
        <p className="text-xs uppercase font-medium text-muted-foreground">{r.type}</p>
        <h1 className="text-xl font-bold leading-tight">{r.client?.nom || r.clientNom || 'Sans client'}</h1>
        <p className="text-sm text-muted-foreground mt-1">
          <MapPin className="h-3 w-3 inline" /> {r.adresse || '—'}, {r.codePostal || ''} {r.ville || ''}
        </p>
      </div>

      {/* Action principale : changer le statut */}
      <WorkflowSelector rapportId={r.id} current={workflow} />

      {/* PDF du rapport */}
      <Button asChild variant="outline" className="w-full h-12">
        <Link href={`/api/rapports/${r.id}/file`} target="_blank">
          <FileText className="h-4 w-4 mr-2" /> Voir le rapport PDF
        </Link>
      </Button>

      {/* Résumé extraction si disponible */}
      {r.resume && (
        <Card className="border-0 shadow-sm bg-blue-50">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Résumé du rapport (IA)</CardTitle>
          </CardHeader>
          <CardContent className="text-sm">
            <p>{r.resume}</p>
          </CardContent>
        </Card>
      )}

      {/* Devis liés (si existants) */}
      {r.devis.length > 0 && (
        <Card className="border-0 shadow-sm">
          <CardHeader className="pb-2"><CardTitle className="text-sm">Devis liés</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {r.devis.map((d) => (
              <Link key={d.id} href={`/dossiers/${d.id}`} className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
                <div>
                  <p className="text-sm font-medium">{d.numero}</p>
                  <p className="text-xs text-muted-foreground">{d.montantTTC.toLocaleString('fr-FR')} € TTC</p>
                </div>
                <Badge variant="outline">{d.status}</Badge>
              </Link>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Commentaires bureau/terrain */}
      <CommentairesThread rapportId={r.id} initial={commentaires} defaultRole="terrain" />
    </div>
  )
}
