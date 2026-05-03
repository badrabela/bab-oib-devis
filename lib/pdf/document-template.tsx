/* eslint-disable jsx-a11y/alt-text */
/**
 * Template universel : devis + factures (acompte / solde / acquittée).
 * Reproduit le design du script Python `template_devis_factures.py`.
 *
 * Usage : <DocumentPdf data={...} mode="devis|acompte|solde|acquittee" />
 */
import React from 'react'
import { Document, Page, Text, View, Image, StyleSheet } from '@react-pdf/renderer'
import type { CompanyInfo } from '@/lib/company-info'

// ============ Constantes mise en page ============
const PAGE_PAD_LEFT  = 56  // ≈ 20 mm
const PAGE_PAD_RIGHT = 45  // ≈ 16 mm
const PAGE_PAD_TOP   = 28  // ≈ 10 mm
const PAGE_PAD_BOT   = 95  // ≈ 33 mm (footer)

// Couleurs neutres
const BLANC      = '#FFFFFF'
const NOIR       = '#1A1A1A'
const GRIS_TXT   = '#4A4A4A'
const GRIS_MOY   = '#8A9AAF'
const GRIS_BG    = '#F7F8FA'
const GRIS_LIG   = '#DEE2E8'
const BLEU_FONCE = '#002244'

// React-PDF rend mal l'espace insécable étroit ( ) que met Intl.NumberFormat
// → on formate à la main : 1 234,56 €
function fmt(n: number): string {
  const sign = n < 0 ? '-' : ''
  const abs = Math.abs(n)
  const fixed = abs.toFixed(2)
  const [intPart, decPart] = fixed.split('.')
  const withSpaces = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ' ')
  return `${sign}${withSpaces},${decPart} €`
}

const fmtDate = (d: Date) => new Intl.DateTimeFormat('fr-FR').format(new Date(d))

// ============ Types ============
export type DocumentMode = 'devis' | 'acompte' | 'solde' | 'acquittee'

export interface DocClient {
  nom: string
  adresse?: string | null
  codePostal?: string | null
  ville?: string | null
  email?: string | null
  telephone?: string | null
  siren?: string | null
}

export interface DocLigne {
  designation: string
  description?: string | null
  unite: string
  quantite: number
  prixUnitHT: number
  remisePct: number
  totalHT: number
  aConfirmer?: boolean
}

export interface DocumentPdfData {
  numero: string                 // OIB-2026-0334 ou FA-...
  emisLe: Date
  validiteJours?: number         // pour devis
  expireLe?: Date | null
  objet: string
  client: DocClient
  chantierAdresse?: string | null  // si différent du client
  lignes: DocLigne[]
  tauxTVA: number
  montantHT: number
  montantTVA: number
  montantTTC: number
  acompteRate: number            // 50, 30...
  dejaPaye?: number              // pour mode "solde"
  devisNumero?: string | null    // référence pour facture
  factureAcompteNumero?: string | null // pour facture solde
  payeeLe?: Date | null          // pour acquittée
  conditions?: string | null     // optionnel : append
  notes?: string | null
  company: CompanyInfo
  /** chemin absolu ou data URL d'un PNG/JPG carré (~22mm) ; si absent on tombe sur initiales */
  logoSrc?: string | null
}

