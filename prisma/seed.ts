import { PrismaClient } from '@prisma/client'

const db = new PrismaClient()

async function main() {
  console.log('🌱 Seed OIB / BAB…')

  // --- Wipe (idempotence) ---
  await db.paiement.deleteMany()
  await db.facture.deleteMany()
  await db.ligneDevis.deleteMany()
  await db.devis.deleteMany()
  await db.rapport.deleteMany()
  await db.client.deleteMany()
  await db.modeleDocument.deleteMany()
  await db.signataire.deleteMany()
  await db.compteur.deleteMany()

  // --- Clients ---
  const dupont = await db.client.create({
    data: {
      company: 'OIB', type: 'particulier', nom: 'M. Dupont',
      email: 'dupont@email.com', telephone: '06 12 34 56 78',
      adresse: '15 rue des Lilas', codePostal: '93600', ville: 'Brancon',
    },
  })
  const sciHorizon = await db.client.create({
    data: {
      company: 'BAB', type: 'sci', nom: 'SCI Horizon',
      email: 'contact@sci-horizon.fr', telephone: '01 48 52 63 74',
      adresse: '8 avenue de la Gare', codePostal: '93420', ville: 'Villepinte',
      siren: '900000001',
    },
  })
  const martin = await db.client.create({
    data: {
      company: 'OIB', type: 'particulier', nom: 'M. Martin',
      email: 'martin.p@gmail.com', telephone: '06 98 76 54 32',
      adresse: '22 rue Jean Jaurès', codePostal: '93600', ville: 'Aulnay-sous-Bois',
    },
  })
  const blanc = await db.client.create({
    data: {
      company: 'OIB', type: 'particulier', nom: 'Mme Blanc',
      email: 'blanc@email.com', telephone: '06 11 22 33 44',
      adresse: '5 rue Pasteur', codePostal: '93100', ville: 'Montreuil',
    },
  })
  const leroy = await db.client.create({
    data: {
      company: 'BAB', type: 'particulier', nom: 'M. Leroy',
      email: 'leroy@email.com', telephone: '06 55 66 77 88',
      adresse: '12 rue Carnot', codePostal: '94160', ville: 'Saint-Mandé',
    },
  })

  // --- Rapports (mock — fichiers absents, on stocke juste les méta) ---
  await db.rapport.createMany({
    data: [
      {
        company: 'OIB', filename: 'DUPONT_SPANC.pdf', storagePath: 'uploads/seed/DUPONT_SPANC.pdf',
        mimeType: 'application/pdf', sizeBytes: 0, type: 'SPANC',
        status: 'non_traite', clientId: dupont.id,
        clientNom: 'M. Dupont', adresse: '15 rue des Lilas', ville: 'Brancon', codePostal: '93600',
      },
      {
        company: 'BAB', filename: 'ITV_SCI_HORIZON.pdf', storagePath: 'uploads/seed/ITV_SCI_HORIZON.pdf',
        mimeType: 'application/pdf', sizeBytes: 0, type: 'ITV',
        status: 'non_traite', clientId: sciHorizon.id,
        clientNom: 'SCI Horizon', adresse: '8 avenue de la Gare', ville: 'Villepinte', codePostal: '93420',
      },
      {
        company: 'OIB', filename: 'ETUDE_SOL_MARTIN.pdf', storagePath: 'uploads/seed/ETUDE_SOL_MARTIN.pdf',
        mimeType: 'application/pdf', sizeBytes: 0, type: 'EtudeSol',
        status: 'non_traite', clientId: martin.id,
        clientNom: 'M. Martin', adresse: '22 rue Jean Jaurès', ville: 'Aulnay-sous-Bois', codePostal: '93600',
      },
    ],
  })

  // --- Modèles ---
  await db.modeleDocument.createMany({
    data: [
      {
        nom: 'Devis SPANC Standard', type: 'devis',
        description: 'Modèle pour contrôle SPANC individuel',
        contenu: JSON.stringify({
          lignes: [
            { designation: 'Contrôle SPANC', quantite: 1, unite: 'forfait', prixUnitHT: 180 },
            { designation: 'Rapport et envoi mairie', quantite: 1, unite: 'forfait', prixUnitHT: 50 },
          ],
          conditions: 'Acompte 30% à la signature, solde à réception du rapport.',
        }),
      },
      {
        nom: 'Devis ITV Complet', type: 'devis',
        description: 'Inspection télévisée avec rapport détaillé',
        contenu: JSON.stringify({
          lignes: [
            { designation: 'Inspection télévisée', quantite: 1, unite: 'forfait', prixUnitHT: 350 },
            { designation: 'Hydrocurage préalable', quantite: 1, unite: 'forfait', prixUnitHT: 220 },
            { designation: 'Rapport DVD + écrit', quantite: 1, unite: 'forfait', prixUnitHT: 80 },
          ],
        }),
      },
      {
        nom: 'Devis Étude de sol', type: 'devis',
        description: 'Étude géotechnique pour assainissement non collectif',
        contenu: JSON.stringify({
          lignes: [
            { designation: 'Étude de sol G2', quantite: 1, unite: 'forfait', prixUnitHT: 950 },
            { designation: 'Sondages à la tarière', quantite: 3, unite: 'u', prixUnitHT: 120 },
            { designation: 'Test perméabilité Porchet', quantite: 2, unite: 'u', prixUnitHT: 90 },
          ],
        }),
      },
      {
        nom: 'Facture Acompte 30%', type: 'facture',
        description: "Facture d'acompte à 30% du montant total",
        contenu: JSON.stringify({ acompteRate: 30 }),
      },
      {
        nom: 'Facture Solde', type: 'facture',
        description: 'Facture de solde après travaux',
        contenu: JSON.stringify({ acompteRate: 70 }),
      },
    ],
  })

  // --- Signataire ---
  await db.signataire.create({
    data: {
      company: 'OIB', nom: 'Oussama Belaid', role: 'Gérant', email: 'contact@oib-assainissement.fr', isDefault: true,
    },
  })
  await db.signataire.create({
    data: {
      company: 'BAB', nom: 'Badr Belaid', role: 'Gérant', email: 'contact@bab-assainissement.fr', isDefault: true,
    },
  })

  console.log('✅ Seed terminé.')
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(() => db.$disconnect())
