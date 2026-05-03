# OIB / BAB AI Office

Application interne pour gérer les rapports terrain (SPANC, ITV, étude de sol), les devis et les factures des deux sociétés **OIB** (Aulnay-sous-Bois) et **BAB** (Saint-Mandé).

## Stack

- **Next.js 16** (App Router) + React 19 + TypeScript
- **Prisma** + SQLite (migrable Postgres)
- **shadcn/ui** + Tailwind v4
- **Zustand** (état UI), **react-hook-form** + **zod** (forms)
- **OpenAI GPT-4o-mini** (extraction PDF + assistant IA)
- **@react-pdf/renderer** (génération devis/facture)

## Setup

```bash
# 1. Dépendances
npm install

# 2. Variables d'env
cp .env.example .env.local
# édite .env.local et mets au minimum OPENAI_API_KEY

# 3. Base de données
npx prisma db push
npm run db:seed

# 4. Lancer
npm run dev
```

Ouvre http://localhost:3000

## Workflow métier

```
┌─────────────────┐    ┌──────────────┐    ┌────────────┐    ┌─────────┐
│ Upload PDF      │ →  │ Extraction   │ →  │ Devis      │ →  │ PDF +   │
│ rapport (SPANC, │    │ IA (Vision)  │    │ pré-rempli │    │ envoi   │
│ ITV, étude sol) │    │ → JSON       │    │ (validation│    │ client  │
│                 │    │              │    │ humaine)   │    │         │
└─────────────────┘    └──────────────┘    └────────────┘    └─────────┘
                                                  ↓
                                            ┌──────────┐    ┌─────────┐
                                            │ Facture  │ →  │ Paiement│
                                            │ acompte  │    │ encaissé│
                                            └──────────┘    └─────────┘
```

## Structure

```
app/
  actions/         # Server actions (CRUD, IA, PDF)
  api/             # API routes (streaming, webhooks)
  (routes)/        # Pages
components/
  dashboard/
  layout/
  ui/              # shadcn
lib/
  ai/              # OpenAI clients
  pdf/             # Générateurs PDF
  db.ts            # Prisma client
prisma/
  schema.prisma
  seed.ts
```

## Déploiement

- **Vercel** (recommandé) : zéro config, mais bascule la DB en Postgres (Supabase / Neon).
- **CF Pages** : besoin d'un adapter Next.js et d'un D1/Postgres distant.

Variables d'env à configurer côté hébergeur : voir `.env.example`.

## Sécurité

- L'app est interne. Pas d'accès public en prod sans auth.
- L'auth (Supabase Auth ou NextAuth) sera ajoutée avant ouverture aux équipes.
- Les PDF clients contiennent des données personnelles → respecter RGPD (durée de rétention, droit d'accès/suppression).
