/**
 * Intégration Gmail via googleapis OAuth2.
 *
 * Setup côté Badr (1 fois) :
 * 1. console.cloud.google.com → créer projet → activer Gmail API (read-only)
 * 2. Identifiants → OAuth client ID type "Application Web"
 *    URI de redirection : http://localhost:3000/api/gmail/callback
 *    (et l'URL de prod si déployé)
 * 3. Coller dans .env :
 *    GMAIL_CLIENT_ID=...
 *    GMAIL_CLIENT_SECRET=...
 *    GMAIL_REDIRECT_URI=http://localhost:3000/api/gmail/callback
 * 4. Aller sur /parametres/gmail → cliquer "Connecter Gmail" → autoriser
 *    → le refresh_token est stocké en DB (table ExternalAccount)
 */
import { google } from 'googleapis'
import { db } from './db'

const SCOPES = [
  'https://www.googleapis.com/auth/gmail.readonly',
  'https://www.googleapis.com/auth/gmail.modify', // pour labelliser "Importé OIB-App"
]

export function isGmailConfigured(): boolean {
  return !!(process.env.GMAIL_CLIENT_ID && process.env.GMAIL_CLIENT_SECRET && process.env.GMAIL_REDIRECT_URI)
}

export function getOAuthClient() {
  if (!isGmailConfigured()) {
    throw new Error('Gmail OAuth non configuré (voir lib/gmail.ts)')
  }
  return new google.auth.OAuth2(
    process.env.GMAIL_CLIENT_ID,
    process.env.GMAIL_CLIENT_SECRET,
    process.env.GMAIL_REDIRECT_URI,
  )
}

export function buildAuthUrl(): string {
  const client = getOAuthClient()
  return client.generateAuthUrl({
    access_type: 'offline',
    prompt: 'consent', // force le refresh_token
    scope: SCOPES,
  })
}

export async function exchangeCode(code: string): Promise<{ email: string }> {
  console.log('[exchangeCode] start, code length:', code?.length)
  const client = getOAuthClient()
  const { tokens } = await client.getToken(code)
  console.log('[exchangeCode] tokens received:', {
    has_access: !!tokens.access_token,
    has_refresh: !!tokens.refresh_token,
    expiry: tokens.expiry_date,
    scope: tokens.scope?.substring(0, 80),
  })
  client.setCredentials(tokens)

  // Récupère l'email du compte (via Gmail profile)
  const gmail = google.gmail({ version: 'v1', auth: client })
  const profile = await gmail.users.getProfile({ userId: 'me' })
  const email = profile.data.emailAddress!
  console.log('[exchangeCode] profile email:', email)

  // Sauvegarde — log explicite si ça plante
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const saved = await (db as any).externalAccount.upsert({
      where: { provider_email: { provider: 'gmail', email } },
      create: {
        provider: 'gmail',
        email,
        accessToken: tokens.access_token!,
        refreshToken: tokens.refresh_token || null,
        expiryDate: tokens.expiry_date ? BigInt(tokens.expiry_date) : null,
        scope: tokens.scope || null,
      },
      update: {
        accessToken: tokens.access_token!,
        refreshToken: tokens.refresh_token || undefined,
        expiryDate: tokens.expiry_date ? BigInt(tokens.expiry_date) : null,
        scope: tokens.scope || null,
      },
    })
    console.log('[exchangeCode] upsert OK, id:', saved.id, 'email:', saved.email)
  } catch (e) {
    console.error('[exchangeCode] UPSERT FAILED:', e instanceof Error ? e.message : e)
    console.error('[exchangeCode] error details:', e)
    throw e
  }

  return { email }
}

export async function getConnectedAccount() {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return await (db as any).externalAccount.findFirst({ where: { provider: 'gmail' }, orderBy: { updatedAt: 'desc' } })
}

