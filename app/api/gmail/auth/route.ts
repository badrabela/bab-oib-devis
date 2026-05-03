import { NextResponse } from 'next/server'
import { buildAuthUrl, isGmailConfigured } from '@/lib/gmail'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET() {
  if (!isGmailConfigured()) {
    return new NextResponse(
      'Gmail OAuth non configuré. Ajoute GMAIL_CLIENT_ID, GMAIL_CLIENT_SECRET, GMAIL_REDIRECT_URI dans .env',
      { status: 500 },
    )
  }
  const url = buildAuthUrl()
  return NextResponse.redirect(url)
}
