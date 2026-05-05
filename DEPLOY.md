# Déploiement OIB / BAB AI Office

## 1. Supabase (DB + Storage) — 5 min

1. [supabase.com](https://supabase.com) → New project
   - Nom : `oib-bab-devis`
   - Region : `Europe (Paris)` ou `eu-west-3`
   - Database password : note-le bien (sera dans `DATABASE_URL`)
2. **Settings → Database → Connection string** → onglet **Connection pooling**
   - Mode : `Transaction` (port 6543)
   - Copie l'URL → c'est ton `DATABASE_URL`
3. Onglet **Direct connection** (port 5432) → copie l'URL → c'est ton `DIRECT_URL`
4. **Settings → API** → copie :
   - `Project URL` → `SUPABASE_URL`
   - `service_role` key (PAS l'anon, le service_role) → `SUPABASE_SERVICE_ROLE_KEY`
5. **Storage → New bucket**
   - Nom : `rapports`
   - Public : **NON** (private — on génère des URL signées)

## 2. Vercel — 5 min

1. [vercel.com](https://vercel.com) → New Project → import depuis GitHub (push le repo d'abord)
2. Framework : Next.js (auto)
3. **Environment Variables** (copier depuis `.env.example`) :

```
DATABASE_URL                = postgres://... (pooler 6543)
DIRECT_URL                  = postgres://... (direct 5432)
SUPABASE_URL                = https://xxx.supabase.co
SUPABASE_SERVICE_ROLE_KEY   = eyJ...
SUPABASE_BUCKET             = rapports
ANTHROPIC_API_KEY           = sk-ant-...
ANTHROPIC_MODEL             = claude-haiku-4-5-20251001
ANTHROPIC_VISION_MODEL      = claude-haiku-4-5-20251001
GMAIL_CLIENT_ID             = xxx.apps.googleusercontent.com
GMAIL_CLIENT_SECRET         = GOCSPX-xxx
GMAIL_REDIRECT_URI          = https://VOTRE-URL.vercel.app/api/gmail/callback
```

4. Deploy → ça lance `prisma migrate deploy` (créera toutes les tables) puis le build Next.

## 3. Google OAuth — ajouter URI prod (1 min)

1. [console.cloud.google.com](https://console.cloud.google.com) → ton projet → Identifiants → ton OAuth client web
2. **URI de redirection autorisés** → Ajouter :
   `https://VOTRE-URL.vercel.app/api/gmail/callback`
3. Sauvegarder

## 4. Premier deploy — vérifications

- Visite `https://VOTRE-URL.vercel.app` → dashboard charge
- **Sync Gmail** → connecter le compte → liste des emails entrants
- Importer 1 email → vérifier que le PDF apparaît bien (Supabase Storage)
- Cliquer le rapport → wizard → créer un devis → cliquer **PDF** → l'aperçu s'ouvre

## 5. Domaine custom (optionnel)

Vercel → Settings → Domains → ajouter `app.oib-bab.fr` (ou autre).
DNS : CNAME vers `cname.vercel-dns.com`.

## ⚠️ Limites connues à anticiper

- **OAuth Gmail mode Test** : refresh token valable **7 jours**. Tous les 7 jours, re-cliquer "Se connecter". Pour des tokens permanents → vérification Google (4-8 semaines).
- **Vercel Hobby (gratuit)** : 100 GB bande passante / mois (largement suffisant), fonctions serverless 60s max (déjà configuré dans `vercel.json`).
- **Supabase Free** : 500 Mo DB + 1 Go storage. Si ça déborde → Pro à 25$/mois.
- **App temporaire** : sera remplacée par un PDP conforme Factur-X courant 2027 pour les factures TPE/PME.
