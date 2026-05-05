import { MainLayout } from '@/components/layout/main-layout'
import { ClientForm } from '@/components/forms/client-form'


export const dynamic = 'force-dynamic'

export default function NouveauClientPage() {
  return (
    <MainLayout>
      <div className="space-y-6 mt-6">
        <div>
          <h2 className="text-2xl font-bold text-foreground">Nouveau client</h2>
          <p className="text-sm text-muted-foreground">Créer un nouveau client (OIB ou BAB)</p>
        </div>
        <ClientForm />
      </div>
    </MainLayout>
  )
}
