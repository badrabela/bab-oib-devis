import { MainLayout } from '@/components/layout/main-layout'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Files, Plus } from 'lucide-react'
import { db } from '@/lib/db'

export const dynamic = 'force-dynamic'

export default async function ModelesPage() {
  const modeles = await db.modeleDocument.findMany({ orderBy: { nom: 'asc' } })

  return (
    <MainLayout>
      <div className="space-y-6 mt-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold">Modèles</h2>
            <p className="text-sm text-muted-foreground">Gérez vos modèles de devis et factures</p>
          </div>
          <Button className="bg-[#003A70] hover:bg-[#003A70]/90">
            <Plus className="h-4 w-4 mr-2" />Nouveau modèle
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {modeles.map((m) => (
            <Card key={m.id} className="border-0 shadow-sm hover:shadow-md transition-shadow">
              <CardHeader className="pb-2">
                <div className="flex items-start gap-3">
                  <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-[#003A70]/10">
                    <Files className="h-5 w-5 text-[#003A70]" />
                  </div>
                  <div className="flex-1">
                    <CardTitle className="text-base">{m.nom}</CardTitle>
                    <p className="text-xs text-muted-foreground capitalize">{m.type}</p>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                {m.description && <p className="text-sm text-muted-foreground mb-3">{m.description}</p>}
                <p className="text-xs text-muted-foreground">
                  {m.lastUsedAt ? `Utilisé le ${new Date(m.lastUsedAt).toLocaleDateString('fr-FR')}` : 'Jamais utilisé'}
                </p>
              </CardContent>
            </Card>
          ))}
          {modeles.length === 0 && (
            <p className="text-sm text-muted-foreground col-span-3 text-center py-8">Aucun modèle enregistré.</p>
          )}
        </div>
      </div>
    </MainLayout>
  )
}
