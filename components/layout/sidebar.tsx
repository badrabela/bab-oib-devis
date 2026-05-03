'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'
import { useAppStore, type Company } from '@/lib/store'
import {
  LayoutDashboard,
  FileText,
  FileCheck,
  Receipt,
  Users,
  CreditCard,
  FolderOpen,
  Files,
  BarChart3,
  Settings,
  HelpCircle,
  ChevronLeft,
  ChevronRight,
  Home,
  Smartphone,
  Mail,
} from 'lucide-react'
import { Button } from '@/components/ui/button'

const navItems = [
  { href: '/', label: 'Tableau de bord', icon: LayoutDashboard },
  { href: '/rapports', label: 'Rapports', icon: FileText },
  { href: '/devis', label: 'Devis', icon: FileCheck },
  { href: '/factures', label: 'Factures', icon: Receipt },
  { href: '/clients', label: 'Clients', icon: Users },
  { href: '/paiements', label: 'Paiements', icon: CreditCard },
  { href: '/dossiers', label: 'Dossiers', icon: FolderOpen },
  { href: '/modeles', label: 'Modèles', icon: Files },
  { href: '/statistiques', label: 'Statistiques', icon: BarChart3 },
  { href: '/parametres', label: 'Paramètres', icon: Settings },
  { href: '/gmail-sync', label: 'Sync Gmail', icon: Mail },
  { href: '/m', label: 'Vue terrain', icon: Smartphone },
]

function CompanyLogo({ company, collapsed }: { company: Company; collapsed: boolean }) {
  return (
    <div className="flex items-center gap-2">
      <div className={cn(
        "flex items-center justify-center rounded-lg",
        company === 'OIB' ? "bg-[#003A70]" : "bg-[#E63900]"
      )}>
        <Home className="h-5 w-5 text-white m-2" />
      </div>
      {!collapsed && (
        <span className="text-sm font-medium text-white">{company}</span>
      )}
    </div>
  )
}

function CompanySwitcher({ collapsed }: { collapsed: boolean }) {
  const { currentCompany, setCurrentCompany } = useAppStore()

  return (
    <div className="space-y-2">
      {!collapsed && (
        <span className="text-xs font-medium text-slate-400 uppercase tracking-wider px-3">
          Sociétés
        </span>
      )}
      <div className="space-y-1">
        <button
          onClick={() => setCurrentCompany('OIB')}
          className={cn(
            "w-full flex items-center gap-3 px-3 py-2 rounded-lg transition-colors",
            currentCompany === 'OIB'
              ? "bg-[#003A70]/20 text-white"
              : "text-slate-400 hover:text-white hover:bg-white/5"
          )}
        >
          <div className={cn(
            "flex items-center justify-center w-8 h-8 rounded-lg",
            "bg-gradient-to-br from-[#003A70] to-[#00A86B]"
          )}>
            <Home className="h-4 w-4 text-white" />
          </div>
          {!collapsed && <span className="text-sm font-medium">OIB</span>}
          {currentCompany === 'OIB' && !collapsed && (
            <div className="ml-auto w-2 h-2 rounded-full bg-[#00A86B]" />
          )}
        </button>
        <button
          onClick={() => setCurrentCompany('BAB')}
          className={cn(
            "w-full flex items-center gap-3 px-3 py-2 rounded-lg transition-colors",
            currentCompany === 'BAB'
              ? "bg-[#E63900]/20 text-white"
              : "text-slate-400 hover:text-white hover:bg-white/5"
          )}
        >
          <div className={cn(
            "flex items-center justify-center w-8 h-8 rounded-lg",
            "bg-gradient-to-br from-[#E63900] to-[#1A1A2E]"
          )}>
            <Home className="h-4 w-4 text-white" />
          </div>
          {!collapsed && <span className="text-sm font-medium">BAB</span>}
          {currentCompany === 'BAB' && !collapsed && (
            <div className="ml-auto w-2 h-2 rounded-full bg-[#E63900]" />
          )}
        </button>
      </div>
    </div>
  )
}

export function Sidebar() {
  const pathname = usePathname()
  const { sidebarCollapsed, toggleSidebar } = useAppStore()

  return (
    <aside
      className={cn(
        "fixed left-0 top-0 z-40 h-screen flex flex-col bg-[#0F1729] transition-all duration-300",
        sidebarCollapsed ? "w-20" : "w-64"
      )}
    >
      {/* Logo */}
      <div className="flex items-center justify-between p-4 border-b border-white/10">
        <Link href="/" className="flex items-center gap-2">
          <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-to-br from-[#003A70] to-[#00A86B]">
            <Home className="h-5 w-5 text-white" />
          </div>
          {!sidebarCollapsed && (
            <div className="flex flex-col">
              <span className="text-lg font-bold text-white">
                OIB / <span className="text-[#E63900]">BAB</span>
              </span>
              <span className="text-[10px] text-slate-400 uppercase tracking-widest">
                AI Office
              </span>
            </div>
          )}
        </Link>
        <Button
          variant="ghost"
          size="icon"
          onClick={toggleSidebar}
          className="text-slate-400 hover:text-white hover:bg-white/10"
        >
          {sidebarCollapsed ? (
            <ChevronRight className="h-4 w-4" />
          ) : (
            <ChevronLeft className="h-4 w-4" />
          )}
        </Button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto py-4 px-3">
        <ul className="space-y-1">
          {navItems.map((item) => {
            const isActive = pathname === item.href
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className={cn(
                    "flex items-center gap-3 px-3 py-2.5 rounded-lg transition-colors",
                    isActive
                      ? "bg-[#003A70] text-white"
                      : "text-slate-400 hover:text-white hover:bg-white/5"
                  )}
                >
                  <item.icon className="h-5 w-5 flex-shrink-0" />
                  {!sidebarCollapsed && (
                    <span className="text-sm font-medium">{item.label}</span>
                  )}
                </Link>
              </li>
            )
          })}
        </ul>
      </nav>

      {/* Company Switcher */}
      <div className="p-3 border-t border-white/10">
        <CompanySwitcher collapsed={sidebarCollapsed} />
      </div>

      {/* Help Section */}
      <div className="p-3 border-t border-white/10">
        <div className={cn(
          "rounded-lg bg-[#1A1A2E] p-3",
          sidebarCollapsed && "flex items-center justify-center"
        )}>
          {sidebarCollapsed ? (
            <HelpCircle className="h-5 w-5 text-slate-400" />
          ) : (
            <>
              <div className="flex items-center gap-2 mb-2">
                <HelpCircle className="h-4 w-4 text-slate-400" />
                <span className="text-sm font-medium text-white">
                  Besoin d&apos;aide ?
                </span>
              </div>
              <p className="text-xs text-slate-400 mb-3">
                Consultez notre guide ou contactez le support.
              </p>
              <Button
                variant="outline"
                size="sm"
                className="w-full border-[#003A70] text-[#003A70] hover:bg-[#003A70] hover:text-white text-xs"
              >
                Ouvrir le centre d&apos;aide
              </Button>
            </>
          )}
        </div>
      </div>
    </aside>
  )
}
