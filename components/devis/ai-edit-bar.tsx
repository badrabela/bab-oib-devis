'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Sparkles, Loader2, ArrowUp } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { aiEditDevis } from '@/app/actions/ai-edit-devis'
import { toast } from 'sonner'

const SUGGESTIONS = [
  'Mets toutes les lignes "à confirmer" à des prix moyens marché',
  'Applique 5% de remise sur la dernière ligne',
  'Ajoute une ligne "Évacuation des déblais" à 250€ forfait',
  "Passe la TVA à 20% (client pro)",
  'Acompte à 30%',
]

export function AiEditBar({ devisId, onChanged }: { devisId: string; onChanged?: () => void }) {
  const router = useRouter()
  const [text, setText] = useState('')
  const [pending, start] = useTransition()

  function submit(instruction?: string) {
    const ins = (instruction ?? text).trim()
    if (!ins) return
    start(async () => {
      const r = await aiEditDevis(devisId, ins)
      if (!r.ok) { toast.error(r.error); return }
      toast.success(r.data.message)
      setText('')
      router.refresh()
      onChanged?.()
    })
  }

  return (
    <div className="space-y-2">
      <div className="relative">
        <Sparkles className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#00A86B]" />
        <Input
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); submit() } }}
          placeholder='Modifier le devis avec l&apos;IA — ex: "ajoute une ligne curage à 350€"'
          disabled={pending}
          className="pl-10 pr-12 h-11 bg-white border-[#003A70]/30 focus-visible:ring-[#003A70]"
        />
        <Button
          size="icon"
          onClick={() => submit()}
          disabled={pending || !text.trim()}
          className="absolute right-1 top-1/2 -translate-y-1/2 h-9 w-9 bg-[#003A70] hover:bg-[#003A70]/90"
        >
          {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowUp className="h-4 w-4" />}
        </Button>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {SUGGESTIONS.map((s, i) => (
          <button
            key={i}
            onClick={() => submit(s)}
            disabled={pending}
            className="text-xs px-2 py-1 rounded-full border border-[#003A70]/20 text-[#003A70] hover:bg-[#003A70]/5 disabled:opacity-50"
          >
            {s}
          </button>
        ))}
      </div>
    </div>
  )
}