// ============ Styles ============
const s = StyleSheet.create({
  page: {
    paddingLeft: PAGE_PAD_LEFT,
    paddingRight: PAGE_PAD_RIGHT,
    paddingTop: PAGE_PAD_TOP,
    paddingBottom: PAGE_PAD_BOT,
    fontFamily: 'Helvetica',
    fontSize: 8,
    color: GRIS_TXT,
  },

  // Header
  headerRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 4 },
  logoBox: { width: 62, height: 62, marginRight: 8, justifyContent: 'center', alignItems: 'center' },
  logoFallback: { width: 62, height: 62, justifyContent: 'center', alignItems: 'center', borderRadius: 8 },
  logoFallbackTxt: { color: BLANC, fontFamily: 'Helvetica-Bold', fontSize: 18 },
  identCol: { flex: 1, fontSize: 7.5, lineHeight: 1.35 },
  identNom: { fontFamily: 'Helvetica-Bold', fontSize: 10 },
  numCol: { width: 165, alignItems: 'flex-end' },
  numTitre: { fontFamily: 'Helvetica-Bold', fontSize: 11 },
  numDate: { fontSize: 8, marginTop: 2 },
  numValid: { fontSize: 7, color: GRIS_MOY, marginTop: 1 },

  // Double filet sous header (vert épais + primaire fin)
  filetEpais: { height: 2.2, marginTop: 4 },
  filetFin:   { height: 0.6, marginTop: 1 },
  specialite: { fontSize: 6.5, color: GRIS_MOY, fontStyle: 'italic', textAlign: 'center', marginTop: 6, marginBottom: 14 },

  // Blocs client / chantier
  blocsRow: { flexDirection: 'row', gap: 18, marginBottom: 4 },
  blocCol: { flex: 1, flexDirection: 'column' },
  bloc: { backgroundColor: GRIS_BG, padding: 10, flexDirection: 'column' },
  blocFiletTop: { height: 2.2 },
  blocLabel: { fontFamily: 'Helvetica-Bold', fontSize: 8.5, marginBottom: 6 },
  blocLine: { fontSize: 7.5, lineHeight: 1.4, marginBottom: 1 },
  blocNom: { fontFamily: 'Helvetica-Bold', fontSize: 8.5, marginBottom: 2 },
  blocMuted: { fontSize: 7, color: GRIS_MOY, marginTop: 2 },

  // Tableau prestations
  table: { marginTop: 14 },
  tHead: { flexDirection: 'row', backgroundColor: BLEU_FONCE, paddingVertical: 5, paddingHorizontal: 0 },
  tHeadCell: { color: BLANC, fontFamily: 'Helvetica-Bold', fontSize: 7 },
  tRow: { flexDirection: 'row', borderBottomWidth: 0.4, borderBottomColor: GRIS_LIG, paddingVertical: 4 },
  tDes:  { width: '46%', paddingHorizontal: 6 },
  tUni:  { width: '9%',  textAlign: 'center' },
  tQte:  { width: '8%',  textAlign: 'center' },
  tPu:   { width: '16%', textAlign: 'right' },
  tTot:  { width: '21%', textAlign: 'right', paddingHorizontal: 6 },
  tDesTxt: { fontSize: 7, color: NOIR, lineHeight: 1.35 },
  tDesc:   { fontSize: 6.5, color: GRIS_MOY, marginTop: 1 },
  tCellTxt: { fontSize: 7, color: NOIR },
  tTotCellTxt: { fontSize: 7, fontFamily: 'Helvetica-Bold' },
  tFiletBot: { height: 1.4 },

  // Récap
  recapWrap: { marginTop: 16, alignItems: 'flex-end' },
  recapBox: { width: 240 },
  recapRow: { flexDirection: 'row', borderBottomWidth: 0.4, borderBottomColor: GRIS_LIG, paddingVertical: 5, paddingHorizontal: 10 },
  recapLabel: { flex: 1, fontSize: 9 },
  recapValue: { width: 100, fontSize: 9, textAlign: 'right' },
  recapTtcRow: { flexDirection: 'row', paddingVertical: 6, paddingHorizontal: 10 },
  recapTtcLabel: { flex: 1, fontFamily: 'Helvetica-Bold', fontSize: 11, color: BLANC },
  recapTtcValue: { width: 100, fontFamily: 'Helvetica-Bold', fontSize: 11, color: BLANC, textAlign: 'right' },
  recapAcompteRow: { flexDirection: 'row', paddingVertical: 6, paddingHorizontal: 10 },
  recapAcompteLabel: { flex: 1, fontFamily: 'Helvetica-Bold', fontSize: 9 },
  recapAcompteValue: { width: 100, fontFamily: 'Helvetica-Bold', fontSize: 10, textAlign: 'right' },

  // Conditions
  conditionsTop: { height: 1.4, marginTop: 16 },
  conditionsBox: { backgroundColor: GRIS_BG, padding: 9, fontSize: 6.8, lineHeight: 1.45, color: '#555555' },
  bold: { fontFamily: 'Helvetica-Bold' },

  // Signature (devis)
  sigRow: { flexDirection: 'row', marginTop: 16, gap: 14 },
  sigCol: { flex: 1, flexDirection: 'column' },
  sigGauche: { padding: 10, flexDirection: 'column' },
  sigDroite: { padding: 10, flexDirection: 'column' },
  sigGaucheTitre: { fontFamily: 'Helvetica-Bold', fontSize: 10 },
  sigGaucheSub: { fontSize: 6.5, color: GRIS_MOY, marginTop: 4 },
  sigGaucheSpace: { height: 56 },
  sigDroiteNom: { fontFamily: 'Helvetica-Bold', fontSize: 9, textAlign: 'center', marginBottom: 4 },
  sigDroiteLine: { fontSize: 7, textAlign: 'center', marginBottom: 1 },
  sigDroiteItalic: { fontSize: 7, color: GRIS_MOY, fontStyle: 'italic', textAlign: 'center', marginTop: 6 },

  // Pied facture
  piedFiletTop: { height: 2.2, marginTop: 16 },
  piedBox: { padding: 10, alignItems: 'center' },
  piedFiletBot: { height: 0.6 },
  piedTitre: { fontFamily: 'Helvetica-Bold', fontSize: 11 },
  piedSous: { fontSize: 8, color: GRIS_TXT, marginTop: 3 },

  // Filigrane ACQUITTÉE
  watermarkBox: {
    position: 'absolute',
    top: '40%',
    left: 0,
    right: 0,
    alignItems: 'center',
    transform: 'rotate(-22deg)',
  },
  watermarkText: {
    fontSize: 90,
    fontFamily: 'Helvetica-Bold',
    color: '#16A34A',
    opacity: 0.18,
    letterSpacing: 4,
  },

  // Footer (chaque page)
  footer: { position: 'absolute', left: PAGE_PAD_LEFT, right: PAGE_PAD_RIGHT, bottom: 18 },
  footerFiletEpais: { height: 1.6 },
  footerFiletFin:   { height: 0.4, marginTop: 1, marginBottom: 6 },
  footerLine1: { fontFamily: 'Helvetica-Bold', fontSize: 6.5, color: BLEU_FONCE, textAlign: 'center' },
  footerLine: { fontSize: 6, color: GRIS_MOY, textAlign: 'center', marginTop: 2 },
  footerPage: { position: 'absolute', right: 0, bottom: 0, fontSize: 6, color: GRIS_MOY },
})

