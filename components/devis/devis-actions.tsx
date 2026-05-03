'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { ChevronDown, Loader2 } from 'lucide-react'
import { setDevisStatus, deleteDevis } from '@/app/actions/devis'
import { createAcompteFromDevis, createSoldeFromDevis } from '@/app/actions/factures'
import { toast } from 'sonner'

const NEXT: Record<string, Array<{ label: string; status: 'envoye' | 'signe' | 'refuse' | 'expire' | 'brouillon' }>> = {
  brouillon: [{ label: 'Marquer envoyé', status: 'envoye' }],
  envoye: [
    { label: 'Marquer signé', status: 'signe' },
    { label: 'Marquer refusé', status: 'refuse' },
  ],
  signe: [{ label: 'Repasser en brouillon', status: 'brouillon' }],
  refuse: [{ label: 'Repasser en brouillon', status: 'brouillon' }],
  expire: [{ label: 'Repasser en brouillon', status: 'brouillon' }],
}

export function DevisActions({ devisId, status }: { devisId: string; status: string }) {
  const router = useRouter()
  const [pending, start] = useTransition()
  const [busy, setBusy] = useState(false)

  function changeStatus(s: 'envoye' | 'signe' | 'refuse' | 'expire' | 'brouillon') {
    start(async () => {
      const r = await setDevisStatus(devisId, s)
      if (!r.ok) toast.error(r.error)
      else toast.success(`Devis : ${s}`)
      router.refresh()
    })
  }

  async function genererAcompte() {
    setBusy(true)
    const r = await createAcompteFromDevis(devisId)
    setBusy(false)
    if (!r.ok) { toast.error(r.error); return }
    toast.success(`Facture ${r.data.numero} créée`)
    router.push(`/factures/${r.data.id}`)
  }

  async function genererSolde() {
    setBusy(true)
    const r = await createSoldeFromDevis(devisId)
    setBusy(false)
    if (!r.ok) { toast.error(r.error); return }
    toast.success(`Facture ${r.data.numero} créée`)
    router.push(`/factures/${r.data.id}`)
  }

  async function onDelete() {
    if (!confirm('Supprimer ce devis ?')) return
    const r = await deleteDevis(devisId)
    if (!r.ok) { toast.error(r.error); return }
    toast.success('Devis supprimé')
    router.push('/devis')
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button className="bg-[#003A70] hover:bg-[#003A70]/90" disabled={pending || busy}>
          {pending || busy ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : null}
          Actions <ChevronDown className="h-4 w-4 ml-2" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {NEXT[status]?.map((n) => (
          <DropdownMenuItem key={n.status} onClick={() => changeStatus(n.status)}>{n.label}</DropdownMenuItem>
        ))}
        {status === 'signe' && (
          <>
            <DropdownMenuItem onClick={genererAcompte}>Générer facture d&apos;acompte</DropdownMenuItem>
            <DropdownMenuItem onClick={genererSolde}>Générer facture de solde</DropdownMenuItem>
          </>
        )}
        <DropdownMenuItem className="text-destructive" onClick={onDelete}>Supprimer</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
