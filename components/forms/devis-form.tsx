'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useForm, useFieldArray } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Plus, Trash2 } from 'lucide-react'
import { ZDevisInput, type DevisInput, COMPANIES, UNITES, calcLigneTotal, calcMontants } from '@/lib/types'
import { createDevis, updateDevis } from '@/app/actions/devis'
import { toast } from 'sonner'

interface ClientOption { id: string; nom: string; company: string }

interface Props {
  clients: ClientOption[]
  defaultValues?: Partial<DevisInput>
  devisId?: string
  rapportId?: string
}

export function DevisForm({ clients, defaultValues, devisId, rapportId }: Props) {
  const router = useRouter()
  const [submitting, setSubmitting] = useState(false)

  const form = useForm<DevisInput>({
    resolver: zodResolver(ZDevisInput),
    defaultValues: {
      company: 'OIB',
      clientId: '',
      rapportId: rapportId || null,
      objet: '',
      tauxTVA: 20,
      acompteRate: 30,
      validiteJours: 30,
      conditions: 'Acompte 30% à la signature, solde à réception du rapport / fin de chantier.',
      notes: '',
      lignes: [{ position: 0, designation: '', description: '', quantite: 1, unite: 'forfait', prixUnitHT: 0, remisePct: 0, aConfirmer: false }],
      ...defaultValues,
    },
  })

  const { fields, append, remove } = useFieldArray({ control: form.control, name: 'lignes' })
  const lignes = form.watch('lignes')
  const tauxTVA = form.watch('tauxTVA')
  const company = form.watch('company')
  const totaux = calcMontants(lignes, tauxTVA || 0)

  const filteredClients = clients.filter((c) => c.company === company)

  // Si on change de société, on reset le client
  useEffect(() => {
    const current = form.getValues('clientId')
    if (current && !filteredClients.find((c) => c.id === current)) {
      form.setValue('clientId', '')
    }
  }, [company, filteredClients, form])

  async function onSubmit(values: DevisInput) {
    setSubmitting(true)
    if (devisId) {
      const res = await updateDevis(devisId, values)
      setSubmitting(false)
      if (!res.ok) { toast.error(res.error); return }
      toast.success('Devis mis à jour')
      router.refresh()
      return
    }
    const res = await createDevis(values)
    setSubmitting(false)
    if (!res.ok) { toast.error(res.error); return }
    toast.success(`Devis ${res.data.numero} créé`)
    router.push(`/devis/${res.data.id}`)
  }

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
      <Card className="border-0 shadow-sm">
        <CardContent className="p-6 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <Label>Société</Label>
              <Select value={company} onValueChange={(v) => form.setValue('company', v as 'OIB' | 'BAB')}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{COMPANIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="md:col-span-2">
              <Label>Client *</Label>
              <Select value={form.watch('clientId')} onValueChange={(v) => form.setValue('clientId', v)}>
                <SelectTrigger><SelectValue placeholder="Sélectionner un client…" /></SelectTrigger>
                <SelectContent>
                  {filteredClients.length === 0 && <div className="px-2 py-1 text-xs text-muted-foreground">Aucun client {company}</div>}
                  {filteredClients.map((c) => <SelectItem key={c.id} value={c.id}>{c.nom}</SelectItem>)}
                </SelectContent>
              </Select>
              {form.formState.errors.clientId && <p className="text-xs text-destructive mt-1">{form.formState.errors.clientId.message}</p>}
            </div>
            <div className="md:col-span-3">
              <Label>Objet *</Label>
              <Input {...form.register('objet')} placeholder="ex. Contrôle SPANC, Réhabilitation fosse…" />
              {form.formState.errors.objet && <p className="text-xs text-destructive mt-1">{form.formState.errors.objet.message}</p>}
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="border-0 shadow-sm">
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-lg">Lignes du devis</CardTitle>
          <Button
            type="button" size="sm" variant="outline"
            onClick={() => append({ position: fields.length, designation: '', description: '', quantite: 1, unite: 'forfait', prixUnitHT: 0, remisePct: 0, aConfirmer: false })}
          >
            <Plus className="h-4 w-4 mr-1" /> Ajouter
          </Button>
        </CardHeader>
        <CardContent className="space-y-2">
          {fields.map((f, i) => {
            const l = lignes[i]
            const total = l ? calcLigneTotal(l) : 0
            const aConfirmer = l?.aConfirmer
            return (
              <div key={f.id} className={`grid grid-cols-12 gap-2 items-start p-2 rounded-lg ${aConfirmer ? 'bg-amber-50 ring-1 ring-amber-300' : 'bg-muted/30'}`}>
                {aConfirmer && (
                  <div className="col-span-12 flex items-center gap-2 text-xs text-amber-700 -mt-1 -mb-1">
                    <span>⚠️ Ligne à confirmer — vérifie le prix puis décoche</span>
                    <button
                      type="button"
                      onClick={() => form.setValue(`lignes.${i}.aConfirmer`, false)}
                      className="ml-auto px-2 py-0.5 rounded bg-amber-100 hover:bg-amber-200 text-xs"
                    >Marquer OK</button>
                  </div>
                )}
                <div className="col-span-12 md:col-span-4">
                  <Input placeholder="Désignation" {...form.register(`lignes.${i}.designation`)} />
                  <Textarea
                    rows={1}
                    className="mt-1"
                    placeholder="Description (optionnel)"
                    {...form.register(`lignes.${i}.description`)}
                  />
                </div>
                <div className="col-span-3 md:col-span-1">
                  <Input type="number" step="0.01" {...form.register(`lignes.${i}.quantite`)} />
                </div>
                <div className="col-span-3 md:col-span-1">
                  <Select value={form.watch(`lignes.${i}.unite`)} onValueChange={(v) => form.setValue(`lignes.${i}.unite`, v)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{UNITES.map((u) => <SelectItem key={u} value={u}>{u}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div className="col-span-3 md:col-span-2">
                  <Input type="number" step="0.01" placeholder="P.U. HT" {...form.register(`lignes.${i}.prixUnitHT`)} />
                </div>
                <div className="col-span-3 md:col-span-1">
                  <Input type="number" step="0.01" placeholder="% rem." {...form.register(`lignes.${i}.remisePct`)} />
                </div>
                <div className="col-span-9 md:col-span-2 flex items-center justify-end font-medium text-sm">
                  {total.toLocaleString('fr-FR', { minimumFractionDigits: 2 })} € HT
                </div>
                <div className="col-span-3 md:col-span-1 flex justify-end">
                  <Button type="button" variant="ghost" size="icon" onClick={() => remove(i)} disabled={fields.length === 1}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            )
          })}
          {form.formState.errors.lignes && <p className="text-xs text-destructive">{form.formState.errors.lignes.message}</p>}
        </CardContent>
      </Card>

      <Card className="border-0 shadow-sm">
        <CardContent className="p-6 grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <Label>TVA (%)</Label>
            <Input type="number" step="0.1" {...form.register('tauxTVA')} />
          </div>
          <div>
            <Label>Acompte (%)</Label>
            <Input type="number" step="1" {...form.register('acompteRate')} />
          </div>
          <div>
            <Label>Validité (jours)</Label>
            <Input type="number" step="1" {...form.register('validiteJours')} />
          </div>
          <div className="md:col-span-3">
            <Label>Conditions</Label>
            <Textarea rows={2} {...form.register('conditions')} />
          </div>
          <div className="md:col-span-3">
            <Label>Notes internes</Label>
            <Textarea rows={2} {...form.register('notes')} />
          </div>
        </CardContent>
      </Card>

      <Card className="border-0 shadow-sm">
        <CardContent className="p-6">
          <div className="flex justify-end">
            <div className="w-full md:w-72 space-y-1">
              <div className="flex justify-between text-sm"><span>Total HT</span><span>{totaux.montantHT.toLocaleString('fr-FR', { minimumFractionDigits: 2 })} €</span></div>
              <div className="flex justify-between text-sm"><span>TVA {tauxTVA}%</span><span>{totaux.montantTVA.toLocaleString('fr-FR', { minimumFractionDigits: 2 })} €</span></div>
              <div className="flex justify-between text-base font-bold border-t pt-1"><span>Total TTC</span><span>{totaux.montantTTC.toLocaleString('fr-FR', { minimumFractionDigits: 2 })} €</span></div>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="flex gap-3">
        <Button type="submit" disabled={submitting} className="bg-[#003A70] hover:bg-[#003A70]/90">
          {submitting ? 'Enregistrement…' : devisId ? 'Mettre à jour' : 'Créer le devis'}
        </Button>
        <Button type="button" variant="outline" onClick={() => router.back()}>Annuler</Button>
      </div>
    </form>
  )
}
