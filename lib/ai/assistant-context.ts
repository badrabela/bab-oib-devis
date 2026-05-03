// Contexte injecté à chaque appel à l'assistant : compactage des données récentes
// pour que l'IA puisse répondre à "résume mon mois", "qui n'a pas payé", etc.
import { db } from '@/lib/db'
import type { Company } from '@/lib/types'

export async function buildAssistantContext(company?: Company): Promise<string> {
  const where = company ? { company } : {}
  const [devisRecents, facturesEnAttente, rapportsAttente, paiementsRecents] = await Promise.all([
    db.devis.findMany({
      where,
      orderBy: { emisLe: 'desc' },
      take: 20,
      include: { client: { select: { nom: true } } },
    }),
    db.facture.findMany({
      where: { ...where, status: { in: ['envoyee', 'en_retard'] } },
      orderBy: { echeanceLe: 'asc' },
      take: 20,
      include: { client: { select: { nom: true } } },
    }),
    db.rapport.findMany({ where: { ...where, status: 'non_traite' }, orderBy: { receivedAt: 'desc' }, take: 10 }),
    db.paiement.findMany({
      where,
      orderBy: { recuLe: 'desc' },
      take: 10,
      include: { facture: { select: { numero: true, client: { select: { nom: true } } } } },
    }),
  ])

  const fmt = (n: number) => new Intl.NumberFormat('fr-FR').format(n)
  const date = (d: Date | null | undefined) => (d ? new Date(d).toLocaleDateString('fr-FR') : '—')

  return `# Contexte ${company || 'OIB+BAB'} (extrait, ${new Date().toLocaleDateString('fr-FR')})

## Devis récents (${devisRecents.length})
${devisRecents.map((d) => `- ${d.numero} | ${d.client.nom} | ${d.objet} | ${fmt(d.montantTTC)} € | statut: ${d.status} | émis ${date(d.emisLe)}`).join('\n') || '(aucun)'}

## Factures à recouvrer (${facturesEnAttente.length})
${facturesEnAttente.map((f) => `- ${f.numero} | ${f.client.nom} | ${fmt(f.montantTTC)} € | statut: ${f.status} | échéance ${date(f.echeanceLe)}`).join('\n') || '(aucune)'}

## Rapports non traités (${rapportsAttente.length})
${rapportsAttente.map((r) => `- ${r.filename} | ${r.type} | ${r.clientNom || '?'} | reçu ${date(r.receivedAt)}`).join('\n') || '(aucun)'}

## Derniers paiements
${paiementsRecents.map((p) => `- ${p.reference} | ${p.facture.client.nom} | ${fmt(p.montant)} € | ${p.methode} | ${date(p.recuLe)}`).join('\n') || '(aucun)'}
`
}
