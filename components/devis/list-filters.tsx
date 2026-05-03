'use client'

import { useRouter, useSearchParams, usePathname } from 'next/navigation'
import { useState, useEffect } from 'react'
import { Input } from '@/components/ui/input'
import { Search } from 'lucide-react'
import { useAppStore } from '@/lib/store'

/**
 * Met à jour ?company=… dans l'URL quand le switcher OIB/BAB change.
 * Met à jour ?q=… au fur et à mesure de la saisie (avec debounce).
 */
export function ListFilters({ placeholder = 'Rechercher…' }: { placeholder?: string }) {
  const { currentCompany } = useAppStore()
  const router = useRouter()
  const pathname = usePathname()
  const sp = useSearchParams()
  const [q, setQ] = useState(sp.get('q') || '')

  // Sync sidebar -> URL
  useEffect(() => {
    const params = new URLSearchParams(sp.toString())
    if (params.get('company') !== currentCompany) {
      params.set('company', currentCompany)
      router.replace(`${pathname}?${params.toString()}`)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentCompany])

  // Debounce search
  useEffect(() => {
    const id = setTimeout(() => {
      const params = new URLSearchParams(sp.toString())
      if (q) params.set('q', q)
      else params.delete('q')
      router.replace(`${pathname}?${params.toString()}`)
    }, 250)
    return () => clearTimeout(id)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q])

  return (
    <div className="relative max-w-md">
      <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
      <Input className="pl-9 bg-white" placeholder={placeholder} value={q} onChange={(e) => setQ(e.target.value)} />
    </div>
  )
}
