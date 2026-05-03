import fs from 'node:fs'
import path from 'node:path'
import type { Company } from '@/lib/types'

/**
 * Cherche un logo carré pour OIB ou BAB.
 * Ordre de recherche :
 *   1. ENV {COMPANY}_LOGO_PATH (chemin absolu)
 *   2. /public/logo-oib.png ou /public/logo-bab.png (et variantes)
 *   3. /uploads/logos/logo-{key}.png
 * Retourne une data URL prête pour <Image> de @react-pdf/renderer,
 * ou null si introuvable (le template tombe alors sur le fallback texte).
 */
export function loadCompanyLogo(c: Company): string | null {
  const key = c === 'OIB' ? 'oib' : 'bab'
  const envPath = process.env[`${c}_LOGO_PATH`]
  const candidates = [
    envPath,
    path.resolve(process.cwd(), `public/logo-${key}.png`),
    path.resolve(process.cwd(), `public/logo-${key}.jpg`),
    path.resolve(process.cwd(), `public/logo-${key}.jpeg`),
    path.resolve(process.cwd(), `uploads/logos/logo-${key}.png`),
    path.resolve(process.cwd(), `uploads/logos/logo-${key}.jpg`),
  ].filter(Boolean) as string[]

  for (const p of candidates) {
    try {
      if (fs.existsSync(p)) {
        const buf = fs.readFileSync(p)
        const ext = path.extname(p).toLowerCase()
        const mime = ext === '.jpg' || ext === '.jpeg' ? 'image/jpeg' : 'image/png'
        return `data:${mime};base64,${buf.toString('base64')}`
      }
    } catch {
      /* ignore */
    }
  }
  return null
}
