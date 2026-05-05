import { MainLayout } from '@/components/layout/main-layout'
import { DevisForm } from '@/components/forms/devis-form'
import { listClients } from '@/app/actions/clients'
import { db } from '@/lib/db'
import type { Company, DevisInput } from '@/lib/types'


export const dynamic = 'force-dynamic'

interface SearchParams { rapportId?: string }

export default async function NouveauDevisPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const sp = await searchParams
  const clients = await listClients()
  const clientOpts = clients.map((c) => ({ id: c.id, nom: c.nom, company: c.company }))

  // Pré-remplissage depuis un rapport (si rapportId passé)
  let defaults: Partial<DevisInput> | undefined
  if (sp.rapportId) {
    const r = await db.rapport.findUnique({ where: { id: sp.rapportId } })
    if (r) {
      let lignes: DevisInput['lignes'] = [
        { position: 0, designation: '', description: '', quantite: 1, unite: 'forfait', prixUnitHT: 0, remisePct: 0, aConfirmer: false },
      ]
      if (r.extractionRaw) {
        try {
          const ex = JSON.parse(r.extractionRaw)
          if (Array.isArray(ex.travaux_proposes) && ex.travaux_proposes.length > 0) {
            lignes = ex.travaux_proposes.map((t: { designation: string; quantite?: number; unite?: string; prixUnitHT_estime?: number | null }, i: number) => ({
              position: i,
              designation: t.designation,
              description: '',
              quantite: t.quantite ?? 1,
              unite: t.unite ?? 'forfait',
              prixUnitHT: t.prixUnitHT_estime ?? 0,
              remisePct: 0,
              aConfirmer: !t.prixUnitHT_estime,
            }))
          }
        } catch {/* ignore */}
      }
      defaults = {
        company: r.company as Company,
        rapportId: r.id,
        clientId: r.clientId || '',
        objet: r.type === 'SPANC' ? 'Mise en conformité installation ANC suite contrôle SPANC'
          : r.type === 'ConformiteCollectif' ? 'Mise en conformité raccordement assainissement collectif'
          : r.type === 'ITV' ? 'Travaux suite inspection ITV'
          : r.type === 'EtudeSol' ? 'Travaux suite étude de sol'
          : 'Intervention',
        lignes,
      }
    }
  }

  return (
    <MainLayout>
      <div className="space-y-6 mt-6">
        <div>
          <h2 className="text-2xl font-bold text-foreground">Nouveau devis</h2>
          <p className="text-sm text-muted-foreground">
            {sp.rapportId ? 'Pré-rempli depuis un rapport — vérifiez les lignes et les prix avant d\'envoyer.' : 'Créer un devis manuel'}
          </p>
        </div>
        <DevisForm clients={clientOpts} defaultValues={defaults} rapportId={sp.rapportId} />
      </div>
    </MainLayout>
  )
}
