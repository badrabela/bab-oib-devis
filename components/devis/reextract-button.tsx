'use client'

import { useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Loader2, Sparkles } from 'lucide-react'
import { reExtractRapport } from '@/app/actions/rapports'
import { toast } from 'sonner'

export function ReextractButton({ rapportId }: { rapportId: string }) {
  const router = useRouter()
  const [pending, start] = useTransition()
  return (
    <Button
      variant="outline"
      disabled={pending}
      onClick={() => start(async () => {
        const r = await reExtractRapport(rapportId)
        if (!r.ok) toast.error(r.error)
        else toast.success('Extraction relancée')
        router.refresh()
      })}
    >
      {pending ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Sparkles className="h-4 w-4 mr-2" />}
      Re-extraire
    </Button>
  )
}
