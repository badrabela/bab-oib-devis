import Link from 'next/link'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { db } from '@/lib/db'
import { WorkflowBadge } from '@/components/devis/workflow-badge'
import { ChevronRight, FileText, AlertCircle } from 'lucide-react'
import type { WorkflowStatus } from '@/lib/workflow'

export const dynamic = 'force-dynamic'

export default async function MobileHomePage() {
  // Tous les rapports actifs (terrain et bureau) — on les groupe par catégorie d'action
  const rapports = await db.rapport.findMany({
    where: { status: { not: 'archive' } },
    orderBy: { receivedAt: 'desc' },
    take: 50,
    include: { client: true },
  })

  type R = typeof rapports[number] & { workflowStatus?: string }
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const rs = rapports as any as R[]

  // Catégories
  const aRepondre = rs.filter((r) => r.workflowStatus === 'infos_manquantes')
  const aValider  = rs.filter((r) => r.workflowStatus === 'a_valider_terrain')
  const enCours   = rs.filter((r) => ['rapport_recu', 'a_chiffrer', 'pret_a_envoyer', 'envoye'].includes(r.workflowStatus || 'rapport_recu'))
  const visites   = rs.filter((r) => ['visite_planifiee', 'visite_faite'].includes(r.workflowStatus || ''))

  function Section({ title, count, color, items }: { title: string; count: number; color: string; items: R[] }) {
    if (items.length === 0) return null
    return (
      <div className="mb-5">
        <div className="flex items-center justify-between mb-2 px-1">
          <h3 className="text-sm font-bold text-foreground">{title}</h3>
          <Badge className={color}>{count}</Badge>
        </div>
        <div className="space-y-2">
          {items.map((r) => (
            <Link key={r.id} href={`/m/visite/${r.id}`}>
              <Card className="border-0 shadow-sm active:scale-[0.98] transition-transform">
                <CardContent className="p-3 flex items-center gap-3">
                  <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-blue-100 flex-shrink-0">
                    <FileText className="h-5 w-5 text-blue-700" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{r.client?.nom || r.clientNom || r.displayName || r.filename}</p>
                    <p className="text-xs text-muted-foreground truncate">
                      {r.type} · {r.ville || '—'} · {r.company}
                    </p>
                    <div className="mt-1">
                      <WorkflowBadge status={(r.workflowStatus || 'rapport_recu') as WorkflowStatus} readonly />
                    </div>
                  </div>
                  <ChevronRight className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      </div>
    )
  }

  const total = aRepondre.length + aValider.length

  return (
    <div>
      {/* Bandeau urgences */}
      {total > 0 ? (
        <div className="bg-orange-50 border border-orange-200 rounded-lg p-3 mb-4 flex items-center gap-3">
          <AlertCircle className="h-5 w-5 text-orange-600 flex-shrink-0" />
          <div>
            <p className="text-sm font-bold text-orange-900">{total} action(s) attendent ta réponse</p>
            <p className="text-xs text-orange-700">Le bureau a besoin d&apos;infos terrain</p>
          </div>
        </div>
      ) : (
        <div className="bg-green-50 border border-green-200 rounded-lg p-3 mb-4 text-center">
          <p className="text-2xl">👍</p>
          <p className="text-sm font-medium text-green-900 mt-1">Rien d&apos;urgent</p>
          <p className="text-xs text-green-700">Tu peux importer une nouvelle visite quand tu veux</p>
        </div>
      )}

      <Section title="🟠 À RÉPONDRE — bureau attend" count={aRepondre.length} color="bg-orange-600 text-white" items={aRepondre} />
      <Section title="👁 À VALIDER — devis brouillons" count={aValider.length} color="bg-amber-600 text-white" items={aValider} />
      <Section title="🚧 Visites" count={visites.length} color="bg-indigo-600 text-white" items={visites} />
      <Section title="📄 En cours" count={enCours.length} color="bg-slate-600 text-white" items={enCours} />

      {rapports.length === 0 && (
        <div className="text-center py-12 text-muted-foreground">
          <FileText className="h-12 w-12 mx-auto mb-3 opacity-30" />
          <p>Aucune visite pour l&apos;instant.</p>
          <p className="text-xs mt-1">Tape sur le bouton bleu pour ajouter un rapport.</p>
        </div>
      )}
    </div>
  )
}
