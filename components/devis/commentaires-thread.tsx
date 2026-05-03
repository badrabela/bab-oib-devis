'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { MessageCircle, Send, Loader2 } from 'lucide-react'
import { addCommentaire } from '@/app/actions/workflow'
import { toast } from 'sonner'

interface Commentaire {
  id: string
  auteur: string
  role: string
  type: string
  texte: string
  createdAt: string | Date
}

const TYPE_BADGE: Record<string, { label: string; cls: string }> = {
  note:       { label: 'Note',       cls: 'bg-slate-100 text-slate-700' },
  question:   { label: 'Question',   cls: 'bg-orange-100 text-orange-800' },
  reponse:    { label: 'Réponse',    cls: 'bg-blue-100 text-blue-800' },
  validation: { label: 'Validation', cls: 'bg-green-100 text-green-700' },
  refus:      { label: 'Refus',      cls: 'bg-red-100 text-red-700' },
}

export function CommentairesThread({
  rapportId,
  devisId,
  initial,
  defaultRole = 'bureau',
}: {
  rapportId?: string
  devisId?: string
  initial: Commentaire[]
  defaultRole?: 'bureau' | 'terrain'
}) {
  const router = useRouter()
  const [pending, start] = useTransition()
  const [texte, setTexte] = useState('')
  const [type, setType] = useState<'note' | 'question' | 'reponse' | 'validation' | 'refus'>('note')
  const [role, setRole] = useState<'bureau' | 'terrain'>(defaultRole)

  function submit() {
    if (!texte.trim()) return
    start(async () => {
      const r = await addCommentaire({
        rapportId, devisId, texte,
        auteur: role === 'bureau' ? 'Badr' : 'Oussama',
        role, type,
      })
      if (!r.ok) { toast.error(r.error); return }
      setTexte('')
      router.refresh()
    })
  }

  return (
    <Card className="border-0 shadow-sm">
      <CardHeader>
        <CardTitle className="text-lg flex items-center gap-2">
          <MessageCircle className="h-4 w-4 text-[#003A70]" />
          Échange bureau/terrain
          <Badge variant="outline" className="text-xs">{initial.length}</Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {initial.length === 0 && (
          <p className="text-sm text-muted-foreground text-center py-4">
            Aucun message. Pose une question au terrain ou laisse une note interne.
          </p>
        )}
        {initial.map((c) => {
          const tb = TYPE_BADGE[c.type] || TYPE_BADGE.note
          const isBureau = c.role === 'bureau'
          return (
            <div key={c.id} className={`flex gap-2 ${isBureau ? 'justify-end' : ''}`}>
              <div className={`max-w-[80%] rounded-lg p-3 ${isBureau ? 'bg-[#003A70]/5 border border-[#003A70]/20' : 'bg-amber-50 border border-amber-200'}`}>
                <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1">
                  <span className="font-medium">{c.auteur}</span>
                  <span>·</span>
                  <span className="capitalize">{c.role}</span>
                  <Badge variant="outline" className={`${tb.cls} text-[10px] py-0`}>{tb.label}</Badge>
                  <span className="ml-auto text-[10px]">{new Date(c.createdAt).toLocaleString('fr-FR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}</span>
                </div>
                <p className="text-sm whitespace-pre-wrap">{c.texte}</p>
              </div>
            </div>
          )
        })}

        {/* Saisie */}
        <div className="border-t pt-3 space-y-2">
          <div className="flex gap-2">
            <Select value={role} onValueChange={(v) => setRole(v as 'bureau' | 'terrain')}>
              <SelectTrigger className="w-32"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="bureau">Bureau (Badr)</SelectItem>
                <SelectItem value="terrain">Terrain (Oussama)</SelectItem>
              </SelectContent>
            </Select>
            <Select value={type} onValueChange={(v) => setType(v as never)}>
              <SelectTrigger className="w-32"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="note">Note</SelectItem>
                <SelectItem value="question">Question terrain</SelectItem>
                <SelectItem value="reponse">Réponse</SelectItem>
                <SelectItem value="validation">Validation</SelectItem>
                <SelectItem value="refus">Refus</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <Textarea
            rows={2}
            placeholder="Ton message…"
            value={texte}
            onChange={(e) => setTexte(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); submit() } }}
          />
          <div className="flex justify-end">
            <Button onClick={submit} disabled={pending || !texte.trim()} className="bg-[#003A70] hover:bg-[#003A70]/90">
              {pending ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Send className="h-4 w-4 mr-2" />}
              Envoyer
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
