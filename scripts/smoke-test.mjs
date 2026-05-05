#!/usr/bin/env node
/**
 * Smoke test post-déploiement.
 *
 * Usage :
 *   node scripts/smoke-test.mjs https://votre-app.vercel.app
 *
 * Vérifie en 30 sec que les routes principales répondent correctement.
 * À lancer après chaque déploiement avant d'utiliser l'app pour de vrai.
 */

const BASE = process.argv[2] || 'http://localhost:3000'
console.log(`\n🔍 Smoke test sur ${BASE}\n`)

const tests = [
  { name: 'Dashboard',         path: '/',                  expect: 200 },
  { name: 'Liste devis',       path: '/devis',             expect: 200 },
  { name: 'Liste factures',    path: '/factures',          expect: 200 },
  { name: 'Liste clients',     path: '/clients',           expect: 200 },
  { name: 'Liste paiements',   path: '/paiements',         expect: 200 },
  { name: 'Liste rapports',    path: '/rapports',          expect: 200 },
  { name: 'Dossiers',          path: '/dossiers',          expect: 200 },
  { name: 'Modèles',           path: '/modeles',           expect: 200 },
  { name: 'Statistiques',      path: '/statistiques',      expect: 200 },
  { name: 'Paramètres',        path: '/parametres',        expect: 200 },
  { name: 'Vue mobile',        path: '/m',                 expect: 200 },
  { name: 'Vue mobile upload', path: '/m/upload',          expect: 200 },
  { name: 'Vue mobile msgs',   path: '/m/messages',        expect: 200 },
  { name: 'Sync Gmail',        path: '/gmail-sync',        expect: 200 },
  { name: 'Création client',   path: '/clients/nouveau',   expect: 200 },
  { name: 'Création devis',    path: '/devis/nouveau',     expect: 200 },
  { name: 'Création facture',  path: '/factures/nouveau',  expect: 200 },
  { name: '404 inexistant',    path: '/route-inexistante', expect: 404 },
]

let okCount = 0
let koCount = 0
const failures = []

for (const t of tests) {
  const url = `${BASE}${t.path}`
  const start = Date.now()
  try {
    const r = await fetch(url, { redirect: 'manual' })
    const ms = Date.now() - start
    const ok = r.status === t.expect || (t.expect === 200 && r.status >= 300 && r.status < 400)
    if (ok) {
      okCount++
      console.log(`  ✅ ${t.name.padEnd(22)} ${r.status} ${ms}ms`)
    } else {
      koCount++
      const detail = `${t.path} → attendu ${t.expect}, reçu ${r.status}`
      failures.push(detail)
      console.log(`  ❌ ${t.name.padEnd(22)} ${r.status} ${ms}ms ${t.path}`)
    }
  } catch (e) {
    koCount++
    failures.push(`${t.path} → ${e.message}`)
    console.log(`  ❌ ${t.name.padEnd(22)} CRASH ${e.message}`)
  }
}

console.log('')
console.log(`Résultat : ${okCount} OK / ${koCount} KO sur ${tests.length} tests`)
if (koCount > 0) {
  console.log('\nÉchecs :')
  failures.forEach((f) => console.log(`  · ${f}`))
  process.exit(1)
}
console.log('\n🎉 Tout est en ligne et fonctionnel.\n')
