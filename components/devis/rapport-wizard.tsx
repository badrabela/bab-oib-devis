'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { Sparkles, Check, AlertTriangle, MapPin, User, FileText, Loader2, ClipboardCheck, Plus, Settings2 } from 'lucide-react'
import { Slider } from '@/components/ui/slider'
import { createDevisFromRapport, type RapportSummary } from '@/app/actions/devis-from-rapport'
import { type RapportType, RAPPORT_TYPES } from '@/lib/types'
import { toast } from 'sonner'

interface ClientOption { id: string; nom: string }

interface Props {
  summary: RapportSummary
  clients: ClientOption[]
}

const TYPE_LABEL: Record<RapportType, string> = {
  SPANC: 'SPANC (ANC — fosse, microstation)',
  ConformiteCollectif: 'Conformité collectif (raccordement réseau)',
  ITV: 'Inspection caméra (ITV)',
  EtudeSol: 'Étude de sol',
  Autre: 'Autre',
}

const CONFORMITE_BADGE: Record<string, { label: string; cls: string }> = {
  conforme: { label: 'Conforme', cls: 'bg-green-100 text-green-700' },
  non_conforme: { label: 'Non conforme', cls: 'bg-red-100 text-red-700' },
  a_surveiller: { label: 'À surveiller', cls: 'bg-amber-100 text-amber-700' },
  inconnu: { label: 'Conformité inconnue', cls: 'bg-slate-100 text-slate-700' },
}