// ============ Helpers ============
function rowAlt(idx: number, alt: string) {
  return idx % 2 === 0 ? BLANC : alt
}

const TITRE_DOC: Record<DocumentMode, string> = {
  devis: 'DEVIS',
  acompte: 'FACTURE',
  solde: 'FACTURE',
  acquittee: 'FACTURE',
}

// ============ Sous-composants ============

function Header({ data, mode }: { data: DocumentPdfData; mode: DocumentMode }) {
  const c = data.company
  return (
    <View>
      <View style={s.headerRow}>
        {/* Logo */}
        <View style={s.logoBox}>
          {data.logoSrc ? (
            <Image src={data.logoSrc} style={{ width: 62, height: 62 }} />
          ) : (
            <View style={[s.logoFallback, { backgroundColor: c.couleurP }]}>
              <Text style={s.logoFallbackTxt}>{c.raisonSociale.split(' ')[0].slice(0, 3)}</Text>
            </View>
          )}
        </View>

        {/* Identité */}
        <View style={s.identCol}>
          <Text style={[s.identNom, { color: c.couleurP }]}>{c.raisonSociale}</Text>
          <Text>{c.adresse1} — {c.adresse2}</Text>
          <Text>Tél : {c.telephone} · {c.email}</Text>
          <Text style={{ color: GRIS_MOY }}>{c.site}</Text>
        </View>

        {/* Numéro doc */}
        <View style={s.numCol}>
          <Text style={[s.numTitre, { color: c.couleurP }]}>{TITRE_DOC[mode]} N° {data.numero}</Text>
          <Text style={s.numDate}>Date : {fmtDate(data.emisLe)}</Text>
          {mode === 'devis' && data.validiteJours && (
            <Text style={s.numValid}>Validité : {data.validiteJours} jours</Text>
          )}
        </View>
      </View>

      {/* Double filet sous header */}
      <View style={[s.filetEpais, { backgroundColor: c.couleurS }]} />
      <View style={[s.filetFin,   { backgroundColor: c.couleurP }]} />

      {/* Bandeau spécialité */}
      <Text style={s.specialite}>{c.specialite}</Text>
    </View>
  )
}

