/**
 * Abstraction storage : local (fs) en dev, Supabase Storage en prod.
 *
 * Choix automatique :
 * - Si SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY définis → Supabase
 * - Sinon → filesystem local (./uploads/)
 *
 * Setup Supabase :
 * 1. supabase.com → New project → noter URL + service_role key
 * 2. Storage → New bucket "rapports" (Private)
 * 3. .env :
 *    SUPABASE_URL=https://xxx.supabase.co
 *    SUPABASE_SERVICE_ROLE_KEY=eyJ...
 *    SUPABASE_BUCKET=rapports
 */
import fs from 'node:fs/promises'
import path from 'node:path'
import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const LOCAL_DIR = process.env.UPLOADS_DIR || './uploads'
const BUCKET = process.env.SUPABASE_BUCKET || 'rapports'

let _supabase: SupabaseClient | null = null
function supabase(): SupabaseClient | null {
  const url = process.env.SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) return null
  if (_supabase) return _supabase
  _supabase = createClient(url, key, { auth: { persistSession: false } })
  return _supabase
}

export function isSupabaseStorage(): boolean {
  return supabase() !== null
}

/**
 * Upload un buffer. Retourne la "clé" qu'on stocke en DB (chemin storagePath).
 * - Local : chemin absolu sur disque
 * - Supabase : "company/sub/timestamp-id.ext" (relatif au bucket)
 */
export async function uploadFile(opts: {
  buffer: Buffer
  filename: string
  mimeType?: string
  subdir?: string  // ex: "OIB" ou "OIB/gmail"
}): Promise<string> {
  const ext = path.extname(opts.filename) || ''
  const id = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}${ext}`
  const sub = opts.subdir || ''

  const sb = supabase()
  if (sb) {
    const key = sub ? `${sub}/${id}` : id
    const { error } = await sb.storage.from(BUCKET).upload(key, opts.buffer, {
      contentType: opts.mimeType || 'application/octet-stream',
      upsert: false,
    })
    if (error) throw new Error(`Supabase upload : ${error.message}`)
    return `supabase://${BUCKET}/${key}`
  }

  // Fallback local
  const dir = path.resolve(LOCAL_DIR, sub)
  await fs.mkdir(dir, { recursive: true })
  const fullPath = path.join(dir, id)
  await fs.writeFile(fullPath, opts.buffer)
  return fullPath
}

/**
 * Lit un fichier. Accepte un chemin absolu local OU une clé "supabase://bucket/key".
 */
export async function readFile(storagePath: string): Promise<Buffer> {
  if (storagePath.startsWith('supabase://')) {
    const sb = supabase()
    if (!sb) throw new Error('Storage Supabase requis pour lire ce fichier')
    const m = storagePath.match(/^supabase:\/\/([^/]+)\/(.+)$/)
    if (!m) throw new Error('Clé Supabase invalide')
    const [, bucket, key] = m
    const { data, error } = await sb.storage.from(bucket).download(key)
    if (error || !data) throw new Error(`Supabase download : ${error?.message || 'pas de data'}`)
    return Buffer.from(await data.arrayBuffer())
  }
  // Local
  return await fs.readFile(storagePath)
}

/**
 * Supprime un fichier (best-effort).
 */
export async function deleteFile(storagePath: string): Promise<void> {
  if (storagePath.startsWith('supabase://')) {
    const sb = supabase()
    if (!sb) return
    const m = storagePath.match(/^supabase:\/\/([^/]+)\/(.+)$/)
    if (!m) return
    const [, bucket, key] = m
    await sb.storage.from(bucket).remove([key])
    return
  }
  try { await fs.unlink(storagePath) } catch { /* ignore */ }
}

/**
 * Génère une URL signée temporaire (Supabase) ou retourne null si local
 * (l'app servira via /api/rapports/[id]/file dans ce cas).
 */
export async function signedUrl(storagePath: string, expiresInSec = 300): Promise<string | null> {
  if (!storagePath.startsWith('supabase://')) return null
  const sb = supabase()
  if (!sb) return null
  const m = storagePath.match(/^supabase:\/\/([^/]+)\/(.+)$/)
  if (!m) return null
  const [, bucket, key] = m
  const { data, error } = await sb.storage.from(bucket).createSignedUrl(key, expiresInSec)
  if (error) return null
  return data.signedUrl
}
