import Link from 'next/link'
import { MainLayout } from '@/components/layout/main-layout'
import { ListFilters } from '@/components/devis/list-filters'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Plus, Mail, Phone, MapPin, Users } from 'lucide-react'
import { listClients } from '@/app/actions/clients'
import { ZCompany } from '@/lib/types'
import { cn } from '@/lib/utils'

export const dynamic = 'force-dynamic'

interface SP { company?: string; q?: string }

function initials(nom: string) {
  return nom.split(' ').slice(0, 2).map((s) => s[0]?.toUpperCase()).join('')
}

export default async function ClientsPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams
  const company = ZCompany.safeParse(sp.company).success ? (sp.company as 'OIB' | 'BAB') : undefined
  const clients = await listClients(company, sp.q)

  return (
    <MainLayout>
      <div className="space-y-6 mt-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold">Clients</h2>
            <p className="text-sm text-muted-foreground">{clients.length} client(s) · filtre {company || 'tous'}</p>
          </div>
          <Button asChild className="bg-[#003A70] hover:bg-[#003A70]/90">
            <Link href="/clients/nouveau"><Plus className="h-4 w-4 mr-2" />Nouveau client</Link>
          </Button>
        </div>

        <ListFilters placeholder="Rechercher (nom, email, ville)…" />

        <Card className="border-0 shadow-sm">
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nom</TableHead>
                  <TableHead>Société</TableHead>
                  <TableHead>Contact</TableHead>
                  <TableHead>Adresse</TableHead>
                  <TableHead className="text-right">Devis</TableHead>
                  <TableHead className="text-right">Factures</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {clients.length === 0 && (
                  <TableRow><TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                    <Users className="h-8 w-8 mx-auto mb-2 opacity-40" />
                    Aucun client. <Link href="/clients/nouveau" className="underline">Ajouter</Link>
                  </TableCell></TableRow>
                )}
                {clients.map((c) => (
                  <TableRow key={c.id} className="hover:bg-muted/50">
                    <TableCell>
                      <Link href={`/clients/${c.id}`} className="flex items-center gap-3 hover:underline">
                        <Avatar className="h-8 w-8">
                          <AvatarFallback className={cn('text-xs font-bold text-white', c.company === 'OIB' ? 'bg-[#003A70]' : 'bg-[#E63900]')}>
                            {initials(c.nom)}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="text-sm font-medium">{c.nom}</p>
                          <p className="text-xs text-muted-foreground">{c.type}</p>
                        </div>
                      </Link>
                    </TableCell>
                    <TableCell>
                      <span className={cn('text-xs font-medium', c.company === 'OIB' ? 'text-[#003A70]' : 'text-[#E63900]')}>{c.company}</span>
                    </TableCell>
                    <TableCell className="text-sm">
                      {c.email && <p className="flex items-center gap-1"><Mail className="h-3 w-3 opacity-50" />{c.email}</p>}
                      {c.telephone && <p className="flex items-center gap-1 text-muted-foreground"><Phone className="h-3 w-3 opacity-50" />{c.telephone}</p>}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {c.adresse && <p className="flex items-center gap-1"><MapPin className="h-3 w-3 opacity-50" />{c.codePostal} {c.ville}</p>}
                    </TableCell>
                    <TableCell className="text-right text-sm">{c._count.devis}</TableCell>
                    <TableCell className="text-right text-sm">{c._count.factures}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </MainLayout>
  )
}
