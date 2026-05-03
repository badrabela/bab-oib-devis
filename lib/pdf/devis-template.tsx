/* eslint-disable jsx-a11y/alt-text */
import React from 'react'
import { Document, Page, Text, View, StyleSheet } from '@react-pdf/renderer'
import type { CompanyInfo } from '@/lib/company-info'

export interface DevisPdfData {
  numero: string
  emisLe: Date
  expireLe?: Date | null
  objet: string
  client: {
    nom: string
    adresse?: string | null
    codePostal?: string | null
    ville?: string | null
    email?: string | null
    telephone?: string | null
    siren?: string | null
  }
  lignes: Array<{
    designation: string
    description?: string | null
    quantite: number
    unite: string
    prixUnitHT: number
    remisePct: number
    totalHT: number
  }>
  tauxTVA: number
  montantHT: number
  montantTVA: number
  montantTTC: number
  acompteRate: number
  conditions?: string | null
  notes?: string | null
  company: CompanyInfo
}

const styles = StyleSheet.create({
  page: { padding: 36, fontSize: 10, fontFamily: 'Helvetica', color: '#1A1A2E' },
  header: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 24 },
  brand: { fontSize: 22, fontWeight: 700 },
  meta: { textAlign: 'right', fontSize: 9 },
  section: { marginBottom: 14 },
  h2: { fontSize: 12, fontWeight: 700, marginBottom: 4 },
  twoCols: { flexDirection: 'row', justifyContent: 'space-between', gap: 24 },
  col: { flex: 1 },
  table: { borderTop: '1pt solid #1A1A2E', borderBottom: '1pt solid #1A1A2E' },
  tr: { flexDirection: 'row', borderBottom: '0.5pt solid #ccc', paddingVertical: 4 },
  th: { fontWeight: 700, fontSize: 9, color: '#fff', backgroundColor: '#1A1A2E', padding: 4 },
  cellDes: { flex: 4, paddingHorizontal: 4 },
  cellQte: { flex: 1, paddingHorizontal: 4, textAlign: 'right' },
  cellPrix: { flex: 1.4, paddingHorizontal: 4, textAlign: 'right' },
  cellTot: { flex: 1.4, paddingHorizontal: 4, textAlign: 'right' },
  totaux: { marginTop: 12, alignSelf: 'flex-end', width: 220 },
  totRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 2 },
  totRowBold: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 4, borderTop: '1pt solid #1A1A2E', marginTop: 4, fontWeight: 700, fontSize: 12 },
  footer: { position: 'absolute', bottom: 24, left: 36, right: 36, fontSize: 8, color: '#666', borderTop: '0.5pt solid #ccc', paddingTop: 6, textAlign: 'center' },
  small: { fontSize: 9 },
  muted: { color: '#666' },
})

const fmt = (n: number) =>
  new Intl.NumberFormat('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n)
const fmtDate = (d: Date) => new Intl.DateTimeFormat('fr-FR').format(d)

export function DevisPdf({ data }: { data: DevisPdfData }) {
  const { company, client } = data
  return (
    <Document title={`Devis ${data.numero}`} author={company.raisonSociale}>
      <Page size="A4" style={styles.page}>
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={[styles.brand, { color: company.couleur }]}>{company.raisonSociale}</Text>
            <Text style={styles.small}>{company.adresse}</Text>
            <Text style={styles.small}>{company.telephone} · {company.email}</Text>
            <Text style={[styles.small, styles.muted]}>SIREN {company.siren} · TVA {company.tva}</Text>
          </View>
          <View style={styles.meta}>
            <Text style={[styles.h2, { color: company.couleur }]}>DEVIS</Text>
            <Text>N° {data.numero}</Text>
            <Text>Émis le {fmtDate(data.emisLe)}</Text>
            {data.expireLe && <Text>Valide jusqu&apos;au {fmtDate(data.expireLe)}</Text>}
          </View>
        </View>

        {/* Client + objet */}
        <View style={styles.twoCols}>
          <View style={styles.col}>
            <Text style={styles.h2}>Client</Text>
            <Text>{client.nom}</Text>
            {client.adresse && <Text>{client.adresse}</Text>}
            {(client.codePostal || client.ville) && (
              <Text>{client.codePostal} {client.ville}</Text>
            )}
            {client.email && <Text style={styles.small}>{client.email}</Text>}
            {client.telephone && <Text style={styles.small}>{client.telephone}</Text>}
            {client.siren && <Text style={[styles.small, styles.muted]}>SIREN {client.siren}</Text>}
          </View>
          <View style={styles.col}>
            <Text style={styles.h2}>Objet</Text>
            <Text>{data.objet}</Text>
          </View>
        </View>

        {/* Tableau */}
        <View style={[styles.section, { marginTop: 16 }]}>
          <View style={styles.tr}>
            <Text style={[styles.th, styles.cellDes]}>Désignation</Text>
            <Text style={[styles.th, styles.cellQte]}>Qté</Text>
            <Text style={[styles.th, styles.cellPrix]}>P.U. HT</Text>
            <Text style={[styles.th, styles.cellTot]}>Total HT</Text>
          </View>
          {data.lignes.map((l, i) => (
            <View style={styles.tr} key={i}>
              <View style={styles.cellDes}>
                <Text>{l.designation}</Text>
                {l.description && <Text style={[styles.small, styles.muted]}>{l.description}</Text>}
                {l.remisePct > 0 && <Text style={[styles.small, styles.muted]}>Remise {l.remisePct}%</Text>}
              </View>
              <Text style={styles.cellQte}>{fmt(l.quantite)} {l.unite}</Text>
              <Text style={styles.cellPrix}>{fmt(l.prixUnitHT)} €</Text>
              <Text style={styles.cellTot}>{fmt(l.totalHT)} €</Text>
            </View>
          ))}
        </View>

        {/* Totaux */}
        <View style={styles.totaux}>
          <View style={styles.totRow}>
            <Text>Total HT</Text>
            <Text>{fmt(data.montantHT)} €</Text>
          </View>
          <View style={styles.totRow}>
            <Text>TVA {data.tauxTVA}%</Text>
            <Text>{fmt(data.montantTVA)} €</Text>
          </View>
          <View style={styles.totRowBold}>
            <Text>Total TTC</Text>
            <Text>{fmt(data.montantTTC)} €</Text>
          </View>
          <View style={styles.totRow}>
            <Text style={styles.muted}>Acompte {data.acompteRate}% à la signature</Text>
            <Text>{fmt((data.montantTTC * data.acompteRate) / 100)} €</Text>
          </View>
        </View>

        {/* Conditions */}
        {(data.conditions || data.notes) && (
          <View style={[styles.section, { marginTop: 24 }]}>
            <Text style={styles.h2}>Conditions</Text>
            {data.conditions && <Text style={styles.small}>{data.conditions}</Text>}
            {data.notes && <Text style={[styles.small, { marginTop: 6 }]}>{data.notes}</Text>}
          </View>
        )}

        {/* Bon pour accord */}
        <View style={{ marginTop: 36 }}>
          <Text style={styles.small}>Bon pour accord (date + signature) :</Text>
          <View style={{ marginTop: 12, height: 60, borderBottom: '0.5pt solid #999' }} />
        </View>

        {/* Footer */}
        <Text style={styles.footer}>
          {company.raisonSociale} — {company.adresse} — SIREN {company.siren} — TVA {company.tva}
          {company.iban ? `\nIBAN ${company.iban}` : ''}
        </Text>
      </Page>
    </Document>
  )
}