function BlocsClientChantier({ data }: { data: DocumentPdfData }) {
  const c = data.company
  const cpVille = [data.client.codePostal, data.client.ville].filter(Boolean).join(' ')
  const adresseChantier = data.chantierAdresse
    || [data.client.adresse, cpVille].filter(Boolean).join(' · ')

  return (
    <View style={s.blocsRow}>
      <View style={s.blocCol}>
        <View style={[s.blocFiletTop, { backgroundColor: c.couleurP }]} />
        <View style={s.bloc}>
          <Text style={[s.blocLabel, { color: c.couleurP }]}>CLIENT</Text>
          <Text style={s.blocNom}>{data.client.nom}</Text>
          {data.client.adresse ? <Text style={s.blocLine}>{data.client.adresse}</Text> : null}
          {cpVille ? <Text style={s.blocLine}>{cpVille}</Text> : null}
          {data.client.telephone ? <Text style={s.blocLine}>Tél : {data.client.telephone}</Text> : null}
          {data.client.email ? <Text style={s.blocLine}>{data.client.email}</Text> : null}
          {data.client.siren ? <Text style={s.blocMuted}>SIREN : {data.client.siren}</Text> : null}
        </View>
      </View>

      <View style={s.blocCol}>
        <View style={[s.blocFiletTop, { backgroundColor: c.couleurS }]} />
        <View style={s.bloc}>
          <Text style={[s.blocLabel, { color: c.couleurS }]}>CHANTIER / TRAVAUX</Text>
          <Text style={s.blocLine}>{adresseChantier}</Text>
          <Text style={[s.blocLine, { marginTop: 6 }]}>
            <Text style={s.bold}>Réf. : </Text>{data.objet}
          </Text>
        </View>
      </View>
    </View>
  )
}

function Tableau({ data }: { data: DocumentPdfData }) {
  const c = data.company
  return (
    <View style={s.table}>
      <View style={s.tHead}>
        <View style={s.tDes}><Text style={s.tHeadCell}>Désignation</Text></View>
        <View style={s.tUni}><Text style={s.tHeadCell}>Unité</Text></View>
        <View style={s.tQte}><Text style={s.tHeadCell}>Qté</Text></View>
        <View style={s.tPu}><Text style={s.tHeadCell}>P.U. HT</Text></View>
        <View style={s.tTot}><Text style={s.tHeadCell}>Total HT</Text></View>
      </View>

      {data.lignes.map((l, i) => (
        <View
          key={i}
          style={[s.tRow, { backgroundColor: l.aConfirmer ? '#FFF8E1' : rowAlt(i, c.couleurAlt) }]}
        >
          <View style={s.tDes}>
            <Text style={s.tDesTxt}>
              {l.designation}
              {l.aConfirmer ? ' [À CONFIRMER]' : ''}
            </Text>
            {l.description && <Text style={s.tDesc}>{l.description}</Text>}
            {l.remisePct > 0 && <Text style={s.tDesc}>Remise {l.remisePct}%</Text>}
          </View>
          <View style={s.tUni}><Text style={s.tCellTxt}>{l.unite}</Text></View>
          <View style={s.tQte}><Text style={s.tCellTxt}>{l.quantite}</Text></View>
          <View style={s.tPu}>
            <Text style={l.aConfirmer ? [s.tCellTxt, { color: '#B45309' }] : s.tCellTxt}>
              {l.aConfirmer && l.prixUnitHT === 0 ? '— à chiffrer —' : fmt(l.prixUnitHT)}
            </Text>
          </View>
          <View style={s.tTot}>
            <Text style={[s.tTotCellTxt, { color: l.aConfirmer ? '#B45309' : c.couleurP }]}>
              {l.aConfirmer && l.totalHT === 0 ? '—' : fmt(l.totalHT)}
            </Text>
          </View>
        </View>
      ))}

      {/* Filet bas final */}
      <View style={[s.tFiletBot, { backgroundColor: c.couleurP }]} />
    </View>
  )
}

