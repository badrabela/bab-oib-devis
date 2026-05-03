'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Copy, Download, Loader2, Sparkles, ExternalLink, Check } from 'lucide-react'
import { pasteExtraction } from '@/app/actions/extraction-paste'
import { toast } from 'sonner'

interface Props {
  rapportId: string
  filename: string
  prompt: string
  hasOpenAI: boolean
}

export function PasteExtractionCard({ rapportId, filename, prompt, hasOpenAI }: Props) {
  const router = useRouter()
  const [open, setOpen] = useState(!hasOpenAI)
  const [json, setJson] = useState('')
  const [pending, start] = useTransition()
  const [copied, setCopied] = useState(false)

  function copyPrompt() {
    navigator.clipboard.writeText(prompt).then(() => {
      setCopied(true)
      toast.success('Prompt copié — colle-le dans Claude.ai avec le PDF en pièce jointe')
      setTimeout(() => setCopied(false), 2500)
    })
  }

  function submit() {
    if (!json.trim()) { toast.error('Colle d\'abord le JSON renvoyé par Claude'); return }
    start(async () => {
      const r = await pasteExtraction(rapportId, json)
      if (!r.ok) { toast.error(r.error); return }
      toast.success('Extraction appliquée — devis pré-rempli prêt')
      router.push(`/devis/nouveau?rapportId=${rapportId}&fromPaste=1`)
    })
  }

  if (!open) {
    return (
      <Card className="border-0 shadow-sm bg-amber-50">
        <CardContent className="p-4 flex items-center justify-between">
          <div className="text-sm">
            <span className="font-medium">Extraction IA non branchée</span>
            <span className="text-muted-foreground"> · utilise un agent externe (Claude.ai / Comet)</span>
          </div>
          <Button size="sm" variant="outline" onClick={() => setOpen(true)}>
            <Sparkles className="h-4 w-4 mr-2" />Extraire avec Claude.ai
          </Button>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className="border-0 shadow-sm">
      <CardHeader>
        <CardTitle className="text-lg flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-[#00A86B]" /> Extraction via agent externe
        </CardTitle>
        <p className="text-xs text-muted-foreground">
          3 étapes : (1) télécharge le PDF · (2) ouvre Claude.ai et colle le prompt + attache le PDF · (3) colle ici le JSON renvoyé.
        </p>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Étape 1 — Télécharger PDF */}
        <div className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
          <div>
            <p className="text-sm font-medium">1. Télécharge le rapport</p>
            <p className="text-xs text-muted-foreground">{filename}</p>
          </div>
          <Button asChild size="sm" variant="outline">
            <Link href={`/api/rapports/${rapportId}/file`} target="_blank" download={filename}>
              <Download className="h-4 w-4 mr-2" />Télécharger
            </Link>
          </Button>
        </div>

        {/* Étape 2 — Copier le prompt + ouvrir Claude */}
        <div className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
          <div>
            <p className="text-sm font-medium">2. Copie le prompt et ouvre Claude.ai</p>
            <p className="text-xs text-muted-foreground">Colle le prompt dans Claude, attache le PDF, envoie. Tu auras un JSON en réponse.</p>
          </div>
          <div className="flex gap-2">
            <Button size="sm" variant="outline" onClick={copyPrompt}>
              {copied ? <Check className="h-4 w-4 mr-2" /> : <Copy className="h-4 w-4 mr-2" />}
              {copied ? 'Copié' : 'Copier le prompt'}
            </Button>
            <Button asChild size="sm" variant="outline">
              <a href="https://claude.ai/new" target="_blank" rel="noopener noreferrer">
                <ExternalLink className="h-4 w-4 mr-2" />Claude.ai
              </a>
            </Button>
          </div>
        </div>

        {/* Étape 3 — Coller le JSON */}
        <div className="space-y-2">
          <p className="text-sm font-medium">3. Colle ici le JSON renvoyé par Claude</p>
          <Textarea
            rows={8}
            value={json}
            onChange={(e) => setJson(e.target.value)}
            placeholder={`{\n  "type": "SPANC",\n  "client": { "nom": "..." },\n  ...\n}`}
            className="font-mono text-xs"
          />
          <div className="flex gap-2">
            <Button onClick={submit} disabled={pending} className="bg-[#003A70] hover:bg-[#003A70]/90">
              {pending ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Sparkles className="h-4 w-4 mr-2" />}
              Appliquer & créer le devis
            </Button>
            <Button variant="ghost" onClick={() => { setJson(''); setOpen(false) }}>Annuler</Button>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
