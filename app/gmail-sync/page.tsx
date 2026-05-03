import Link from 'next/link'
import { MainLayout } from '@/components/layout/main-layout'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Mail, AlertCircle, CheckCircle } from 'lucide-react'
import { isGmailConfigured, getConnectedAccount, listIncomingWithAttachments } from '@/lib/gmail'
import { GmailSyncList } from '@/components/devis/gmail-sync-list'

export const dynamic = 'force-dynamic'

export default async function GmailSyncPage() {
  const configured = isGmailConfigured()
  const account = configured ? await getConnectedAccount() : null

  let messages: Awaited<ReturnType<typeof listIncomingWithAttachments>> = []
  let listError: string | null = null
  if (configured && account) {
    try {
      messages = await listIncomingWithAttachments({ days: 30 })
    } catch (e) {
      listError = e instanceof Error ? e.message : 'Erreur Gmail'
    }
  }

  return (
    <MainLayout>
      <div className="space-y-6 mt-6">
        <div>
          <h2 className="text-2xl font-bold flex items-center gap-2">
            <Mail className="h-6 w-6 text-[#003A70]" /> Sync Gmail
          </h2>
          <p className="text-sm text-muted-foreground">
            Importer automatiquement les rapports reçus par email à <code className="text-xs">contact@</code>
          </p>
        </div>

        {!configured && (
          <Card className="border-amber-300 bg-amber-50">
            <CardContent className="p-4 space-y-2">
              <p className="font-medium text-amber-900">⚠️ OAuth Gmail non configuré</p>
              <p className="text-sm text-amber-800">Pour activer la sync, ajoute ces 3 variables dans <code>.env</code> :</p>
              <pre className="text-xs bg-white p-3 rounded border overflow-x-auto">{`GMAIL_CLIENT_ID="xxx.apps.googleusercontent.com"
GMAIL_CLIENT_SECRET="GOCSPX-xxx"
GMAIL_REDIRECT_URI="http://localhost:3000/api/gmail/callback"`}</pre>
              <p className="text-xs text-amber-800">
                Crée un projet sur <a className="underline" href="https://console.cloud.google.com/" target="_blank" rel="noopener noreferrer">Google Cloud Console</a> →
                APIs &amp; Services → activer Gmail API → Identifiants → OAuth client ID type &quot;Application Web&quot;.
              </p>
            </CardContent>
          </Card>
        )}

        {configured && !account && (
          <Card className="border-0 shadow-sm">
            <CardContent className="p-6 text-center space-y-4">
              <Mail className="h-12 w-12 mx-auto text-[#003A70]" />
              <div>
                <p className="font-medium">Aucun compte Gmail connecté</p>
                <p className="text-sm text-muted-foreground">Connecte le compte qui reçoit les rapports clients</p>
              </div>
              <Button asChild size="lg" className="bg-[#003A70] hover:bg-[#003A70]/90">
                <Link href="/api/gmail/auth">Se connecter à Gmail</Link>
              </Button>
            </CardContent>
          </Card>
        )}

        {account && (
          <Card className="border-0 shadow-sm bg-green-50">
            <CardContent className="p-3 flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm">
                <CheckCircle className="h-4 w-4 text-green-700" />
                <span className="font-medium">Connecté :</span>
                <code className="text-xs">{account.email}</code>
              </div>
              <Button asChild size="sm" variant="outline">
                <Link href="/api/gmail/auth">Reconnecter</Link>
              </Button>
            </CardContent>
          </Card>
        )}

        {listError && (
          <Card className="border-red-300 bg-red-50">
            <CardContent className="p-3 flex items-center gap-2 text-sm text-red-800">
              <AlertCircle className="h-4 w-4" /> {listError}
            </CardContent>
          </Card>
        )}

        {account && !listError && (
          <Card className="border-0 shadow-sm">
            <CardHeader>
              <CardTitle className="text-lg">Emails entrants avec PJ ({messages.length})</CardTitle>
              <p className="text-xs text-muted-foreground">30 derniers jours · Coche ceux à importer puis clique &quot;Importer&quot;</p>
            </CardHeader>
            <CardContent>
              <GmailSyncList messages={messages} />
            </CardContent>
          </Card>
        )}
      </div>
    </MainLayout>
  )
}
