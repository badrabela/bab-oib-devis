'use client'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { FileText, Receipt, RefreshCw, UserPlus, CreditCard, ChevronRight } from 'lucide-react'
import Link from 'next/link'

const actions = [
  { label: 'Créer un devis vierge', icon: FileText, href: '/devis/nouveau' },
  { label: 'Créer une facture', icon: Receipt, href: '/factures/nouveau' },
  { label: 'Relancer un client', icon: RefreshCw, href: '/clients' },
  { label: 'Ajouter un client', icon: UserPlus, href: '/clients/nouveau' },
  { label: 'Voir les paiements', icon: CreditCard, href: '/paiements' },
]

export function QuickActions() {
  return (
    <Card className="border-0 shadow-sm">
      <CardHeader className="pb-2">
        <CardTitle className="text-lg font-semibold">Actions rapides</CardTitle>
      </CardHeader>
      <CardContent className="space-y-1">
        {actions.map((action) => (
          <Link
            key={action.label}
            href={action.href}
            className="flex items-center justify-between p-3 rounded-lg hover:bg-muted transition-colors group"
          >
            <div className="flex items-center gap-3">
              <action.icon className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm font-medium text-foreground">
                {action.label}
              </span>
            </div>
            <ChevronRight className="h-4 w-4 text-muted-foreground group-hover:text-foreground transition-colors" />
          </Link>
        ))}
      </CardContent>
    </Card>
  )
}
