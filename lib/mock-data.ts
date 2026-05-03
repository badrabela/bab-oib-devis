import type { Rapport, Dossier, KPIData } from './store'

export const mockRapports: Rapport[] = [
  {
    id: '1',
    filename: 'DUPONT_SPANC.pdf',
    type: 'Rapport SPANC',
    client: 'M. Dupont',
    location: 'Brancon (93)',
    receivedDate: '23/04/2026',
    receivedDaysAgo: 'Reçu il y a 8 jours',
    company: 'OIB',
  },
  {
    id: '2',
    filename: 'ITV_SCI_HORIZON.pdf',
    type: 'Inspection ITV',
    client: 'SCI Horizon',
    location: 'Villepinte (93)',
    receivedDate: '27/04/2026',
    receivedDaysAgo: 'Reçu il y a 4 jours',
    company: 'BAB',
  },
  {
    id: '3',
    filename: 'ETUDE_SOL_MARTIN.pdf',
    type: 'Étude de sol',
    client: 'M. Martin',
    location: 'Aulnay-sous-Bois (93)',
    receivedDate: '01/05/2026',
    receivedDaysAgo: 'Reçu aujourd\'hui',
    company: 'OIB',
  },
]

export const mockDossiers: Dossier[] = [
  {
    id: '1',
    numDevis: 'OIB-2026-0319',
    client: 'M. Dupont',
    company: 'OIB',
    status: 'Devis signé',
    montantTTC: 3135,
    lastAction: '01/05/2026',
  },
  {
    id: '2',
    numDevis: 'BAB-2026-0043',
    client: 'SCI Horizon',
    company: 'BAB',
    status: 'Acompte payé',
    montantTTC: 4680,
    lastAction: '30/04/2026',
  },
  {
    id: '3',
    numDevis: 'OIB-2026-0315',
    client: 'Mme Blanc',
    company: 'OIB',
    status: 'Soldé',
    montantTTC: 2780,
    lastAction: '28/04/2026',
  },
  {
    id: '4',
    numDevis: 'OIB-2026-0310',
    client: 'M. Martin',
    company: 'OIB',
    status: 'En attente',
    montantTTC: 1950,
    lastAction: '27/04/2026',
  },
  {
    id: '5',
    numDevis: 'BAB-2026-0039',
    client: 'M. Leroy',
    company: 'BAB',
    status: 'Devis envoyé',
    montantTTC: 3820,
    lastAction: '25/04/2026',
  },
]

export const mockKPIs: KPIData[] = [
  {
    label: 'Devis ce mois',
    value: 12,
    change: '↗ 20% vs mois dernier',
    changeType: 'positive',
    sparklineData: [4, 6, 5, 8, 9, 11, 12],
    color: '#003A70',
  },
  {
    label: 'CA encaissé',
    value: '42 500 €',
    change: '↗ 15% vs mois dernier',
    changeType: 'positive',
    sparklineData: [25000, 30000, 28000, 35000, 38000, 40000, 42500],
    color: '#00A86B',
  },
  {
    label: 'Solde dû',
    value: '8 200 €',
    change: '↘ -5% vs mois dernier',
    changeType: 'negative',
    sparklineData: [12000, 11000, 10500, 9800, 9200, 8500, 8200],
    color: '#E63900',
  },
  {
    label: 'À traiter',
    value: 7,
    subtitle: 'rapports en attente',
    sparklineData: [3, 5, 4, 6, 8, 7, 7],
    color: '#1A1A2E',
  },
]

export const quickActions = [
  { label: 'Créer un devis vierge', icon: 'FileText' },
  { label: 'Créer une facture', icon: 'Receipt' },
  { label: 'Relancer un client', icon: 'RefreshCw' },
  { label: 'Ajouter un client', icon: 'UserPlus' },
  { label: 'Voir les paiements', icon: 'CreditCard' },
]
