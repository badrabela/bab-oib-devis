'use client'

import { useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuLabel, DropdownMenuSeparator } from '@/components/ui/dropdown-menu'
import { ChevronDown, Loader2 } from 'lucide-react'
import { WORKFLOW, NEXT_STATUSES, WORKFLOW_STATUSES, type WorkflowStatus } from '@/lib/workflow'
import { setRapportWorkflow } from '@/app/actions/workflow'
import { toast } from 'sonner'

export function WorkflowBadge({ status, readonly = false }: { status: WorkflowStatus; readonly?: boolean }) {
  const meta = WORKFLOW[status] || WORKFLOW.rapport_recu
  return (
    <Badge variant="outline" className={`${meta.cls} font-medium`}>
      <span className="mr-1">{meta.emoji}</span>
      {meta.label}
      {!readonly}
    </Badge>
  )
}

export function WorkflowSelector({ rapportId, current }: { rapportId: string; current: WorkflowStatus }) {
  const router = useRouter()
  const [pending, start] = useTransition()
  const meta = WORKFLOW[current] || WORKFLOW.rapport_recu
  const next = NEXT_STATUSES[current] || []

  function set(s: WorkflowStatus) {
    start(async () => {
      const r = await setRapportWorkflow(rapportId, s)
      if (!r.ok) toast.error(r.error)
      else toast.success(`Statut : ${WORKFLOW[s].label}`)
      router.refresh()
    })
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" disabled={pending} className={`${meta.cls} border-0 font-medium hover:opacity-80`}>
          {pending ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <span className="mr-2">{meta.emoji}</span>}
          {meta.label}
          <ChevronDown className="h-4 w-4 ml-2" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        <DropdownMenuLabel className="text-xs text-muted-foreground">Suite logique</DropdownMenuLabel>
        {next.map((s) => {
          const m = WORKFLOW[s]
          return (
            <DropdownMenuItem key={s} onClick={() => set(s)}>
              <span className="mr-2">{m.emoji}</span>
              <span className="flex-1">{m.label}</span>
            </DropdownMenuItem>
          )
        })}
        {next.length > 0 && <DropdownMenuSeparator />}
        <DropdownMenuLabel className="text-xs text-muted-foreground">Tous les statuts</DropdownMenuLabel>
        {WORKFLOW_STATUSES.filter((s) => s !== current && !next.includes(s)).map((s) => {
          const m = WORKFLOW[s]
          return (
            <DropdownMenuItem key={s} onClick={() => set(s)} className="text-muted-foreground">
              <span className="mr-2">{m.emoji}</span>
              <span className="flex-1 text-xs">{m.label}</span>
            </DropdownMenuItem>
          )
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