export function RapportWizard({ summary, clients }: Props) {
  const router = useRouter()
  const [pending, start] = useTransition()

  // États du formulaire de complétion
  const [clientChoice, setClientChoice] = useState<'existing' | 'new'>(
    summary.client ? 'existing' : (summary.clientNomFromAi ? 'new' : 'existing')
  )
  const [existingClientId, setExistingClientId] = useState<string>(summary.client?.id || '')
  const [newClientNom, setNewClientNom] = useState<string>(summary.clientNomFromAi || '')
  const [newClientType, setNewClientType] = useState<string>('particulier')
  const [newClientTel, setNewClientTel] = useState<string>(summary.extraction?.client?.telephone || '')
  const [newClientEmail, setNewClientEmail] = useState<string>(summary.extraction?.client?.email || '')

  const [type, setType] = useState<RapportType>(summary.type || 'Autre')
  const [objet, setObjet] = useState<string>(summary.suggestedObjet)
  const [tauxTVA, setTauxTVA] = useState<string>(
    summary.type === 'SPANC' || summary.type === 'ConformiteCollectif' ? '10' : '20'
  )
  const [acompteRate, setAcompteRate] = useState<string>('50') // 50% par défaut

  // Paramètres chantier (sliders qui ajustent les prix)
  const [complexite, setComplexite] = useState<'simple' | 'moyen' | 'complexe'>('moyen')
  const [coefAjustement, setCoefAjustement] = useState<number>(100) // % des prix (100 = inchangé)

  function generate() {
    if (clientChoice === 'existing' && !existingClientId) {
      toast.error('Sélectionne un client ou crée-en un nouveau')
      return
    }
    if (clientChoice === 'new' && !newClientNom.trim()) {
      toast.error('Donne au moins un nom de client')
      return
    }

    start(async () => {
      const r = await createDevisFromRapport({
        rapportId: summary.rapportId,
        clientId: clientChoice === 'existing' ? existingClientId : undefined,
        newClient: clientChoice === 'new' ? {
          nom: newClientNom,
          type: newClientType,
          email: newClientEmail || undefined,
          telephone: newClientTel || undefined,
        } : undefined,
        type,
        objet,
        tauxTVA: Number(tauxTVA),
        acompteRate: Number(acompteRate),
        complexite,
        coefAjustement: coefAjustement / 100,
      })
      if (!r.ok) { toast.error(r.error); return }
      const msg = r.data.aConfirmer > 0
        ? `Devis ${r.data.numero} créé — ${r.data.aConfirmer} ligne(s) à confirmer`
        : `Devis ${r.data.numero} créé`
      toast.success(msg)
      router.push(`/devis/${r.data.id}`)
    })
  }

  const ex = summary.extraction
  const conf = ex?.conformite ? CONFORMITE_BADGE[ex.conformite] : null
  const travaux = ex?.travaux_proposes || []

  return (
    <div className="space-y-4">
      {/* === RÉSUMÉ VISUEL === */}
      <Card className="border-0 shadow-sm">
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-[#00A86B]" />
            Résumé du rapport
            {summary.hasExtraction && <Badge className="bg-green-100 text-green-700">Extrait par IA</Badge>}
            {!summary.hasExtraction && summary.extractionError && (
              <Badge variant="destructive">Échec extraction</Badge>
            )}
            {!summary.hasExtraction && !summary.extractionError && (
              <Badge variant="outline">Pas encore extrait</Badge>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {!summary.hasExtraction && !ex && (
            <p className="text-sm text-muted-foreground">
              Le rapport n&apos;a pas encore été lu par l&apos;IA. Clique sur <strong>Re-extraire</strong> en haut à droite.
            </p>
          )}

          {ex && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Client */}
              <div className="p-3 rounded-lg bg-muted/50">
                <div className="flex items-center gap-2 mb-2">
                  <User className="h-4 w-4 text-muted-foreground" />
                  <p className="text-xs uppercase font-medium text-muted-foreground">Client identifié</p>
                </div>
                <p className="text-sm font-semibold">{ex.client?.nom || summary.clientNomFromAi || '—'}</p>
                {ex.client?.telephone && <p className="text-xs text-muted-foreground">{ex.client.telephone}</p>}
                {ex.client?.email && <p className="text-xs text-muted-foreground">{ex.client.email}</p>}
              </div>

              {/* Adresse */}
              <div className="p-3 rounded-lg bg-muted/50">
                <div className="flex items-center gap-2 mb-2">
                  <MapPin className="h-4 w-4 text-muted-foreground" />
                  <p className="text-xs uppercase font-medium text-muted-foreground">Adresse intervention</p>
                </div>
                <p className="text-sm">{ex.adresse_intervention?.rue || summary.adresseFromAi.rue || '—'}</p>
                <p className="text-sm text-muted-foreground">
                  {ex.adresse_intervention?.codePostal || ''} {ex.adresse_intervention?.ville || ''}
                </p>
              </div>

              {/* Type + conformité */}
              <div className="p-3 rounded-lg bg-muted/50">
                <div className="flex items-center gap-2 mb-2">
                  <FileText className="h-4 w-4 text-muted-foreground" />
                  <p className="text-xs uppercase font-medium text-muted-foreground">Type</p>
                </div>
                <Badge variant="outline">{TYPE_LABEL[summary.type] || summary.type}</Badge>
                {conf && <Badge className={`ml-2 ${conf.cls}`}>{conf.label}</Badge>}
              </div>

              {/* Résumé textuel */}
              <div className="p-3 rounded-lg bg-blue-50 md:col-span-2 col-span-1">
                <p className="text-xs uppercase font-medium text-blue-900 mb-1">Résumé</p>
                <p className="text-sm">{ex.resume || '—'}</p>
              </div>

              {/* Recommandations */}
              {ex.recommandations && ex.recommandations.length > 0 && (
                <div className="md:col-span-2 col-span-1">
                  <p className="text-xs uppercase font-medium text-muted-foreground mb-2">Recommandations du rapport</p>
                  <ul className="list-disc pl-5 space-y-1">
                    {ex.recommandations.map((r, i) => (
                      <li key={i} className="text-sm">{r}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Travaux suggérés */}
              {travaux.length > 0 && (
                <div className="md:col-span-2 col-span-1">
                  <p className="text-xs uppercase font-medium text-muted-foreground mb-2">
                    Travaux suggérés par l&apos;IA
                    {summary.hasMissingPrices && (
                      <span className="ml-2 text-amber-700 normal-case">
                        <AlertTriangle className="h-3 w-3 inline" /> certains prix manquent — seront marqués <strong>« À confirmer »</strong>
                      </span>
                    )}
                  </p>
                  <table className="w-full text-sm border rounded-lg overflow-hidden">
                    <thead className="bg-muted">
                      <tr className="text-xs text-muted-foreground">
                        <th className="text-left p-2">Désignation</th>
                        <th className="text-right p-2">Qté</th>
                        <th className="text-right p-2">P.U. HT</th>
                      </tr>
                    </thead>
                    <tbody>
                      {travaux.map((t, i) => {
                        const noPrice = !t.prixUnitHT_estime || t.prixUnitHT_estime === 0
                        return (
                          <tr key={i} className={noPrice ? 'bg-amber-50' : ''}>
                            <td className="p-2">
                              {t.designation}
                              {noPrice && <Badge variant="outline" className="ml-2 text-amber-700 border-amber-300">à confirmer</Badge>}
                            </td>
                            <td className="p-2 text-right text-xs">{t.quantite ?? 1} {t.unite ?? 'forfait'}</td>
                            <td className="p-2 text-right">
                              {noPrice ? <span className="text-amber-700">—</span> : `${t.prixUnitHT_estime?.toLocaleString('fr-FR')} €`}
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* === COMPLÉTION + GÉNÉRATION === */}
      <Card className="border-0 shadow-sm">
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <ClipboardCheck className="h-4 w-4 text-[#003A70]" />
            Compléter et créer le devis
          </CardTitle>
          <p className="text-xs text-muted-foreground">Vérifie les choix puis clique en bas pour créer le devis.</p>
        </CardHeader>
        <CardContent className="space-y-5">
          {/* Q1 — Client */}
          <div>
            <Label className="text-sm font-medium">1. Quel client pour ce devis ?</Label>
            <RadioGroup value={clientChoice} onValueChange={(v) => setClientChoice(v as 'existing' | 'new')} className="mt-2">
              <div className="flex items-center space-x-2 p-3 rounded-lg border has-[:checked]:border-[#003A70] has-[:checked]:bg-[#003A70]/5">
                <RadioGroupItem value="existing" id="cli-existing" />
                <Label htmlFor="cli-existing" className="flex-1 cursor-pointer">
                  <div className="flex items-center gap-3">
                    <span className="text-sm">Sélectionner un client existant</span>
                    {clientChoice === 'existing' && (
                      <Select value={existingClientId} onValueChange={setExistingClientId}>
                        <SelectTrigger className="w-64"><SelectValue placeholder="Choisir un client…" /></SelectTrigger>
                        <SelectContent>
                          {clients.map((c) => <SelectItem key={c.id} value={c.id}>{c.nom}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    )}
                  </div>
                </Label>
              </div>
              <div className="flex items-start space-x-2 p-3 rounded-lg border has-[:checked]:border-[#003A70] has-[:checked]:bg-[#003A70]/5">
                <RadioGroupItem value="new" id="cli-new" className="mt-1" />
                <Label htmlFor="cli-new" className="flex-1 cursor-pointer">
                  <div className="flex items-center gap-2 mb-2">
                    <Plus className="h-4 w-4" />
                    <span className="text-sm font-medium">Créer un nouveau client</span>
                    {summary.clientNomFromAi && (
                      <Badge variant="outline" className="text-xs">IA suggère : {summary.clientNomFromAi}</Badge>
                    )}
                  </div>
                  {clientChoice === 'new' && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2 mt-2">
                      <Input placeholder="Nom *" value={newClientNom} onChange={(e) => setNewClientNom(e.target.value)} />
                      <Select value={newClientType} onValueChange={setNewClientType}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="particulier">Particulier</SelectItem>
                          <SelectItem value="pro">Professionnel</SelectItem>
                          <SelectItem value="sci">SCI</SelectItem>
                          <SelectItem value="mairie">Mairie / Collectivité</SelectItem>
                        </SelectContent>
                      </Select>
                      <Input placeholder="Téléphone" value={newClientTel} onChange={(e) => setNewClientTel(e.target.value)} />
                      <Input placeholder="Email" value={newClientEmail} onChange={(e) => setNewClientEmail(e.target.value)} />
                    </div>
                  )}
                </Label>
              </div>
            </RadioGroup>
          </div>

          {/* Q2 — Type (si Autre ou besoin de confirmer) */}
          {(summary.needsType || summary.type === 'Autre') && (
            <div>
              <Label className="text-sm font-medium">2. Type d&apos;intervention</Label>
              <RadioGroup value={type} onValueChange={(v) => setType(v as RapportType)} className="mt-2 grid grid-cols-1 md:grid-cols-2 gap-2">
                {RAPPORT_TYPES.map((t) => (
                  <div key={t} className="flex items-center space-x-2 p-2 rounded-lg border has-[:checked]:border-[#003A70] has-[:checked]:bg-[#003A70]/5">
                    <RadioGroupItem value={t} id={`type-${t}`} />
                    <Label htmlFor={`type-${t}`} className="text-sm cursor-pointer flex-1">{TYPE_LABEL[t]}</Label>
                  </div>
                ))}
              </RadioGroup>
            </div>
          )}

          {/* Q3 — Objet */}
          <div>
            <Label className="text-sm font-medium">3. Objet du devis</Label>
            <Input className="mt-2" value={objet} onChange={(e) => setObjet(e.target.value)} />
            <p className="text-xs text-muted-foreground mt-1">Pré-rempli depuis le type — modifie si besoin</p>
          </div>

          {/* Q4 — TVA + acompte */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label className="text-sm font-medium">4. Taux TVA</Label>
              <RadioGroup value={tauxTVA} onValueChange={setTauxTVA} className="mt-2">
                <div className="flex items-center space-x-2 p-2 rounded border has-[:checked]:border-[#003A70] has-[:checked]:bg-[#003A70]/5">
                  <RadioGroupItem value="10" id="tva-10" />
                  <Label htmlFor="tva-10" className="text-sm cursor-pointer">10% (résidentiel — particulier)</Label>
                </div>
                <div className="flex items-center space-x-2 p-2 rounded border has-[:checked]:border-[#003A70] has-[:checked]:bg-[#003A70]/5">
                  <RadioGroupItem value="20" id="tva-20" />
                  <Label htmlFor="tva-20" className="text-sm cursor-pointer">20% (B2B — pro, SCI, mairie)</Label>
                </div>
              </RadioGroup>
            </div>
            <div>
              <Label className="text-sm font-medium">5. Acompte demandé</Label>
              <RadioGroup value={acompteRate} onValueChange={setAcompteRate} className="mt-2">
                {['30', '50', '70'].map((v) => (
                  <div key={v} className="flex items-center space-x-2 p-2 rounded border has-[:checked]:border-[#003A70] has-[:checked]:bg-[#003A70]/5">
                    <RadioGroupItem value={v} id={`ac-${v}`} />
                    <Label htmlFor={`ac-${v}`} className="text-sm cursor-pointer">{v} % {v === '50' && <span className="text-xs text-muted-foreground">(défaut)</span>}</Label>
                  </div>
                ))}
              </RadioGroup>
            </div>
          </div>

          {/* Q6 — Paramètres chantier (complexité + coefficient ajustement) */}
          <div className="rounded-lg border bg-muted/30 p-4 space-y-4">
            <div className="flex items-center gap-2 mb-1">
              <Settings2 className="h-4 w-4 text-[#003A70]" />
              <Label className="text-sm font-medium">6. Ajuster selon le chantier</Label>
            </div>

            <div>
              <Label className="text-xs text-muted-foreground">Complexité du chantier</Label>
              <RadioGroup value={complexite} onValueChange={(v) => setComplexite(v as 'simple' | 'moyen' | 'complexe')} className="mt-2 grid grid-cols-3 gap-2">
                {(['simple', 'moyen', 'complexe'] as const).map((c) => (
                  <div key={c} className="flex items-center space-x-2 p-2 rounded border has-[:checked]:border-[#003A70] has-[:checked]:bg-[#003A70]/5">
                    <RadioGroupItem value={c} id={`cplx-${c}`} />
                    <Label htmlFor={`cplx-${c}`} className="text-sm cursor-pointer capitalize">{c}</Label>
                  </div>
                ))}
              </RadioGroup>
              <p className="text-[10px] text-muted-foreground mt-1">
                Pioche dans la fourchette du catalogue : prix bas / moyen / haut.
              </p>
            </div>

            <div>
              <div className="flex items-center justify-between">
                <Label className="text-xs text-muted-foreground">Coefficient d&apos;ajustement global</Label>
                <span className="text-sm font-mono font-bold text-[#003A70]">{coefAjustement}%</span>
              </div>
              <Slider
                value={[coefAjustement]}
                onValueChange={(v) => setCoefAjustement(v[0])}
                min={70} max={150} step={5}
                className="mt-2"
              />
              <div className="flex justify-between text-[10px] text-muted-foreground mt-1">
                <span>−30% (remise)</span>
                <span>100% (prix catalogue)</span>
                <span>+50% (urgence/contrainte)</span>
              </div>
            </div>
          </div>

          {/* Bouton */}
          <div className="pt-3 border-t flex items-center justify-between">
            <p className="text-xs text-muted-foreground">
              {summary.hasMissingPrices
                ? <><AlertTriangle className="h-3 w-3 inline text-amber-600" /> Le devis sera créé en <strong>brouillon</strong> avec lignes « À confirmer »</>
                : <><Check className="h-3 w-3 inline text-green-600" /> Toutes les infos sont là — devis prêt</>
              }
            </p>
            <Button onClick={generate} disabled={pending} size="lg" className="bg-[#003A70] hover:bg-[#003A70]/90">
              {pending ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <FileText className="h-4 w-4 mr-2" />}
              Créer le devis
            </Button>
          </div>
        </CardContent>
      </Card>

      <p className="text-xs text-muted-foreground text-center">
        Tu peux aussi <Link href={`/devis/nouveau?rapportId=${summary.rapportId}`} className="underline">créer un devis manuel</Link> sans utiliser le wizard.
      </p>
    </div>
  )
}
