'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { ZFactureInput, type FactureInput, COMPANIES, FACTURE_TYPES } from '@/lib/types'
import { createFacture } from '@/app/actions/factures'
import { toast } from 'sonner'

interface ClientOption { id: string; nom: string; company: string }

export function FactureForm({ clients, defaultValues }: { clients: ClientOption[]; defaultValues?: Partial<FactureInput> }) {
  const router = useRouter()
  const [submitting, setSubmitting] = useState(false)
  const form = useForm<FactureInput>({
    resolver: zodResolver(ZFactureInput),
    defaultValues: {
      company: 'OIB', clientId: '', devisId: null,
      type: 'totale', montantHT: 0, tauxTVA: 20,
      echeanceLe: null, notes: '',
      ...defaultValues,
    },
  })
  const company = form.watch('company')
  const filteredClients = clients.filter((c) => c.company === company)

  async function onSubmit(values: FactureInput) {
    setSubmitting(true)
    const res = await createFacture(values)
    setSubmitting(false)
    if (!res.ok) { toast.error(res.error); return }
    toast.success(`Facture ${res.data.numero} créée`)
    router.push(`/factures/${res.data.id}`)
  }

  return (
    <Card className="border-0 shadow-sm">
      <CardContent className="p-6">
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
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
                <SelectTrigger><SelectValue placeholder="Sélectionner…" /></SelectTrigger>
                <SelectContent>
                  {filteredClients.map((c) => <SelectItem key={c.id} value={c.id}>{c.nom}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Type</Label>
              <Select value={form.watch('type')} onValueChange={(v) => form.setValue('type', v as FactureInput['type'])}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{FACTURE_TYPES.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div>
              <Label>Montant HT (€)</Label>
              <Input type="number" step="0.01" {...form.register('montantHT')} />
            </div>
            <div>
              <Label>TVA (%)</Label>
              <Input type="number" step="0.1" {...form.register('tauxTVA')} />
            </div>
            <div className="md:col-span-3">
              <Label>Notes</Label>
              <Textarea rows={2} {...form.register('notes')} />
            </div>
          </div>
          <div className="flex gap-3">
            <Button type="submit" disabled={submitting} className="bg-[#003A70] hover:bg-[#003A70]/90">
              {submitting ? 'Création…' : 'Créer la facture'}
            </Button>
            <Button type="button" variant="outline" onClick={() => router.back()}>Annuler</Button>
          </div>
        </form>
      </CardContent>
    </Card>
  )
}
