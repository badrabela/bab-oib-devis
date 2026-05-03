'use client'

import { Card, CardContent } from '@/components/ui/card'
import { FileText, Euro, AlertCircle, Clock } from 'lucide-react'

interface KPIData {
  devisCeMois: number
  deltaDevis: number | null
  caEncaisse: number
  soldeAttendu: number
  rapportsAttente: number
}

const fmtEUR = (n: number) => new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(n)

export function KPICards({ data }: { data: KPIData }) {
  const kpis: Array<{ label: string; value: string | number; sub?: string; color: string; Icon: React.ElementType }> = [
    { label: 'Devis ce mois', value: data.devisCeMois, sub: data.deltaDevis === null ? '' : `${data.deltaDevis >= 0 ? '↗' : '↘'} ${Math.abs(data.deltaDevis)}% vs mois dernier`, color: '#003A70', Icon: FileText },
    { label: 'CA encaissé', value: fmtEUR(data.caEncaisse), color: '#00A86B', Icon: Euro },
    { label: 'Solde dû', value: fmtEUR(data.soldeAttendu), color: '#E63900', Icon: AlertCircle },
    { label: 'À traiter', value: data.rapportsAttente, sub: 'rapports en attente', color: '#1A1A2E', Icon: Clock },
  ]

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
      {kpis.map((k, i) => (
        <Card key={i} className="border-0 shadow-sm" style={{ background: `linear-gradient(135deg, ${k.color}15 0%, ${k.color}05 100%)` }}>
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-2">
              <div className="flex items-center justify-center w-10 h-10 rounded-xl" style={{ backgroundColor: k.color }}>
                <k.Icon className="h-5 w-5 text-white" />
              </div>
              <span className="text-sm font-medium text-muted-foreground">{k.label}</span>
            </div>
            <div className="text-2xl font-bold">{k.value}</div>
            {k.sub && <p className="text-xs mt-1 text-muted-foreground">{k.sub}</p>}
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
