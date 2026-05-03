import Link from 'next/link'
import { Card, CardContent } from '@/components/ui/card'
import { FileText, AlertTriangle, Receipt, Send, Clock, RefreshCw, MessageCircle } from 'lucide-react'

export interface CockpitItem {
  href: string
  icon: 'rapport' | 'attention' | 'facture' | 'envoi' | 'attente' | 'relance' | 'message'
  count: number
  label: string
  sublabel?: string
  tone: 'red' | 'orange' | 'amber' | 'blue' | 'green' | 'slate'
}

const ICONS = {
  rapport: FileText,
  attention: AlertTriangle,
  facture: Receipt,
  envoi: Send,
  attente: Clock,
  relance: RefreshCw,
  message: MessageCircle,
}

const TONES = {
  red:    { bg: 'bg-red-50',    border: 'border-red-200',    text: 'text-red-700',    icon: 'bg-red-500' },
  orange: { bg: 'bg-orange-50', border: 'border-orange-200', text: 'text-orange-700', icon: 'bg-orange-500' },
  amber:  { bg: 'bg-amber-50',  border: 'border-amber-200',  text: 'text-amber-700',  icon: 'bg-amber-500' },
  blue:   { bg: 'bg-blue-50',   border: 'border-blue-200',   text: 'text-blue-700',   icon: 'bg-blue-500' },
  green:  { bg: 'bg-green-50',  border: 'border-green-200',  text: 'text-green-700',  icon: 'bg-green-500' },
  slate:  { bg: 'bg-slate-50',  border: 'border-slate-200',  text: 'text-slate-700',  icon: 'bg-slate-500' },
}

export function Cockpit({ items, totalUrgent }: { items: CockpitItem[]; totalUrgent: number }) {
  if (items.length === 0) {
    return (
      <Card className="border-0 shadow-sm bg-gradient-to-br from-green-50 to-blue-50">
        <CardContent className="p-6 text-center">
          <p className="text-2xl mb-2">🎉</p>
          <p className="text-lg font-semibold text-foreground">Tout est à jour</p>
          <p className="text-sm text-muted-foreground">Pas de dossier urgent à traiter pour l&apos;instant.</p>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className="border-0 shadow-sm">
      <CardContent className="p-4">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h3 className="text-base font-bold flex items-center gap-2">
              <span className="text-lg">🎯</span> À faire maintenant
            </h3>
            <p className="text-xs text-muted-foreground">{totalUrgent} action(s) prioritaire(s)</p>
          </div>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-2">
          {items.map((it, i) => {
            const t = TONES[it.tone]
            const Icon = ICONS[it.icon]
            return (
              <Link
                key={i}
                href={it.href}
                className={`block ${t.bg} ${t.border} border rounded-lg p-3 hover:opacity-80 transition-opacity`}
              >
                <div className="flex items-center gap-2 mb-1">
                  <div className={`flex items-center justify-center w-7 h-7 rounded-md ${t.icon}`}>
                    <Icon className="h-3.5 w-3.5 text-white" />
                  </div>
                  <span className={`text-2xl font-bold ${t.text}`}>{it.count}</span>
                </div>
                <p className={`text-xs font-medium ${t.text}`}>{it.label}</p>
                {it.sublabel && <p className="text-[10px] text-muted-foreground mt-0.5">{it.sublabel}</p>}
              </Link>
            )
          })}
        </div>
      </CardContent>
    </Card>
  )
}
