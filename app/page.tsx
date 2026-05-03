import { MainLayout } from '@/components/layout/main-layout'
import { KPICards } from '@/components/dashboard/kpi-cards'
import { UnprocessedReports } from '@/components/dashboard/unprocessed-reports'
import { FileUpload } from '@/components/dashboard/file-upload'
import { QuickActions } from '@/components/dashboard/quick-actions'
import { RecentDossiers } from '@/components/dashboard/recent-dossiers'
import { db } from '@/lib/db'

export const dynamic = 'force-dynamic'

async function loadDashboard() {
  const now = new Date()
  const debutMois = new Date(now.getFullYear(), now.getMonth(), 1)
  const debutMoisPrec = new Date(now.getFullYear(), now.getMonth() - 1, 1)

  const [devisCeMois, devisMoisPrec, paiementsCeMois, facturesAttente, rapportsAttente, recents, rapportsRecents] = await Promise.all([
    db.devis.count({ where: { emisLe: { gte: debutMois } } }),
    db.devis.count({ where: { emisLe: { gte: debutMoisPrec, lt: debutMois } } }),
    db.paiement.aggregate({ where: { recuLe: { gte: debutMois } }, _sum: { montant: true } }),
    db.facture.aggregate({ where: { status: { in: ['envoyee', 'en_retard'] } }, _sum: { montantTTC: true } }),
    db.rapport.count({ where: { status: 'non_traite' } }),
    db.devis.findMany({ orderBy: { emisLe: 'desc' }, take: 5, include: { client: true } }),
    db.rapport.findMany({ where: { status: 'non_traite' }, orderBy: { receivedAt: 'desc' }, take: 5, include: { client: true } }),
  ])

  return {
    devisCeMois,
    deltaDevis: devisMoisPrec === 0 ? null : Math.round(((devisCeMois - devisMoisPrec) / devisMoisPrec) * 100),
    caEncaisse: paiementsCeMois._sum.montant || 0,
    soldeAttendu: facturesAttente._sum.montantTTC || 0,
    rapportsAttente,
    recents,
    rapportsRecents,
  }
}

export default async function DashboardPage() {
  const data = await loadDashboard()
  return (
    <MainLayout>
      <div className="space-y-6 mt-6">
        <KPICards data={data} />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <UnprocessedReports rapports={data.rapportsRecents} totalCount={data.rapportsAttente} />
            <RecentDossiers devis={data.recents} />
          </div>
          <div className="space-y-6">
            <FileUpload />
            <QuickActions />
          </div>
        </div>
      </div>
    </MainLayout>
  )
}