function Recap({ data, mode }: { data: DocumentPdfData; mode: DocumentMode }) {
  const c = data.company
  const acompte = Math.round(data.montantTTC * (data.acompteRate / 100) * 100) / 100
  const reste = Math.max(0, Math.round((data.montantTTC - (data.dejaPaye || acompte)) * 100) / 100)

  return (
    <View style={s.recapWrap}>
      <View style={s.recapBox}>
        <View style={s.recapRow}>
          <Text style={s.recapLabel}>Total HT</Text>
          <Text style={s.recapValue}>{fmt(data.montantHT)}</Text>
        </View>
        <View style={s.recapRow}>
          <Text style={s.recapLabel}>TVA {data.tauxTVA}%</Text>
          <Text style={s.recapValue}>{fmt(data.montantTVA)}</Text>
        </View>
        <View style={[s.recapTtcRow, { backgroundColor: c.couleurP }]}>
          <Text style={s.recapTtcLabel}>TOTAL TTC</Text>
          <Text style={s.recapTtcValue}>{fmt(data.montantTTC)}</Text>
        </View>

        {mode === 'devis' && (
          <View style={[s.recapAcompteRow, { backgroundColor: c.couleurBg }]}>
            <Text style={[s.recapAcompteLabel, { color: c.couleurS }]}>
              Acompte {data.acompteRate}% TTC à la signature
            </Text>
            <Text style={[s.recapAcompteValue, { color: c.couleurS }]}>{fmt(acompte)}</Text>
          </View>
        )}

        {mode === 'acompte' && (
          <View style={[s.recapAcompteRow, { backgroundColor: c.couleurBg }]}>
            <Text style={[s.recapAcompteLabel, { color: c.couleurS }]}>
              Montant facturé (acompte {data.acompteRate}%)
            </Text>
            <Text style={[s.recapAcompteValue, { color: c.couleurS, fontSize: 11 }]}>
              {fmt(acompte)}
            </Text>
          </View>
        )}

        {mode === 'solde' && (
          <>
            <View style={s.recapRow}>
              <Text style={s.recapLabel}>Acompte déjà versé</Text>
              <Text style={s.recapValue}>− {fmt(data.dejaPaye || acompte)}</Text>
            </View>
            <View style={[s.recapAcompteRow, { backgroundColor: c.couleurBg }]}>
              <Text style={[s.recapAcompteLabel, { color: c.couleurS, fontSize: 10 }]}>NET À PAYER (solde)</Text>
              <Text style={[s.recapAcompteValue, { color: c.couleurS, fontSize: 12 }]}>{fmt(reste)}</Text>
            </View>
          </>
        )}

        {mode === 'acquittee' && (
          <View style={[s.recapAcompteRow, { backgroundColor: c.couleurBg }]}>
            <Text style={[s.recapAcompteLabel, { color: c.couleurS, fontSize: 10 }]}>
              FACTURE ACQUITTÉE — Montant payé
            </Text>
            <Text style={[s.recapAcompteValue, { color: c.couleurS, fontSize: 12 }]}>
              {fmt(data.montantTTC)}
            </Text>
          </View>
        )}
      </View>
    </View>
  )
}

