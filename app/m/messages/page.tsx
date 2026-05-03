import Link from 'next/link'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { db } from '@/lib/db'
import { MessageCircle, ChevronRight } from 'lucide-react'

export const dynamic = 'force-dynamic'

export default async function MobileMessagesPage() {
  // Tous les rapports avec au moins 1 commentaire, triés par dernière activité
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const messages = await (db as any).commentaire.findMany({
    orderBy: { createdAt: 'desc' },
    take: 100,
    include: {},
  }) as Array<{
    id: string; rapportId: string | null; devisId: string | null
    auteur: string; role: string; type: string; texte: string; createdAt: Date
  }>

  // Grouper par rapport
  const byRapport = new Map<string, { last: typeof messages[number]; count: number }>()
  for (const m of messages) {
    if (!m.rapportId) continue
    const e = byRapport.get(m.rapportId)
    if (!e) byRapport.set(m.rapportId, { last: m, count: 1 })
    else byRapport.set(m.rapportId, { last: e.last, count: e.count + 1 })
  }

  const rapportIds = Array.from(byRapport.keys())
  const rapports = rapportIds.length > 0
    ? await db.rapport.findMany({ where: { id: { in: rapportIds } }, include: { client: true } })
    : []
  const rapportsById = new Map(rapports.map((r) => [r.id, r]))

  const conversations = Array.from(byRapport.entries())
    .map(([id, e]) => ({ rapport: rapportsById.get(id), last: e.last, count: e.count }))
    .filter((c) => c.rapport)
    .sort((a, b) => new Date(b.last.createdAt).getTime() - new Date(a.last.createdAt).getTime())

  return (
    <div>
      <h1 className="text-xl font-bold mb-1">Messages</h1>
      <p className="text-sm text-muted-foreground mb-4">{conversations.length} conversation(s)</p>

      <div className="space-y-2">
        {conversations.length === 0 && (
          <Card className="border-0 shadow-sm">
            <CardContent className="p-8 text-center text-muted-foreground">
              <MessageCircle className="h-10 w-10 mx-auto mb-2 opacity-30" />
              <p>Aucun message pour l&apos;instant.</p>
              <p className="text-xs mt-1">Dès qu&apos;une question est posée sur une visite, elle apparaît ici.</p>
            </CardContent>
          </Card>
        )}
        {conversations.map((c) => {
          const r = c.rapport!
          const m = c.last
          const fromTerrain = m.role === 'terrain'
          return (
            <Link key={r.id} href={`/m/visite/${r.id}`}>
              <Card className="border-0 shadow-sm active:scale-[0.98] transition-transform">
                <CardContent className="p-3 flex items-center gap-3">
                  <div className={`flex items-center justify-center w-10 h-10 rounded-full ${fromTerrain ? 'bg-amber-100' : 'bg-blue-100'} flex-shrink-0`}>
                    <MessageCircle className={`h-5 w-5 ${fromTerrain ? 'text-amber-700' : 'text-blue-700'}`} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-medium truncate">{r.client?.nom || r.clientNom || 'Sans client'}</p>
                      <span className="text-[10px] text-muted-foreground flex-shrink-0">
                        {new Date(m.createdAt).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' })}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground truncate">
                      <span className="font-medium">{m.auteur}</span> · {m.texte}
                    </p>
                    <div className="mt-1 flex items-center gap-2">
                      {m.type !== 'note' && <Badge variant="outline" className="text-[10px] py-0">{m.type}</Badge>}
                      <span className="text-[10px] text-muted-foreground">{c.count} message(s)</span>
                    </div>
                  </div>
                  <ChevronRight className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                </CardContent>
              </Card>
            </Link>
          )
        })}
      </div>
    </div>
  )
}
