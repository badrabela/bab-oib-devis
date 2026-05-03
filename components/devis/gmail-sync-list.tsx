'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Checkbox } from '@/components/ui/checkbox'
import { Loader2, Download, Paperclip, CheckCircle2 } from 'lucide-react'
import { useAppStore } from '@/lib/store'
import { importBatch } from '@/app/actions/gmail-import'
import { toast } from 'sonner'
import type { GmailMessageSummary } from '@/lib/gmail'

interface SerializedMessage extends Omit<GmailMessageSummary, 'date'> {
  date: string
}

export function GmailSyncList({ messages }: { messages: GmailMessageSummary[] }) {
  const router = useRouter()
  const { currentCompany } = useAppStore()
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [pending, start] = useTransition()

  const importable = messages.filter((m) => !m.alreadyImported && m.attachments.length > 0)

  function toggle(id: string) {
    setSelected((prev) => {
      const n = new Set(prev)
      if (n.has(id)) n.delete(id)
      else n.add(id)
      return n
    })
  }

  function selectAll() {
    setSelected(new Set(importable.map((m) => m.id)))
  }

  function importSelected() {
    if (selected.size === 0) { toast.error('Sélectionne au moins un email'); return }
    const toImport = messages.filter((m) => selected.has(m.id))
    // Pour chaque email, on importe la 1ère PJ PDF (ou la 1ère tout court)
    const batch = toImport.flatMap((m) => {
      const att = m.attachments.find((a) => a.mimeType === 'application/pdf') || m.attachments[0]
      if (!att) return []
      return [{
        messageId: m.id,
        attachmentId: att.id,
        filename: att.filename,
        mimeType: att.mimeType,
        fromName: m.fromName,
        fromEmail: m.fromEmail,
        subject: m.subject,
        receivedAt: m.date,
        company: currentCompany,
      }]
    })
    start(async () => {
      const r = await importBatch(batch)
      if (r.ok > 0) toast.success(`${r.ok} email(s) importé(s) — extraction IA en cours`)
      if (r.ko > 0) toast.error(`${r.ko} échec(s) : ${r.errors.slice(0, 2).join(' · ')}`)
      setSelected(new Set())
      router.refresh()
    })
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div className="text-sm text-muted-foreground">
          {selected.size > 0
            ? <><strong>{selected.size}</strong> email(s) sélectionné(s)</>
            : `${importable.length} email(s) importable(s) — société ${currentCompany}`
          }
        </div>
        <div className="flex gap-2">
          <Button size="sm" variant="ghost" onClick={selectAll} disabled={importable.length === 0}>
            Tout sélectionner
          </Button>
          <Button
            size="sm"
            onClick={importSelected}
            disabled={selected.size === 0 || pending}
            className="bg-[#003A70] hover:bg-[#003A70]/90"
          >
            {pending ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Download className="h-4 w-4 mr-2" />}
            Importer {selected.size > 0 ? `(${selected.size})` : ''}
          </Button>
        </div>
      </div>

      <div className="space-y-2">
        {messages.length === 0 && (
          <p className="text-sm text-muted-foreground text-center py-8">
            Aucun email avec pièce jointe sur les 30 derniers jours.
          </p>
        )}
        {messages.map((m) => {
          const checked = selected.has(m.id)
          return (
            <div
              key={m.id}
              className={`flex items-start gap-3 p-3 rounded-lg border transition-colors ${
                m.alreadyImported ? 'bg-green-50 border-green-200' :
                checked ? 'bg-[#003A70]/5 border-[#003A70]/30' : 'bg-muted/30 hover:bg-muted/50'
              }`}
            >
              <Checkbox
                checked={checked}
                onCheckedChange={() => toggle(m.id)}
                disabled={m.alreadyImported}
                className="mt-1"
              />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <p className="text-sm font-medium truncate">{m.subject}</p>
                  {m.alreadyImported && (
                    <Badge variant="outline" className="bg-green-100 text-green-700 border-0 text-[10px]">
                      <CheckCircle2 className="h-3 w-3 mr-1" />Déjà importé
                    </Badge>
                  )}
                </div>
                <p className="text-xs text-muted-foreground">
                  De {m.fromName} <code className="text-[10px]">&lt;{m.fromEmail}&gt;</code>
                  {' · '}{new Date(m.date).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' })}
                </p>
                {m.snippet && <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{m.snippet}</p>}
                {m.attachments.length > 0 && (
                  <div className="mt-1 flex flex-wrap gap-1">
                    {m.attachments.map((a, i) => (
                      <Badge key={i} variant="outline" className="text-[10px] py-0">
                        <Paperclip className="h-3 w-3 mr-1" />{a.filename} ({Math.round(a.size / 1024)} ko)
                      </Badge>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
