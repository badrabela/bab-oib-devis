/**
 * Génère un displayName humain pour un rapport.
 * Ex: "MARTIN_EtudeSol_2026-05-03.pdf"
 */
export function buildRapportDisplayName(opts: {
  clientNom?: string | null
  type: string
  receivedAt: Date
  fallback: string
}): string {
  const { clientNom, type, receivedAt, fallback } = opts
  if (!clientNom) return fallback
  // Garde uniquement le nom de famille en MAJ (avant un éventuel prénom/civilité)
  // "M. MARTIN Jean" -> "MARTIN" ; "SCI Horizon" -> "SCI_Horizon"
  const cleanedNom = clientNom
    .replace(/^(M\.|Mme|Mlle|Mr|Madame|Monsieur)\s+/i, '')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .join('_')
    .replace(/[^A-Za-z0-9_-]/g, '')
  if (!cleanedNom) return fallback
  const date = receivedAt.toISOString().slice(0, 10)
  return `${cleanedNom.toUpperCase()}_${type}_${date}.pdf`
}
