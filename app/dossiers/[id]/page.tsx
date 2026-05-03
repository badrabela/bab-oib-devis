// Vue Dossier consolidée : un dossier = un devis + son rapport source + ses factures + paiements + commentaires
import { notFound } from 'next/navigation'
import Link from 'next/link'
import { MainLayout } from '@/components/layout/main-layout'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { FileText, FileCheck, Receipt, CreditCard, MessageCircle, ChevronRight } from 'lucide-react'
import { db } from '@/lib/db'
import { listCommentaires } from '@/app/actions/workflow'
import { CommentairesThread } from '@/components/devis/commentaires-thread'
import { WorkflowBadge } from '@/components/devis/workflow-badge'
import type { WorkflowStatus } from '@/lib/workflow'

export const dynamic = 'force-dynamic'

interface TimelineEvent {
  date: Date
  icon: 'rapport' | 'devis' | 'facture' | 'paiement' | 'commentaire' | 'workflow'
  label: string
  sublabel?: string
  href?: string
  badge?: { label: string; cls: string }
}

const ICONS = {
  rapport: { I: FileText, bg: 'bg-blue-100', color: 'text-blue-700' },
  devis: { I: FileCheck, bg: 'bg-amber-100', color: 'text-amber-700' },
  facture: { I: Receipt, bg: 'bg-purple-100', color: 'text-purple-700' },
  paiement: { I: CreditCard, bg: 'bg-green-100', color: 'text-green-700' },
  commentaire: { I: MessageCircle, bg: 'bg-slate-100', color: 'text-slate-700' },
  workflow: { I: ChevronRight, bg: 'bg-indigo-100', color: 'text-indigo-700' },
}

