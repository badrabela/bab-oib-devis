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
import { ZClientInput, type ClientInput, COMPANIES, CLIENT_TYPES } from '@/lib/types'
import { createClient, updateClient } from '@/app/actions/clients'
import { toast } from 'sonner'

interface Props {
  defaultValues?: Partial<ClientInput>
  clientId?: string
}

export function ClientForm({ defaultValues, clientId }: Props) {
  const router = useRouter()
  const [submitting, setSubmitting] = useState(false)
  const form = useForm<ClientInput>({
    resolver: zodResolver(ZClientInput),
    defaultValues: {
      company: 'OIB',
      type: 'particulier',
      nom: '', email: '', telephone: '',
      adresse: '', codePostal: '', ville: '', siren: '', notes: '',
      ...defaultValues,
    },
  })

  async function onSubmit(values: ClientInput) {
    setSubmitting(true)
    const res = clientId ? await updateClient(clientId, values) : await createClient(values)
    setSubmitting(false)
    if (!res.ok) {
      toast.error(res.error)
      return
    }
    toast.success(clientId ? 'Client mis à jour' : 'Client créé')
    router.push('/clients')
    router.refresh()
  }

  return (
    <Card className="border-0 shadow-sm">
      <CardContent className="p-6">
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label>Société</Label>
              <Select value={form.watch('company')} onValueChange={(v) => form.setValue('company', v as 'OIB' | 'BAB')}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {COMPANIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Type</Label>
              <Select value={form.watch('type')} onValueChange={(v) => form.setValue('type', v as ClientInput['type'])}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {CLIENT_TYPES.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="md:col-span-2">
              <Label>Nom / Raison sociale *</Label>
              <Input {...form.register('nom')} />
              {form.formState.errors.nom && <p className="text-xs text-destructive mt-1">{form.formState.errors.nom.message}</p>}
            </div>
            <div>
              <Label>Email</Label>
              <Input type="email" {...form.register('email')} />
            </div>
            <div>
              <Label>Téléphone</Label>
              <Input {...form.register('telephone')} />
            </div>
            <div className="md:col-span-2">
              <Label>Adresse</Label>
              <Input {...form.register('adresse')} />
            </div>
            <div>
              <Label>Code postal</Label>
              <Input {...form.register('codePostal')} />
            </div>
            <div>
              <Label>Ville</Label>
              <Input {...form.register('ville')} />
            </div>
            <div>
              <Label>SIREN (si pro)</Label>
              <Input {...form.register('siren')} />
            </div>
            <div className="md:col-span-2">
              <Label>Notes</Label>
              <Textarea rows={3} {...form.register('notes')} />
            </div>
          </div>

          <div className="flex gap-3">
            <Button type="submit" disabled={submitting} className="bg-[#003A70] hover:bg-[#003A70]/90">
              {submitting ? 'Enregistrement…' : clientId ? 'Mettre à jour' : 'Créer le client'}
            </Button>
            <Button type="button" variant="outline" onClick={() => router.back()}>Annuler</Button>
          </div>
        </form>
      </CardContent>
    </Card>
  )
}