function Conditions({ data, mode }: { data: DocumentPdfData; mode: DocumentMode }) {
  const c = data.company
  const validiteTxt = data.validiteJours ? `${data.validiteJours} jours` : '30 jours'

  let body: React.ReactNode
  if (mode === 'devis') {
    body = (
      <Text>
        <Text style={s.bold}>Règlement : </Text>Virement bancaire uniquement. Acompte {data.acompteRate}% TTC à la signature, solde à réception.{'\n'}
        <Text style={s.bold}>Coordonnées bancaires : </Text>IBAN {c.iban} · BIC {c.bic} ({c.banque}).{'\n'}
        <Text style={s.bold}>Garantie : </Text>{c.assurance}.{'\n'}
        <Text style={s.bold}>Validité : </Text>{validiteTxt} à compter de la date d&apos;émission. Les présents tarifs s&apos;entendent sous réserve de constatations complémentaires sur site (sujétions imprévues, état réel des ouvrages enterrés, accessibilité). Toute prestation hors devis fera l&apos;objet d&apos;un avenant écrit accepté par le client.{'\n'}
        <Text style={s.bold}>Périmètre : </Text>côté privatif uniquement (sauf mention contraire). <Text style={s.bold}>Référentiel ITV : </Text>NF EN 13508-2.
        {data.conditions ? `\n${data.conditions}` : ''}
      </Text>
    )
  } else if (mode === 'acompte') {
    body = (
      <Text>
        <Text style={s.bold}>Facture d&apos;acompte </Text>
        émise sur la base du devis n° {data.devisNumero || '—'}{data.emisLe ? ` accepté le ${fmtDate(data.emisLe)}` : ''}. À régler à réception par virement bancaire.{'\n'}
        <Text style={s.bold}>Coordonnées bancaires : </Text>IBAN {c.iban} · BIC {c.bic}.{'\n'}
        <Text style={s.bold}>Pénalités de retard : </Text>trois fois le taux d&apos;intérêt légal en vigueur, indemnité forfaitaire pour frais de recouvrement de 40 € (art. L441-10 Code de commerce). Pas d&apos;escompte pour règlement anticipé.
      </Text>
    )
  } else if (mode === 'solde') {
    body = (
      <Text>
        <Text style={s.bold}>Facture de solde </Text>du devis n° {data.devisNumero || '—'}
        {data.factureAcompteNumero ? ` et de la facture d'acompte n° ${data.factureAcompteNumero}` : ''}. À régler à réception par virement.{'\n'}
        <Text style={s.bold}>Coordonnées bancaires : </Text>IBAN {c.iban} · BIC {c.bic}.{'\n'}
        <Text style={s.bold}>Pénalités de retard : </Text>trois fois le taux d&apos;intérêt légal, indemnité forfaitaire 40 € (art. L441-10 Code de commerce). Pas d&apos;escompte pour règlement anticipé.{'\n'}
        <Text style={s.bold}>Garantie : </Text>{c.assurance}.
      </Text>
    )
  } else {
    body = (
      <Text>
        <Text style={s.bold}>Facture acquittée </Text>— la présente facture est intégralement réglée. Le présent document tient lieu de quittance définitive pour les sommes facturées au titre du devis n° {data.devisNumero || '—'}.{'\n'}
        <Text style={s.bold}>Garantie : </Text>{c.assurance}.
      </Text>
    )
  }

  return (
    <View>
      <View style={[s.conditionsTop, { backgroundColor: c.couleurP }]} />
      <View style={s.conditionsBox}>{body}</View>
    </View>
  )
}