export default async function DossierPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params

  // Le devis est l'ancrage du dossier
  const devis = await db.devis.findUnique({
    where: { id },
    include: {
      client: true,
      rapport: true,
      lignes: { orderBy: { position: 'asc' } },
      factures: { include: { paiements: true }, orderBy: { emisLe: 'asc' } },
    },
  })
  if (!devis) notFound()

  const [commentairesDevis, commentairesRapport] = await Promise.all([
    listCommentaires({ devisId: devis.id }),
    devis.rapport ? listCommentaires({ rapportId: devis.rapport.id }) : Promise.resolve([]),
  ])
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const allComm = [...commentairesDevis, ...commentairesRapport].sort((a: any, b: any) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())

  // Construction de la timeline
  const events: TimelineEvent[] = []
  if (devis.rapport) {
    events.push({
      date: devis.rapport.receivedAt,
      icon: 'rapport',
      label: 'Rapport reçu',
      sublabel: devis.rapport.displayName || devis.rapport.filename,
      href: `/rapports/${devis.rapport.id}`,
      badge: { label: devis.rapport.type, cls: 'bg-blue-100 text-blue-700' },
    })
  }
  events.push({
    date: devis.emisLe,
    icon: 'devis',
    label: `Devis ${devis.numero} créé`,
    sublabel: `${devis.objet} · ${devis.montantTTC.toLocaleString('fr-FR')} € TTC`,
    href: `/devis/${devis.id}`,
    badge: { label: devis.status, cls: 'bg-amber-100 text-amber-700' },
  })
  if (devis.envoyeLe) {
    events.push({
      date: devis.envoyeLe, icon: 'workflow', label: 'Devis envoyé au client',
      href: `/devis/${devis.id}`,
    })
  }
  if (devis.signeLe) {
    events.push({
      date: devis.signeLe, icon: 'workflow', label: 'Devis SIGNÉ',
      badge: { label: 'Bon pour accord', cls: 'bg-green-100 text-green-700' },
    })
  }
  for (const f of devis.factures) {
    events.push({
      date: f.emisLe, icon: 'facture', label: `Facture ${f.numero} émise`,
      sublabel: `${f.type} · ${f.montantTTC.toLocaleString('fr-FR')} € TTC`,
      href: `/factures/${f.id}`,
      badge: { label: f.status, cls: 'bg-purple-100 text-purple-700' },
    })
    for (const p of f.paiements) {
      events.push({
        date: p.recuLe, icon: 'paiement', label: `Paiement ${p.reference}`,
        sublabel: `${p.montant.toLocaleString('fr-FR')} € · ${p.methode}`,
      })
    }
  }
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  for (const c of allComm as any[]) {
    events.push({
      date: new Date(c.createdAt), icon: 'commentaire',
      label: `${c.auteur} (${c.role}) : ${c.type}`,
      sublabel: c.texte.length > 80 ? c.texte.substring(0, 80) + '…' : c.texte,
    })
  }

  events.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())

  // Métriques dossier
  const totalFacture = devis.factures.reduce((s, f) => s + f.montantTTC, 0)
  const totalPaye = devis.factures.reduce((s, f) => s + f.paiements.reduce((s2, p) => s2 + p.montant, 0), 0)
  const reste = Math.max(0, devis.montantTTC - totalPaye)
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const workflow = (devis.rapport ? ((devis.rapport as any).workflowStatus || 'rapport_recu') : 'a_chiffrer') as WorkflowStatus

  return (
    <MainLayout>
      <div className="space-y-6 mt-6">
        {/* Header dossier */}
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold">Dossier {devis.numero}</h2>
            <p className="text-sm text-muted-foreground">
              <Link href={`/clients/${devis.client.id}`} className="underline">{devis.client.nom}</Link>
              {' · '}{devis.objet}
            </p>
            <div className="mt-2 flex items-center gap-2">
              <WorkflowBadge status={workflow} />
              <Badge variant="outline">{devis.company}</Badge>
            </div>
          </div>
          <div className="flex gap-2">
            <Button asChild variant="outline"><Link href={`/devis/${devis.id}`}>Voir le devis</Link></Button>
            {devis.rapport && <Button asChild variant="outline"><Link href={`/rapports/${devis.rapport.id}`}>Voir le rapport</Link></Button>}
          </div>
        </div>

        {/* KPIs dossier */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <Card className="border-0 shadow-sm">
            <CardContent className="p-4">
              <p className="text-xs text-muted-foreground">Devis TTC</p>
              <p className="text-2xl font-bold">{devis.montantTTC.toLocaleString('fr-FR')} €</p>
            </CardContent>
          </Card>
          <Card className="border-0 shadow-sm">
            <CardContent className="p-4">
              <p className="text-xs text-muted-foreground">Facturé</p>
              <p className="text-2xl font-bold">{totalFacture.toLocaleString('fr-FR')} €</p>
            </CardContent>
          </Card>
          <Card className="border-0 shadow-sm">
            <CardContent className="p-4">
              <p className="text-xs text-muted-foreground">Reçu</p>
              <p className="text-2xl font-bold text-green-600">{totalPaye.toLocaleString('fr-FR')} €</p>
            </CardContent>
          </Card>
          <Card className="border-0 shadow-sm">
            <CardContent className="p-4">
              <p className="text-xs text-muted-foreground">Reste dû</p>
              <p className="text-2xl font-bold">{reste.toLocaleString('fr-FR')} €</p>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Timeline (2/3) */}
          <div className="lg:col-span-2">
            <Card className="border-0 shadow-sm">
              <CardHeader><CardTitle className="text-lg">Chronologie</CardTitle></CardHeader>
              <CardContent>
                <div className="relative space-y-4">
                  {/* Ligne verticale */}
                  <div className="absolute left-4 top-2 bottom-2 w-0.5 bg-border" />
                  {events.map((e, i) => {
                    const meta = ICONS[e.icon]
                    const I = meta.I
                    return (
                      <div key={i} className="relative flex gap-3 pl-0">
                        <div className={`relative z-10 flex items-center justify-center w-8 h-8 rounded-full ${meta.bg}`}>
                          <I className={`h-4 w-4 ${meta.color}`} />
                        </div>
                        <div className="flex-1 pt-1">
                          <div className="flex items-center justify-between gap-2 flex-wrap">
                            {e.href ? (
                              <Link href={e.href} className="text-sm font-medium hover:underline">{e.label}</Link>
                            ) : (
                              <p className="text-sm font-medium">{e.label}</p>
                            )}
                            {e.badge && <Badge variant="outline" className={e.badge.cls}>{e.badge.label}</Badge>}
                          </div>
                          {e.sublabel && <p className="text-xs text-muted-foreground mt-0.5">{e.sublabel}</p>}
                          <p className="text-[10px] text-muted-foreground mt-1">
                            {new Date(e.date).toLocaleDateString('fr-FR')} · {new Date(e.date).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
                          </p>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Commentaires (1/3) */}
          <div>
            <CommentairesThread devisId={devis.id} initial={commentairesDevis} defaultRole="bureau" />
          </div>
        </div>
      </div>
    </MainLayout>
  )
}
