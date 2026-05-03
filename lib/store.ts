import { create } from 'zustand'

export type Company = 'OIB' | 'BAB'

interface AppState {
  currentCompany: Company
  setCurrentCompany: (company: Company) => void
  sidebarCollapsed: boolean
  setSidebarCollapsed: (collapsed: boolean) => void
  toggleSidebar: () => void
  chatOpen: boolean
  setChatOpen: (open: boolean) => void
  toggleChat: () => void
}

export const useAppStore = create<AppState>((set) => ({
  currentCompany: 'OIB',
  setCurrentCompany: (company) => set({ currentCompany: company }),
  sidebarCollapsed: false,
  setSidebarCollapsed: (collapsed) => set({ sidebarCollapsed: collapsed }),
  toggleSidebar: () => set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),
  chatOpen: false,
  setChatOpen: (open) => set({ chatOpen: open }),
  toggleChat: () => set((state) => ({ chatOpen: !state.chatOpen })),
}))

// Mock data types
export interface Rapport {
  id: string
  filename: string
  type: string
  client: string
  location: string
  receivedDate: string
  receivedDaysAgo: string
  company: Company
}

export interface Dossier {
  id: string
  numDevis: string
  client: string
  company: Company
  status: 'Devis signé' | 'Acompte payé' | 'Soldé' | 'En attente' | 'Devis envoyé'
  montantTTC: number
  lastAction: string
}

export interface KPIData {
  label: string
  value: string | number
  change?: string
  changeType?: 'positive' | 'negative'
  subtitle?: string
  sparklineData: number[]
  color: string
}
