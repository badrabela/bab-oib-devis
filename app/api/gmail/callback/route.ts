import { NextRequest, NextResponse } from 'next/server'
import { exchangeCode } from '@/lib/gmail'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
  const code = req.nextUrl.searchParams.get('code')
  const error = req.nextUrl.searchParams.get('error')
  if (error) return NextResponse.redirect(new URL(`/parametres?gmail=error&msg=${encodeURIComponent(error)}`, req.url))
  if (!code) return NextResponse.redirect(new URL('/parametres?gmail=missing_code', req.url))

  try {
    const { email } = await exchangeCode(code)
    return NextResponse.redirect(new URL(`/gmail-sync?gmail=connected&email=${encodeURIComponent(email)}`, req.url))
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'Erreur inconnue'
    return NextResponse.redirect(new URL(`/parametres?gmail=error&msg=${encodeURIComponent(msg)}`, req.url))
  }
}
