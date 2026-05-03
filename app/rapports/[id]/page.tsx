import { notFound } from 'next/navigation'
import Link from 'next/link'
import { MainLayout } from '@/components/layout/main-layout'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { FileText, Sparkles, Plus } from 'lucide-react'
import { getRapport } from '@/app/actions/rapports'
import { ReextractButton } from '@/components/devis/reextract-button'
import { PasteExtractionCard } from '@/components/devis/paste-extraction-card'
import { buildExtractionPrompt } from '@/lib/ai/extraction-prompt'
import type { Company } from '@/lib/types'

export default async function RapportDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const r = await getRapport(id)
  if (!r) notFound()
  const hasOpenAI = !!process.env.OPENAI_API_KEY && process.env.OPENAI_API_KEY !== 'sk-test'
  const prompt = buildExtractionPrompt(r.company as Company)

  interface Extraction {
    recommandations?: string[]
    travaux_proposes?: Array<{ designation: string; quantite?: number; unite?: string; prixUnitHT_estime?: number | null }>
  }
  let extraction: Extraction | null = null
  if (r.extractionRaw) {
    try { extraction = JSON.parse(r.extractionRaw) as Extraction } catch {/* ignore */}
  }

  return (
    <MainLayout>
      <div className="space-y-6 mt-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-3">
              <h2 className="text-2xl font-bold">{r.filename}</h2>
              <Badge>{r.type}</Badge>
              <Badge variant="outline">{r.status}</Badge>
            </div>
            <p className="text-sm text-muted-foreground">
              {r.company} · reçu le {new Date(r.receivedAt).toLocaleDateString('fr-FR')}
            </p>
          </div>
          <div className="flex gap-2">
            <Button asChild variant="outline">
              <Link href={`/api/rapports/${r.id}/file`} target="_blank"><FileText className="h-4 w-4 mr-2" />Voir PDF</Link>
            </Button>
            <ReextractButton rapportId={r.id} />
            <Button asChild className="bg-[#003A70] hover:bg-[#003A70]/90">
              <Link href={`/devis/nouveau?rapportId=${r.id}`}><Plus className="h-4 w-4 mr-2" />Générer devis</Link>
            </Button>
          </div>
        </div>

        <PasteExtractionCard
          rapportId={r.id}
          filename={r.filename}
          prompt={prompt}
          hasOpenAI={hasOpenAI}
        />

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card className="border-0 shadow-sm md:col-span-2">
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-[#00A86B]" /> Extraction IA
                {!r.extractionDone && r.extractionError && (
                  <Badge variant="destructive">{r.extractionError}</Badge>
                )}
                {!r.extractionDone && !r.extractionError && (
                  <Badge variant="outline">en cours…</Badge>
                )}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {r.resume && (
                <div>
                  <p className="text-xs uppercase text-muted-foreground mb-1">Résumé</p>
                  <p className="text-sm">{r.resume}</p>
                </div>
              )}
              {extraction?.recommandations && extraction.recommandations.length > 0 && (
                <div>
                  <p className="text-xs uppercase text-muted-foreground mb-1">Recommandations</p>
                  <ul className="list-disc pl-5 space-y-1">
                    {extraction.recommandations.map((rec, i) => (
                      <li key={i} className="text-sm">{rec}</li>
                    ))}
                  </ul>
                </div>
              )}
              {extraction?.travaux_proposes && extraction.travaux_proposes.length > 0 && (
                <div>
                  <p className="text-xs uppercase text-muted-foreground mb-1">Travaux suggérés (estimation IA)</p>
                  <table className="w-full text-sm">
                    <thead><tr className="text-xs text-muted-foreground"><th className="text-left">Désignation</th><th className="text-right">Qté</th><th className="text-right">P.U. HT estimé</th></tr></thead>
                    <tbody>
                      {extraction.travaux_proposes.map((t, i) => (
                        <tr key={i} className="border-t">
                          <td className="py-1">{t.designation}</td>
                          <td className="py-1 text-right">{t.quantite ?? 1} {t.unite ?? ''}</td>
                          <td className="py-1 text-right">{t.prixUnitHT_estime ? t.prixUnitHT_estime.toLocaleString('fr-FR') + ' €' : '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="border-0 shadow-sm">
            <CardHeader><CardTitle className="text-lg">Client identifié</CardTitle></CardHeader>
            <CardContent className="space-y-1 text-sm">
              {r.client ? (
                <>
                  <Link href={`/clients/${r.client.id}`} className="font-medium underline">{r.client.nom}</Link>
                  {r.client.adresse && <p>{r.client.adresse}</p>}
                  {(r.client.codePostal || r.client.ville) && <p>{r.client.codePostal} {r.client.ville}</p>}
                </>
              ) : r.clientNom ? (
                <>
                  <p className="font-medium">{r.clientNom}</p>
                  {r.adresse && <p>{r.adresse}</p>}
                  {(r.codePostal || r.ville) && <p>{r.codePostal} {r.ville}</p>}
                  <p className="text-xs text-muted-foreground mt-2">⚠️ Pas encore créé en base — sera créé à la génération du devis.</p>
                </>
              ) : (
                <p className="text-muted-foreground">Pas encore extrait.</p>
              )}
            </CardContent>
          </Card>
        </div>

        {r.devis.length > 0 && (
          <Card className="border-0 shadow-sm">
            <CardHeader><CardTitle className="text-lg">Devis générés</CardTitle></CardHeader>
            <CardContent className="space-y-2">
              {r.devis.map((d) => (
                <Link key={d.id} href={`/devis/${d.id}`} className="flex items-center justify-between p-3 rounded-lg hover:bg-muted">
                  <div>
                    <p className="text-sm font-medium">{d.numero}</p>
                    <p className="text-xs text-muted-foreground">{d.objet}</p>
                  </div>
                  <Badge variant="outline">{d.status}</Badge>
                </Link>
              ))}
            </CardContent>
          </Card>
        )}
      </div>
    </MainLayout>
  )
}