export async function getGmailClient() {
  const account = await getConnectedAccount()
  if (!account) throw new Error('Aucun compte Gmail connecté')
  const client = getOAuthClient()
  client.setCredentials({
    access_token: account.accessToken,
    refresh_token: account.refreshToken,
    expiry_date: account.expiryDate ? Number(account.expiryDate) : undefined,
  })
  // Si le token a expiré, googleapis le rafraîchit automatiquement avec le refresh_token.
  // On capture le nouveau token.
  client.on('tokens', async (newTokens) => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await (db as any).externalAccount.update({
      where: { id: account.id },
      data: {
        accessToken: newTokens.access_token || account.accessToken,
        refreshToken: newTokens.refresh_token || account.refreshToken,
        expiryDate: newTokens.expiry_date ? BigInt(newTokens.expiry_date) : null,
      },
    })
  })
  return google.gmail({ version: 'v1', auth: client })
}

export interface GmailMessageSummary {
  id: string
  threadId: string
  subject: string
  from: string
  fromName: string
  fromEmail: string
  date: Date
  snippet: string
  hasAttachments: boolean
  attachments: Array<{ id: string; filename: string; mimeType: string; size: number }>
  alreadyImported: boolean
}

/**
 * Liste les emails entrants récents avec PJ (depuis Inbox + label customs).
 * Filtre : non envoyés par nous, max 30 jours.
 */
export async function listIncomingWithAttachments(opts: { days?: number; max?: number } = {}): Promise<GmailMessageSummary[]> {
  const days = opts.days ?? 30
  const max = opts.max ?? 50
  const gmail = await getGmailClient()

  const account = await getConnectedAccount()
  const myEmail = account?.email || ''

  // Query Gmail style : entrants avec PJ, max N jours, hors envois
  const query = [
    `-from:${myEmail}`,
    'has:attachment',
    `newer_than:${days}d`,
    '(filename:pdf OR filename:jpg OR filename:jpeg OR filename:png)',
  ].join(' ')

  const list = await gmail.users.messages.list({ userId: 'me', q: query, maxResults: max })
  const ids = (list.data.messages || []).map((m) => m.id!).filter(Boolean)

  // Récup en parallèle des messages (format metadata)
  const messages = await Promise.all(
    ids.map((id) => gmail.users.messages.get({ userId: 'me', id, format: 'full' })),
  )

  // Liste des déjà importés
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const imported = await (db as any).emailImported.findMany({
    where: { provider: 'gmail', externalId: { in: ids } },
    select: { externalId: true },
  })
  const importedSet = new Set(imported.map((i: { externalId: string }) => i.externalId))

  return messages.map((m) => {
    const msg = m.data
    const headers = msg.payload?.headers || []
    const h = (n: string) => headers.find((x) => x.name?.toLowerCase() === n.toLowerCase())?.value || ''
    const fromRaw = h('From')
    const fromMatch = fromRaw.match(/^(.+?)\s*<(.+?)>$/) || [null, fromRaw, fromRaw]
    const attachments: GmailMessageSummary['attachments'] = []
    function walk(parts: typeof msg.payload[]) {
      for (const p of parts || []) {
        if (p?.filename && p.filename.length > 0 && p.body?.attachmentId) {
          attachments.push({
            id: p.body.attachmentId,
            filename: p.filename,
            mimeType: p.mimeType || 'application/octet-stream',
            size: p.body.size || 0,
          })
        }
        if (p?.parts) walk(p.parts)
      }
    }
    walk(msg.payload?.parts || [])
    return {
      id: msg.id!,
      threadId: msg.threadId!,
      subject: h('Subject') || '(sans sujet)',
      from: fromRaw,
      fromName: (fromMatch[1] || fromRaw).trim().replace(/^"|"$/g, ''),
      fromEmail: (fromMatch[2] || fromRaw).trim(),
      date: msg.internalDate ? new Date(parseInt(msg.internalDate)) : new Date(),
      snippet: msg.snippet || '',
      hasAttachments: attachments.length > 0,
      attachments,
      alreadyImported: importedSet.has(msg.id!),
    }
  }).sort((a, b) => b.date.getTime() - a.date.getTime())
}

export async function downloadAttachment(messageId: string, attachmentId: string): Promise<Buffer> {
  const gmail = await getGmailClient()
  const att = await gmail.users.messages.attachments.get({ userId: 'me', messageId, id: attachmentId })
  const data = att.data.data || ''
  // base64url → Buffer
  return Buffer.from(data.replace(/-/g, '+').replace(/_/g, '/'), 'base64')
}
