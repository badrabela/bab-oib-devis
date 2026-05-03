'use client'

import { useState } from 'react'
import { MainLayout } from '@/components/layout/main-layout'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Switch } from '@/components/ui/switch'
import { Separator } from '@/components/ui/separator'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Key, User, Building, FileSignature, Bell, Shield, Save, Plus, Trash2 } from 'lucide-react'
import { useAppStore } from '@/lib/store'

const signataires = [
  { id: '1', nom: 'Badr Belaid', role: 'Directeur général', email: 'badr@oib-bab.fr' },
  { id: '2', nom: 'Sophie Martin', role: 'Responsable technique', email: 'sophie@oib-bab.fr' },
]

export default function ParametresPage() {
  const { currentCompany } = useAppStore()
  const [apiKeys, setApiKeys] = useState({
    openai: '••••••••••••••••',
    sendgrid: '••••••••••••••••',
  })

  return (
    <MainLayout>
      <div className="space-y-6 mt-6">
        {/* Page Header */}
        <div>
          <h2 className="text-2xl font-bold text-foreground">Paramètres</h2>
          <p className="text-sm text-muted-foreground">
            Configurez votre application et vos préférences
          </p>
        </div>

        {/* Tabs */}
        <Tabs defaultValue="api" className="space-y-6">
          <TabsList>
            <TabsTrigger value="api" className="gap-2">
              <Key className="h-4 w-4" />
              Clés API
            </TabsTrigger>
            <TabsTrigger value="signataires" className="gap-2">
              <FileSignature className="h-4 w-4" />
              Signataires
            </TabsTrigger>
            <TabsTrigger value="societe" className="gap-2">
              <Building className="h-4 w-4" />
              Société
            </TabsTrigger>
            <TabsTrigger value="notifications" className="gap-2">
              <Bell className="h-4 w-4" />
              Notifications
            </TabsTrigger>
          </TabsList>

          {/* API Keys Tab */}
          <TabsContent value="api" className="space-y-6">
            <Card className="border-0 shadow-sm">
              <CardHeader>
                <CardTitle className="text-lg">Clés API</CardTitle>
                <CardDescription>
                  Gérez vos clés API pour les intégrations externes
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-4">
                  <div className="grid gap-2">
                    <Label htmlFor="openai">OpenAI API Key</Label>
                    <div className="flex gap-2">
                      <Input
                        id="openai"
                        type="password"
                        value={apiKeys.openai}
                        onChange={(e) => setApiKeys({ ...apiKeys, openai: e.target.value })}
                        className="flex-1"
                      />
                      <Button variant="outline">Afficher</Button>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Utilisée pour l&apos;assistant IA et l&apos;analyse de rapports
                    </p>
                  </div>

                  <Separator />

                  <div className="grid gap-2">
                    <Label htmlFor="sendgrid">SendGrid API Key</Label>
                    <div className="flex gap-2">
                      <Input
                        id="sendgrid"
                        type="password"
                        value={apiKeys.sendgrid}
                        onChange={(e) => setApiKeys({ ...apiKeys, sendgrid: e.target.value })}
                        className="flex-1"
                      />
                      <Button variant="outline">Afficher</Button>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Utilisée pour l&apos;envoi d&apos;emails (devis, factures, relances)
                    </p>
                  </div>
                </div>

                <div className="flex justify-end">
                  <Button className="bg-[#003A70] hover:bg-[#003A70]/90 text-white">
                    <Save className="h-4 w-4 mr-2" />
                    Enregistrer les clés
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Signataires Tab */}
          <TabsContent value="signataires" className="space-y-6">
            <Card className="border-0 shadow-sm">
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="text-lg">Signataires autorisés</CardTitle>
                  <CardDescription>
                    Personnes habilitées à signer les devis et factures
                  </CardDescription>
                </div>
                <Button className="bg-[#003A70] hover:bg-[#003A70]/90 text-white">
                  <Plus className="h-4 w-4 mr-2" />
                  Ajouter
                </Button>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {signataires.map((signataire) => (
                    <div
                      key={signataire.id}
                      className="flex items-center justify-between p-4 rounded-lg bg-muted/50"
                    >
                      <div className="flex items-center gap-4">
                        <Avatar className="h-12 w-12">
                          <AvatarFallback className="bg-[#003A70] text-white">
                            {signataire.nom.split(' ').map(n => n[0]).join('')}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="font-medium">{signataire.nom}</p>
                          <p className="text-sm text-muted-foreground">{signataire.role}</p>
                          <p className="text-xs text-muted-foreground">{signataire.email}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Button variant="outline" size="sm">
                          Modifier
                        </Button>
                        <Button variant="ghost" size="icon" className="text-destructive">
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Société Tab */}
          <TabsContent value="societe" className="space-y-6">
            <Card className="border-0 shadow-sm">
              <CardHeader>
                <CardTitle className="text-lg">Informations société - {currentCompany}</CardTitle>
                <CardDescription>
                  Informations affichées sur vos documents officiels
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="grid gap-2">
                    <Label htmlFor="raison">Raison sociale</Label>
                    <Input
                      id="raison"
                      defaultValue={currentCompany === 'OIB' ? 'OIB SARL' : 'BAB SAS'}
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="siret">SIRET</Label>
                    <Input
                      id="siret"
                      defaultValue="123 456 789 00012"
                    />
                  </div>
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="adresse-soc">Adresse</Label>
                  <Input
                    id="adresse-soc"
                    defaultValue={currentCompany === 'OIB' ? '10 rue de la Paix, 93600 Aulnay-sous-Bois' : '5 avenue Foch, 94160 Saint-Mandé'}
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="grid gap-2">
                    <Label htmlFor="tel-soc">Téléphone</Label>
                    <Input id="tel-soc" defaultValue="01 48 XX XX XX" />
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="email-soc">Email</Label>
                    <Input id="email-soc" defaultValue={`contact@${currentCompany.toLowerCase()}-assainissement.fr`} />
                  </div>
                </div>
                <div className="flex justify-end">
                  <Button className="bg-[#003A70] hover:bg-[#003A70]/90 text-white">
                    <Save className="h-4 w-4 mr-2" />
                    Enregistrer
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Notifications Tab */}
          <TabsContent value="notifications" className="space-y-6">
            <Card className="border-0 shadow-sm">
              <CardHeader>
                <CardTitle className="text-lg">Préférences de notifications</CardTitle>
                <CardDescription>
                  Configurez quand et comment recevoir des alertes
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">Nouveau rapport reçu</p>
                    <p className="text-sm text-muted-foreground">
                      Notification quand un nouveau PDF est importé
                    </p>
                  </div>
                  <Switch defaultChecked />
                </div>
                <Separator />
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">Devis signé</p>
                    <p className="text-sm text-muted-foreground">
                      Notification quand un client signe un devis
                    </p>
                  </div>
                  <Switch defaultChecked />
                </div>
                <Separator />
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">Paiement reçu</p>
                    <p className="text-sm text-muted-foreground">
                      Notification quand un paiement est enregistré
                    </p>
                  </div>
                  <Switch defaultChecked />
                </div>
                <Separator />
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">Facture en retard</p>
                    <p className="text-sm text-muted-foreground">
                      Alerte quand une facture dépasse son échéance
                    </p>
                  </div>
                  <Switch defaultChecked />
                </div>
                <Separator />
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">Résumé hebdomadaire</p>
                    <p className="text-sm text-muted-foreground">
                      Email récapitulatif chaque lundi matin
                    </p>
                  </div>
                  <Switch />
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </MainLayout>
  )
}
