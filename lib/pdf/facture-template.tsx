/* eslint-disable jsx-a11y/alt-text */
import React from 'react'
import { Document, Page, Text, View, StyleSheet } from '@react-pdf/renderer'
import type { CompanyInfo } from '@/lib/company-info'

export interface FacturePdfData {
  numero: string
  type: string // acompte | solde | totale
  emisLe: Date
  echeanceLe?: Date | null
  client: {
    nom: string
    adresse?: string | null
    codePostal?: string | null
    ville?: string | null
    email?: string | null
    siren?: string | null
  }
  devisNumero?: string | null
  montantHT: number
  tauxTVA: number
  montantTVA: number
  montantTTC: number
  notes?: string | null
  company: CompanyInfo
}

const styles = StyleSheet.create({
  page: { padding: 36, fontSize: 10, fontFamily: 'Helvetica', color: '#1A1A2E' },
  header: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 24 },
  brand: { fontSize: 22, fontWeight: 700 },
  meta: { textAlign: 'right', fontSize: 9 },
  h2: { fontSize: 12, fontWeight: 700, marginBottom: 4 },
  twoCols: { flexDirection: 'row', justifyContent: 'space-between', gap: 24 },
  col: { flex: 1 },
  totaux: { marginTop: 32, alignSelf: 'flex-end', width: 240 },
  totRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 2 },
  totRowBold: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 6, borderTop: '1pt solid #1A1A2E', marginTop: 4, fontWeight: 700, fontSize: 14 },
  footer: { position: 'absolute', bottom: 24, left: 36, right: 36, fontSize: 8, color: '#666', borderTop: '0.5pt solid #ccc', paddingTop: 6, textAlign: 'center' },
  small: { fontSize: 9 },
  muted: { color: '#666' },
})

const fmt = (n: number) =>
  new Intl.NumberFormat('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n)
const fmtDate = (d: Date) => new Intl.DateTimeFormat('fr-FR').format(d)

const TYPE_LABEL: Record<string, string> = {
  acompte: 'Facture d\'acompte',
  solde: 'Facture de solde',
  totale: 'Facture',
  avoir: 'Avoir',
}

export function FacturePdf({ data }: { data: FacturePdfData }) {
  const { company, client } = data
  return (
    <Document title={`Facture ${data.numero}`} author={company.raisonSociale}>
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          <View>
            <Text style={[styles.brand, { color: company.couleur }]}>{company.raisonSociale}</Text>
            <Text style={styles.small}>{company.adresse}</Text>
            <Text style={styles.small}>{company.telephone} · {company.email}</Text>
            <Text style={[styles.small, styles.muted]}>SIREN {company.siren} · TVA {company.tva}</Text>
          </View>
          <View style={styles.meta}>
            <Text style={[styles.h2, { color: company.couleur }]}>{(TYPE_LABEL[data.type] || 'Facture').toUpperCase()}</Text>
            <Text>N° {data.numero}</Text>
            <Text>Émise le {fmtDate(data.emisLe)}</Text>
            {data.echeanceLe && <Text>Échéance : {fmtDate(data.echeanceLe)}</Text>}
            {data.devisNumero && <Text style={styles.muted}>Devis {data.devisNumero}</Text>}
          </View>
        </View>

        <View style={styles.twoCols}>
          <View style={styles.col}>
            <Text style={styles.h2}>Facturé à</Text>
            <Text>{client.nom}</Text>
            {client.adresse && <Text>{client.adresse}</Text>}
            {(client.codePostal || client.ville) && <Text>{client.codePostal} {client.ville}</Text>}
            {client.email && <Text style={styles.small}>{client.email}</Text>}
            {client.siren && <Text style={[styles.small, styles.muted]}>SIREN {client.siren}</Text>}
          </View>
        </View>

        <View style={styles.totaux}>
          <View style={styles.totRow}>
            <Text>Montant HT</Text>
            <Text>{fmt(data.montantHT)} €</Text>
          </View>
          <View style={styles.totRow}>
            <Text>TVA {data.tauxTVA}%</Text>
            <Text>{fmt(data.montantTVA)} €</Text>
          </View>
          <View style={styles.totRowBold}>
            <Text>Total TTC à régler</Text>
            <Text>{fmt(data.montantTTC)} €</Text>
          </View>
        </View>

        {data.notes && (
          <View style={{ marginTop: 24 }}>
            <Text style={styles.small}>{data.notes}</Text>
          </View>
        )}

        <View style={{ marginTop: 24 }}>
          <Text style={styles.small}>
            Mode de règlement : virement bancaire à l&apos;ordre de {company.raisonSociale}.
            {company.iban ? ` IBAN : ${company.iban}` : ''}
          </Text>
          <Text style={[styles.small, styles.muted, { marginTop: 4 }]}>
            En cas de retard de paiement : pénalités au taux légal en vigueur + indemnité forfaitaire de 40 € (art. L441-10 C. com.). Aucun escompte pour règlement anticipé.
          </Text>
        </View>

        <Text style={styles.footer}>
          {company.raisonSociale} — {company.adresse} — SIREN {company.siren} — TVA {company.tva}
        </Text>
      </Page>
    </Document>
  )
}
