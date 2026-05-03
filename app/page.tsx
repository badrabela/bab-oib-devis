import { MainLayout } from '@/components/layout/main-layout'
import { KPICards } from '@/components/dashboard/kpi-cards'
import { UnprocessedReports } from '@/components/dashboard/unprocessed-reports'
import { FileUpload } from '@/components/dashboard/file-upload'
import { QuickActions } from '@/components/dashboard/quick-actions'
import { RecentDossiers } from '@/components/dashboard/recent-dossiers'
import { Cockpit, type CockpitItem } from '@/components/dashboard/cockpit'
import { db } from '@/lib/db'

export const dynamic = 'force-dynamic'

async function safeCount<T>(p: Promise<T>): Promise<T | 0> {
  try { return await p } catch { return 0 as T | 0 }
}

async function loadDashboard() {
  const now = new Date()
  const debutMois = new Date(now.getFullYear(), now.getMonth(), 1)
  const debutMoisPrec = new Date(now.getFullYear(), now.getMonth() - 1, 1)
  const aujourdhui0h = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const il_y_a_15j = new Date(now.getTime() - 15 * 24 * 3600 * 1000)
  const il_y_a_3j = new Date(now.getTime() - 3 * 24 * 3600 * 1000)

  const [
    devisCeMois, devisMoisPrec, paiementsCeMois, facturesAttente,
    rapportsAttente, recents, rapportsRecents,
    // Cockpit
    rapportsRecusAujourdhui, rapportsInfosManquantes, rapportsAChiffrer,
    devisAValider, devisPretAEnvoyer, devisEnvoyeRelance,
    facturesEnRetard,
  ] = await Promise.all([
    db.devis.count({ where: { emisLe: { gte: debutMois } } }),
    db.devis.count({ where: { emisLe: { gte: debutMoisPrec, lt: debutMois } } }),
    db.paiement.aggregate({ where: { recuLe: { gte: debutMois } }, _sum: { montant: true } }),
    db.facture.aggregate({ where: { status: { in: ['envoyee', 'en_retard'] } }, _sum: { montantTTC: true } }),
    db.rapport.count({ where: { status: 'non_traite' } }),
    db.devis.findMany({ orderBy: { emisLe: 'desc' }, take: 5, include: { client: true } }),
    db.rapport.findMany({ where: { status: 'non_traite' }, orderBy: { receivedAt: 'desc' }, take: 5, include: { client: true } }),
    // Cockpit data — safeCount pour ne pas crasher si la colonne n'existe pas (migration manquante)
    safeCount(db.rapport.count({ where: { receivedAt: { gte: aujourdhui0h } } })),
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    safeCount((db.rapport as any).count({ where: { workflowStatus: 'infos_manquantes' } })),
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    safeCount((db.rapport as any).count({ where: { workflowStatus: 'a_chiffrer' } })),
    safeCount(db.devis.count({ where: { status: 'brouillon' } })),
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    safeCount((db.rapport as any).count({ where: { workflowStatus: 'pret_a_envoyer' } })),
    safeCount(db.devis.count({ where: { status: 'envoye', envoyeLe: { lt: il_y_a_3j } } })),
    safeCount(db.facture.count({ where: { status: { in: ['envoyee', 'en_retard'] }, echeanceLe: { lt: il_y_a_15j } } })),
  ])

  // Construire la liste des items cockpit (tri par urgence/priorité)
  const items: CockpitItem[] = []
  if (facturesEnRetard > 0) items.push({ icon: 'attention', count: facturesEnRetard, label: 'Factures en retard +15j', sublabel: 'à relancer', href: '/factures?status=en_retard', tone: 'red' })
  if (rapportsInfosManquantes > 0) items.push({ icon: 'message', count: rapportsInfosManquantes, label: 'Infos manquantes', sublabel: 'demande au terrain', href: '/rapports', tone: 'orange' })
  if (rapportsRecusAujourdhui > 0) items.push({ icon: 'rapport', count: rapportsRecusAujourdhui, label: "Rapports reçus aujourd'hui", href: '/rapports', tone: 'blue' })
  if (rapportsAChiffrer > 0) items.push({ icon: 'envoi', count: rapportsAChiffrer, label: 'À chiffrer', sublabel: 'devis à créer', href: '/rapports', tone: 'amber' })
  if (devisPretAEnvoyer > 0) items.push({ icon: 'envoi', count: devisPretAEnvoyer, label: 'Prêts à envoyer', href: '/rapports', tone: 'green' })
  if (devisAValider > 0) items.push({ icon: 'attente', count: devisAValider, label: 'Devis brouillons', sublabel: 'à valider', href: '/devis?status=brouillon', tone: 'amber' })
  if (devisEnvoyeRelance > 0) items.push({ icon: 'relance', count: devisEnvoyeRelance, label: 'Devis à relancer', sublabel: '+3j sans réponse', href: '/devis?status=envoye', tone: 'orange' })

  const totalUrgent = items.reduce((s, x) => s + x.count, 0)

  return {
    devisCeMois,
    deltaDevis: devisMoisPrec === 0 ? null : Math.round(((devisCeMois - devisMoisPrec) / devisMoisPrec) * 100),
    caEncaisse: paiementsCeMois._sum.montant || 0,
    soldeAttendu: facturesAttente._sum.montantTTC || 0,
    rapportsAttente,
    recents,
    rapportsRecents,
    cockpitItems: items,
    totalUrgent,
  }
}

export default async function DashboardPage() {
  const data = await loadDashboard()
  return (
    <MainLayout>
      <div className="space-y-6 mt-6">
        {/* Cockpit en haut — priorité */}
        <Cockpit items={data.cockpitItems} totalUrgent={data.totalUrgent} />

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