function SignatureDevis({ data }: { data: DocumentPdfData }) {
  const c = data.company
  return (
    <View style={s.sigRow}>
      <View style={s.sigCol}>
        <View style={[s.blocFiletTop, { backgroundColor: c.couleurP, height: 0.8 }]} />
        <View style={s.sigGauche}>
          <Text style={[s.sigGaucheTitre, { color: c.couleurP }]}>Bon pour accord</Text>
          <Text style={s.sigGaucheSub}>
            Nom / Date / Signature précédée de la mention manuscrite « Bon pour accord »
          </Text>
          <View style={s.sigGaucheSpace} />
        </View>
      </View>

      <View style={s.sigCol}>
        <View style={[s.blocFiletTop, { backgroundColor: c.couleurS }]} />
        <View style={[s.sigDroite, { backgroundColor: c.couleurAlt }]}>
          <Text style={[s.sigDroiteNom, { color: c.couleurP }]}>{c.raisonSociale}</Text>
          <Text style={s.sigDroiteLine}>{c.adresse1}</Text>
          <Text style={s.sigDroiteLine}>{c.adresse2}</Text>
          <Text style={s.sigDroiteLine}>SIRET : {c.siret}</Text>
          <Text style={s.sigDroiteLine}>TVA : {c.tva}</Text>
          <Text style={s.sigDroiteLine}>Tél : {c.telephone}</Text>
          <Text style={s.sigDroiteLine}>{c.email}</Text>
          <Text style={s.sigDroiteItalic}>Devis établi le {fmtDate(data.emisLe)}</Text>
        </View>
      </View>
    </View>
  )
}

function PiedFacture({ data, mode }: { data: DocumentPdfData; mode: DocumentMode }) {
  const c = data.company
  let titre = 'FACTURE'
  let sous = 'À régler à réception par virement bancaire'
  if (mode === 'acquittee') {
    titre = 'FACTURE ACQUITTÉE'
    sous = `Réglée intégralement${data.payeeLe ? ` le ${fmtDate(data.payeeLe)}` : ''} — Bon pour quittance`
  } else if (mode === 'acompte') titre = "FACTURE D'ACOMPTE"
  else if (mode === 'solde') titre = 'FACTURE DE SOLDE'

  return (
    <View>
      <View style={[s.piedFiletTop, { backgroundColor: c.couleurS }]} />
      <View style={[s.piedBox, { backgroundColor: c.couleurAlt }]}>
        <Text style={[s.piedTitre, { color: c.couleurP }]}>{titre}</Text>
        <Text style={s.piedSous}>{sous}</Text>
      </View>
      <View style={[s.piedFiletBot, { backgroundColor: c.couleurP }]} />
    </View>
  )
}

function Footer({ company }: { company: CompanyInfo }) {
  return (
    <View style={s.footer} fixed>
      <View style={[s.footerFiletEpais, { backgroundColor: company.couleurS }]} />
      <View style={[s.footerFiletFin,   { backgroundColor: company.couleurP }]} />
      <Text style={s.footerLine1}>{company.raisonSociale} — {company.assurance}</Text>
      <Text style={s.footerLine}>
        {company.adresse1} — {company.adresse2}   |   SIRET : {company.siret}   |   TVA : {company.tva}
      </Text>
      <Text style={s.footerLine}>
        {company.email}   |   {company.site}   |   Tél. {company.telephone}
      </Text>
      <Text
        style={s.footerPage}
        render={({ pageNumber }) => `Page ${pageNumber}`}
      />
    </View>
  )
}

// ============ Document principal ============

export function DocumentPdf({ data, mode }: { data: DocumentPdfData; mode: DocumentMode }) {
  const titre = `${TITRE_DOC[mode]} ${data.numero}`
  return (
    <Document title={titre} author={data.company.raisonSociale}>
      <Page size="A4" style={s.page}>
        {/* Filigrane ACQUITTÉE en diagonale (mode acquittee uniquement) */}
        {mode === 'acquittee' && (
          <View style={s.watermarkBox} fixed>
            <Text style={s.watermarkText}>ACQUITTÉE</Text>
          </View>
        )}
        <Header data={data} mode={mode} />
        <BlocsClientChantier data={data} />
        <Tableau data={data} />
        <Recap data={data} mode={mode} />
        <Conditions data={data} mode={mode} />
        {mode === 'devis' ? <SignatureDevis data={data} /> : <PiedFacture data={data} mode={mode} />}
        <Footer company={data.company} />
      </Page>
    </Document>
  )
}
