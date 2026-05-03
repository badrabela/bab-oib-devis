import { MainLayout } from '@/components/layout/main-layout'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { db } from '@/lib/db'
import { ZCompany } from '@/lib/types'
import { ListFilters } from '@/components/devis/list-filters'
import { StatsCharts } from '@/components/dashboard/stats-charts'

export const dynamic = 'force-dynamic'

interface SP { company?: string }

export default async function StatistiquesPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams
  const company = ZCompany.safeParse(sp.company).success ? (sp.company as 'OIB' | 'BAB') : undefined

  // 6 derniers mois
  const monthsBack = 6
  const start = new Date()
  start.setDate(1)
  start.setMonth(start.getMonth() - (monthsBack - 1))
  start.setHours(0, 0, 0, 0)

  const [allDevis, allFactures, allPaiements, rapportTypes] = await Promise.all([
    db.devis.findMany({ where: { ...(company ? { company } : {}), emisLe: { gte: start } }, select: { emisLe: true, status: true, montantTTC: true } }),
    db.facture.findMany({ where: { ...(company ? { company } : {}), emisLe: { gte: start } }, select: { emisLe: true, montantTTC: true, status: true } }),
    db.paiement.findMany({ where: { ...(company ? { company } : {}), recuLe: { gte: start } }, select: { recuLe: true, montant: true } }),
    db.rapport.groupBy({ by: ['type'], where: company ? { company } : {}, _count: { _all: true } }),
  ])

  const monthsLabels = Array.from({ length: monthsBack }, (_, i) => {
    const d = new Date(start)
    d.setMonth(start.getMonth() + i)
    return { key: d.toISOString().substring(0, 7), label: d.toLocaleDateString('fr-FR', { month: 'short' }) }
  })

  const monthlyData = monthsLabels.map(({ key, label }) => {
    const devis = allDevis.filter((d) => d.emisLe.toISOString().startsWith(key))
    const factures = allFactures.filter((f) => f.emisLe.toISOString().startsWith(key))
    const ca = allPaiements.filter((p) => p.recuLe.toISOString().startsWith(key)).reduce((s, p) => s + p.montant, 0)
    return { month: label, devis: devis.length, factures: factures.length, ca: Math.round(ca) }
  })

  const statusCounts = allDevis.reduce<Record<string, number>>((acc, d) => {
    acc[d.status] = (acc[d.status] || 0) + 1
    return acc
  }, {})
  const statusData = [
    { name: 'Signés', value: statusCounts.signe || 0, color: '#00A86B' },
    { name: 'Envoyés', value: statusCounts.envoye || 0, color: '#003A70' },
    { name: 'Brouillons', value: statusCounts.brouillon || 0, color: '#94a3b8' },
    { name: 'Refusés', value: statusCounts.refuse || 0, color: '#E63900' },
  ]

  const typeData = rapportTypes.map((r) => ({ type: r.type, count: r._count._all }))
  const totalCA = allPaiements.reduce((s, p) => s + p.montant, 0)
  const totalDevisTTC = allDevis.reduce((s, d) => s + d.montantTTC, 0)
  const tauxConversion = allDevis.length === 0 ? 0 : Math.round(((statusCounts.signe || 0) / allDevis.length) * 100)

  return (
    <MainLayout>
      <div className="space-y-6 mt-6">
        <div>
          <h2 className="text-2xl font-bold">Statistiques</h2>
          <p className="text-sm text-muted-foreground">6 derniers mois — filtre {company || 'toutes sociétés'}</p>
        </div>
        <ListFilters placeholder="—" />

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card className="border-0 shadow-sm">
            <CardHeader className="pb-2"><CardTitle className="text-sm">CA encaissé</CardTitle></CardHeader>
            <CardContent><p className="text-3xl font-bold text-[#00A86B]">{totalCA.toLocaleString('fr-FR')} €</p></CardContent>
          </Card>
          <Card className="border-0 shadow-sm">
            <CardHeader className="pb-2"><CardTitle className="text-sm">Devis émis (montant)</CardTitle></CardHeader>
            <CardContent><p className="text-3xl font-bold">{totalDevisTTC.toLocaleString('fr-FR')} €</p></CardContent>
          </Card>
          <Card className="border-0 shadow-sm">
            <CardHeader className="pb-2"><CardTitle className="text-sm">Taux conversion devis</CardTitle></CardHeader>
            <CardContent><p className="text-3xl font-bold">{tauxConversion}%</p></CardContent>
          </Card>
        </div>

        <StatsCharts monthly={monthlyData} statusData={statusData} typeData={typeData} />
      </div>
    </MainLayout>
  )
}
