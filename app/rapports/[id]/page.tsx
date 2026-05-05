import { notFound } from 'next/navigation'
import Link from 'next/link'
import { MainLayout } from '@/components/layout/main-layout'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { FileText } from 'lucide-react'
import { getRapport } from '@/app/actions/rapports'
import { listClients } from '@/app/actions/clients'
import { ReextractButton } from '@/components/devis/reextract-button'
import { PasteExtractionCard } from '@/components/devis/paste-extraction-card'
import { RapportWizard } from '@/components/devis/rapport-wizard'
import { WorkflowSelector } from '@/components/devis/workflow-badge'
import { CommentairesThread } from '@/components/devis/commentaires-thread'
import { buildExtractionPrompt } from '@/lib/ai/extraction-prompt'
import { isLlmConfigured } from '@/lib/ai/llm'
import { getRapportSummary } from '@/app/actions/devis-from-rapport'
import { listCommentaires } from '@/app/actions/workflow'
import type { Company } from '@/lib/types'
import type { WorkflowStatus } from '@/lib/workflow'


export const dynamic = 'force-dynamic'

export default async function RapportDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const r = await getRapport(id)
  if (!r) notFound()
  const hasLlm = isLlmConfigured()
  const prompt = buildExtractionPrompt(r.company as Company)
  const [summary, allClients, commentaires] = await Promise.all([
    getRapportSummary(id),
    listClients(r.company as Company),
    listCommentaires({ rapportId: id }),
  ])
  const clientOpts = allClients.map((c) => ({ id: c.id, nom: c.nom }))
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const workflow = ((r as any).workflowStatus || 'rapport_recu') as WorkflowStatus

  return (
    <MainLayout>
      <div className="space-y-6 mt-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-3">
              <h2 className="text-2xl font-bold">{r.displayName || r.filename}</h2>
              <Badge>{r.type}</Badge>
              <Badge variant="outline">{r.status}</Badge>
            </div>
            <p className="text-sm text-muted-foreground">
              {r.company} · reçu le {new Date(r.receivedAt).toLocaleDateString('fr-FR')}
              {r.displayName && r.displayName !== r.filename && ` · fichier original : ${r.filename}`}
            </p>
          </div>
          <div className="flex flex-col items-end gap-2">
            <WorkflowSelector rapportId={r.id} current={workflow} />
            <div className="flex gap-2">
              <Button asChild variant="outline" size="sm">
                <Link href={`/api/rapports/${r.id}/file`} target="_blank"><FileText className="h-4 w-4 mr-2" />Voir PDF</Link>
              </Button>
              <ReextractButton rapportId={r.id} />
            </div>
          </div>
        </div>

        {/* Si pas de clé IA, on garde le workflow copier-coller comme fallback */}
        {!hasLlm && (
          <PasteExtractionCard rapportId={r.id} filename={r.filename} prompt={prompt} hasOpenAI={false} />
        )}

        {/* Wizard principal : résumé visuel + questions + génération */}
        {summary && <RapportWizard summary={summary} clients={clientOpts} />}

        <CommentairesThread rapportId={r.id} initial={commentaires} defaultRole="bureau" />

        {r.devis.length > 0 && (
          <Card className="border-0 shadow-sm">
            <CardHeader><CardTitle className="text-lg">Devis générés</CardTitle></CardHeader>
            <CardContent className="space-y-2">
              {r.devis.map((d) => (
                <Link key={d.id} href={`/devis/${d.id}`} className="flex items-center justify-between p-3 rounded-lg hover:bg-muted">
                  <div>
                    <p className="text-sm font-medium">{d.numero}</p>
                    <p className="text-xs text-muted-foreground">{d.objet}</p>
                  </div>
                  <Badge variant="outline">{d.status}</Badge>
                </Link>
              ))}
            </CardContent>
          </Card>
        )}
      </div>
    </MainLayout>
  )
}
