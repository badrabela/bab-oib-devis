'use client'

import Link from 'next/link'
import { useAppStore, type Company } from '@/lib/store'
import { Home, Monitor } from 'lucide-react'
import { cn } from '@/lib/utils'

export function MobileHeader() {
  const { currentCompany, setCurrentCompany } = useAppStore()

  return (
    <header className="sticky top-0 z-30 bg-[#0F1729] text-white px-4 py-3 shadow-md">
      <div className="flex items-center justify-between gap-2">
        <Link href="/m" className="flex items-center gap-2">
          <div className="flex items-center justify-center w-9 h-9 rounded-lg bg-gradient-to-br from-[#003A70] to-[#00A86B]">
            <Home className="h-4 w-4 text-white" />
          </div>
          <div>
            <p className="text-sm font-bold leading-none">Terrain</p>
            <p className="text-[10px] text-slate-400 uppercase tracking-wider mt-0.5">OIB / BAB</p>
          </div>
        </Link>

        {/* Switcher OIB/BAB compact */}
        <div className="flex gap-1 bg-white/5 rounded-full p-1">
          {(['OIB', 'BAB'] as Company[]).map((c) => (
            <button
              key={c}
              onClick={() => setCurrentCompany(c)}
              className={cn(
                'px-3 py-1 rounded-full text-xs font-bold transition-colors',
                currentCompany === c
                  ? c === 'OIB' ? 'bg-[#003A70] text-white' : 'bg-[#E63900] text-white'
                  : 'text-slate-300'
              )}
            >
              {c}
            </button>
          ))}
        </div>

        {/* Lien retour bureau (caché sur très petit écran) */}
        <Link
          href="/"
          title="Vue bureau"
          className="hidden xs:flex items-center justify-center w-9 h-9 rounded-lg text-slate-400 hover:text-white hover:bg-white/10"
        >
          <Monitor className="h-4 w-4" />
        </Link>
      </div>
    </header>
  )
}
