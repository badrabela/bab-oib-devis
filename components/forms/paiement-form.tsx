'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { PAIEMENT_METHODES, type PaiementMethode } from '@/lib/types'
import { recordPaiement } from '@/app/actions/paiements'
import { toast } from 'sonner'

export function PaiementForm({ factureId, resteSuggere }: { factureId: string; resteSuggere: number }) {
  const router = useRouter()
  const [montant, setMontant] = useState(resteSuggere)
  const [methode, setMethode] = useState<PaiementMethode>('virement')
  const [date, setDate] = useState(new Date().toISOString().substring(0, 10))
  const [busy, setBusy] = useState(false)

  async function submit() {
    setBusy(true)
    const r = await recordPaiement({ factureId, montant, methode, recuLe: new Date(date), notes: '' })
    setBusy(false)
    if (!r.ok) { toast.error(r.error); return }
    toast.success('Paiement enregistré')
    router.refresh()
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
      <div>
        <Label>Montant (€)</Label>
        <Input type="number" step="0.01" value={montant} onChange={(e) => setMontant(Number(e.target.value))} />
      </div>
      <div>
        <Label>Méthode</Label>
        <Select value={methode} onValueChange={(v) => setMethode(v as PaiementMethode)}>
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent>{PAIEMENT_METHODES.map((m) => <SelectItem key={m} value={m}>{m}</SelectItem>)}</SelectContent>
        </Select>
      </div>
      <div>
        <Label>Date</Label>
        <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
      </div>
      <Button onClick={submit} disabled={busy} className="bg-[#00A86B] hover:bg-[#00A86B]/90">
        {busy ? 'Enregistrement…' : 'Enregistrer'}
      </Button>
    </div>
  )
}
