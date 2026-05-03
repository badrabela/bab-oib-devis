'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { ClipboardList, Camera, MessageSquare } from 'lucide-react'
import { cn } from '@/lib/utils'

const TABS = [
  { href: '/m', label: 'Visites', icon: ClipboardList, exact: true },
  { href: '/m/upload', label: 'Importer', icon: Camera, big: true },
  { href: '/m/messages', label: 'Messages', icon: MessageSquare },
]

export function MobileBottomNav() {
  const pathname = usePathname()
  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 bg-white border-t shadow-lg max-w-md md:max-w-lg mx-auto">
      <div className="grid grid-cols-3 h-16">
        {TABS.map((t) => {
          const active = t.exact ? pathname === t.href : pathname.startsWith(t.href)
          if (t.big) {
            return (
              <Link
                key={t.href}
                href={t.href}
                className="flex flex-col items-center justify-center"
              >
                <div className={cn(
                  'flex items-center justify-center w-14 h-14 rounded-full -mt-6 shadow-lg transition-colors',
                  'bg-[#003A70] hover:bg-[#003A70]/90'
                )}>
                  <t.icon className="h-6 w-6 text-white" />
                </div>
                <span className="text-[10px] mt-0.5 text-muted-foreground">{t.label}</span>
              </Link>
            )
          }
          return (
            <Link
              key={t.href}
              href={t.href}
              className={cn(
                'flex flex-col items-center justify-center gap-1 transition-colors',
                active ? 'text-[#003A70]' : 'text-muted-foreground hover:text-foreground'
              )}
            >
              <t.icon className="h-5 w-5" />
              <span className="text-[10px] font-medium">{t.label}</span>
            </Link>
          )
        })}
      </div>
    </nav>
  )
}
