/**
 * Statuts workflow partagés entre le terrain (frère) et le bureau (Badr).
 * Mis à jour manuellement ou automatiquement (ex: passage à 'envoye'
 * dès qu'un devis lié au rapport est marqué envoye).
 */
export const WORKFLOW_STATUSES = [
  'visite_planifiee',   // bureau a envoyé le frère sur place
  'visite_faite',       // terrain : passage effectué
  'rapport_recu',       // bureau a reçu le PDF (état initial à l'upload)
  'infos_manquantes',   // bureau : il manque des infos pour chiffrer
  'a_chiffrer',         // bureau : prêt à chiffrer (toutes les infos sont là)
  'a_valider_terrain',  // bureau : devis brouillon, demande validation au frère
  'pret_a_envoyer',     // tout est OK, devis prêt à partir
  'envoye',             // devis envoyé au client
  'a_relancer',         // J+3 sans réponse client
  'accepte',            // client a signé
  'refuse',             // client a refusé / pris ailleurs
  'perdu',              // SQL : on archive
] as const

export type WorkflowStatus = (typeof WORKFLOW_STATUSES)[number]

export interface WorkflowMeta {
  label: string
  cls: string         // classes Tailwind pour le badge
  emoji: string
  group: 'terrain' | 'bureau' | 'client' | 'final'
  description: string
}

export const WORKFLOW: Record<WorkflowStatus, WorkflowMeta> = {
  visite_planifiee:   { label: 'Visite planifiée',     cls: 'bg-sky-100 text-sky-800',         emoji: '📅', group: 'terrain', description: 'Rendez-vous fixé sur le terrain' },
  visite_faite:       { label: 'Visite faite',         cls: 'bg-indigo-100 text-indigo-800',   emoji: '✅', group: 'terrain', description: 'Le frère est passé sur place' },
  rapport_recu:       { label: 'Rapport reçu',         cls: 'bg-blue-100 text-blue-800',       emoji: '📄', group: 'bureau',  description: 'PDF importé, à analyser' },
  infos_manquantes:   { label: 'Infos manquantes',     cls: 'bg-orange-100 text-orange-800',   emoji: '❓', group: 'bureau',  description: 'Demander complément au terrain' },
  a_chiffrer:         { label: 'À chiffrer',           cls: 'bg-yellow-100 text-yellow-800',   emoji: '💰', group: 'bureau',  description: 'Toutes les infos sont là, prêt à chiffrer' },
  a_valider_terrain:  { label: 'À valider terrain',    cls: 'bg-amber-100 text-amber-800',     emoji: '👁', group: 'terrain', description: 'Brouillon : demande validation frère' },
  pret_a_envoyer:     { label: 'Prêt à envoyer',       cls: 'bg-emerald-100 text-emerald-800', emoji: '📨', group: 'bureau',  description: 'Devis fini, à envoyer au client' },
  envoye:             { label: 'Envoyé au client',     cls: 'bg-purple-100 text-purple-800',   emoji: '📤', group: 'client',  description: 'En attente de réponse client' },
  a_relancer:         { label: 'À relancer',           cls: 'bg-rose-100 text-rose-800',       emoji: '🔁', group: 'client',  description: 'Pas de réponse depuis +3j' },
  accepte:            { label: 'Accepté',              cls: 'bg-green-100 text-green-800',     emoji: '🎉', group: 'final',   description: 'Client a signé' },
  refuse:             { label: 'Refusé',               cls: 'bg-red-100 text-red-800',         emoji: '✗',  group: 'final',   description: 'Client a refusé' },
  perdu:              { label: 'Perdu',                cls: 'bg-slate-100 text-slate-700',     emoji: '🗄️', group: 'final',   description: 'Archivé' },
}

/**
 * Transitions autorisées (ordre métier logique).
 * Toujours possible de revenir en arrière manuellement.
 */
export const NEXT_STATUSES: Record<WorkflowStatus, WorkflowStatus[]> = {
  visite_planifiee:  ['visite_faite', 'refuse'],
  visite_faite:      ['rapport_recu', 'infos_manquantes'],
  rapport_recu:      ['a_chiffrer', 'infos_manquantes'],
  infos_manquantes:  ['a_chiffrer', 'rapport_recu'],
  a_chiffrer:        ['a_valider_terrain', 'pret_a_envoyer'],
  a_valider_terrain: ['pret_a_envoyer', 'a_chiffrer'],
  pret_a_envoyer:    ['envoye'],
  envoye:            ['a_relancer', 'accepte', 'refuse'],
  a_relancer:        ['envoye', 'accepte', 'refuse'],
  accepte:           ['perdu'],
  refuse:            ['perdu', 'envoye'],
  perdu:             [],
}

/**
 * Filtre dashboard : statuts considérés comme "à faire maintenant".
 */
export const PRIORITY_STATUSES: WorkflowStatus[] = [
  'rapport_recu',
  'infos_manquantes',
  'a_chiffrer',
  'a_valider_terrain',
  'pret_a_envoyer',
  'a_relancer',
]
