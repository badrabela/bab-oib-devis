import { MainLayout } from '@/components/layout/main-layout'
import { FactureForm } from '@/components/forms/facture-form'
import { listClients } from '@/app/actions/clients'


export const dynamic = 'force-dynamic'

export default async function NouvelleFacturePage() {
  const clients = await listClients()
  return (
    <MainLayout>
      <div className="space-y-6 mt-6">
        <div>
          <h2 className="text-2xl font-bold">Nouvelle facture</h2>
          <p className="text-sm text-muted-foreground">Créer une facture indépendante (sans devis lié)</p>
        </div>
        <FactureForm clients={clients.map((c) => ({ id: c.id, nom: c.nom, company: c.company }))} />
      </div>
    </MainLayout>
  )
}
