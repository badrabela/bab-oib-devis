'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { RefreshCw, ExternalLink } from 'lucide-react'
import Link from 'next/link'

/**
 * Preview PDF live à droite du formulaire devis.
 * Cache-busting via timestamp pour forcer le reload après chaque modification.
 */
export function DevisPdfPreview({ devisId }: { devisId: string }) {
  const router = useRouter()
  const [v, setV] = useState(() => Date.now())

  // Refresh la preview chaque fois que la page elle-même est rafraîchie
  // (router.refresh() après une server action) → on remet à jour v.
  useEffect(() => {
    setV(Date.now())
  }, [router])

  return (
    <Card className="border-0 shadow-sm overflow-hidden h-[calc(100vh-140px)] sticky top-4">
      <div className="flex items-center justify-between p-2 border-b bg-muted/30">
        <p className="text-xs text-muted-foreground px-2">Aperçu PDF (live)</p>
        <div className="flex gap-1">
          <Button size="sm" variant="ghost" onClick={() => setV(Date.now())} title="Recharger">
            <RefreshCw className="h-3.5 w-3.5" />
          </Button>
          <Button size="sm" variant="ghost" asChild title="Ouvrir dans un onglet">
            <Link href={`/api/devis/${devisId}/pdf`} target="_blank"><ExternalLink className="h-3.5 w-3.5" /></Link>
          </Button>
        </div>
      </div>
      <iframe
        key={v}
        src={`/api/devis/${devisId}/pdf?v=${v}`}
        className="w-full h-full"
        title="Aperçu du devis"
      />
    </Card>
  )
}
