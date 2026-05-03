'use client'

import { useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { ChevronDown, Loader2 } from 'lucide-react'
import { setFactureStatus } from '@/app/actions/factures'
import { toast } from 'sonner'

const NEXT: Record<string, Array<{ label: string; status: 'envoyee' | 'payee' | 'en_retard' | 'annulee' | 'brouillon' }>> = {
  brouillon: [{ label: 'Marquer envoyée', status: 'envoyee' }],
  envoyee: [
    { label: 'Marquer payée', status: 'payee' },
    { label: 'Marquer en retard', status: 'en_retard' },
    { label: 'Annuler', status: 'annulee' },
  ],
  en_retard: [{ label: 'Marquer payée', status: 'payee' }, { label: 'Annuler', status: 'annulee' }],
  payee: [{ label: 'Repasser brouillon', status: 'brouillon' }],
  annulee: [{ label: 'Repasser brouillon', status: 'brouillon' }],
}

export function FactureActions({ factureId, status }: { factureId: string; status: string }) {
  const router = useRouter()
  const [pending, start] = useTransition()
  function change(s: 'envoyee' | 'payee' | 'en_retard' | 'annulee' | 'brouillon') {
    start(async () => {
      const r = await setFactureStatus(factureId, s)
      if (!r.ok) toast.error(r.error)
      else toast.success(`Facture : ${s}`)
      router.refresh()
    })
  }
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button className="bg-[#003A70] hover:bg-[#003A70]/90" disabled={pending}>
          {pending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
          Actions <ChevronDown className="h-4 w-4 ml-2" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {NEXT[status]?.map((n) => (
          <DropdownMenuItem key={n.status} onClick={() => change(n.status)}>{n.label}</DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
