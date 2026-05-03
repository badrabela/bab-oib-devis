import type { ReactNode } from 'react'
import { MobileBottomNav } from '@/components/mobile/bottom-nav'
import { MobileHeader } from '@/components/mobile/header'

export const metadata = {
  title: 'OIB / BAB Terrain',
}

export default function MobileLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-background flex flex-col max-w-md mx-auto md:max-w-lg">
      <MobileHeader />
      <main className="flex-1 pb-24 px-4 pt-3">
        {children}
      </main>
      <MobileBottomNav />
    </div>
  )
}
