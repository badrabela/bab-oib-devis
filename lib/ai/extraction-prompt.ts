/**
 * Prompt à coller dans Claude.ai / Comet / ChatGPT avec un PDF en pièce jointe
 * pour obtenir un JSON prêt à pré-remplir un devis OIB / BAB.
 *
 * Usage côté UI : bouton "Copier le prompt" → Badr le colle dans Claude.ai
 * avec le rapport en attaché → l'IA renvoie un JSON → Badr colle ce JSON
 * dans le champ "Coller JSON IA" → l'app crée un devis pré-rempli.
 */
import type { Company } from '@/lib/types'

export const EXTRACTION_JSON_SCHEMA = `{
  "type": "SPANC | ConformiteCollectif | ITV | EtudeSol | Autre",
  "client": {
    "nom": "string|null",
    "type": "particulier | pro | sci | mairie | null",
    "telephone": "string|null",
    "email": "string|null"
  },
  "adresse_intervention": {
    "rue": "string|null",
    "codePostal": "string|null",
    "ville": "string|null"
  },
  "date_intervention": "YYYY-MM-DD|null",
  "resume": "string (3-5 lignes max)",
  "recommandations": ["string", "..."],
  "conformite": "conforme | non_conforme | a_surveiller | inconnu",
  "objet_devis": "string court (ex: 'Mise en conformité réseau EU')",
  "travaux_proposes": [
    {
      "designation": "string",
      "description": "string|null",
      "quantite": 1,
      "unite": "forfait | u | h | m² | m³ | ml",
      "prixUnitHT": 0
    }
  ]
}`

export function buildExtractionPrompt(company: Company): string {
  const meta = company === 'OIB'
    ? "OIB Assainissement (Aulnay-sous-Bois, 93) — spécialité : ANC, terrassement, réseaux EU/EP, conformité SPANC, maîtrise d'œuvre."
    : "BAB Assainissement (Saint-Mandé, 94) — spécialité : mise en conformité, curage, inspection caméra, travaux planifiés."

  return `# Tu es l'assistant métier de ${meta}

Je te donne un **rapport terrain** (SPANC, ITV, étude de sol ou autre) en pièce jointe.

Ton job : **extraire les informations qui serviront à pré-remplir un devis** pour le client.

## Distinction TYPE — c'est CRITIQUE

- **SPANC** = Assainissement Non Collectif **uniquement**. Maison **NON raccordée** au réseau public (fosse toutes eaux, microstation, filtre à sable, tertre, lit d'épandage). Le contrôleur est un agent SPANC d'une collectivité.
- **ConformiteCollectif** = Assainissement Collectif. Maison **raccordée (ou à raccorder)** au réseau public d'égout. Sujets : branchement public, séparatif EU/EP, conformité de raccordement, test à la fumée/colorant/étanchéité du branchement. Souvent commandé par la régie / mairie / vente immobilière.
- **ITV** = Inspection Télévisée caméra. À utiliser uniquement si le rapport est centré sur l'inspection caméra (ANC ou collectif).
- **EtudeSol** = étude géotechnique (perméabilité, sondages tarière) — préalable obligatoire à un dispositif ANC.
- **Autre** = tout le reste.

> Règle de désambiguïsation : si le rapport mentionne "raccordement", "branchement public", "séparatif EU/EP", "réseau collectif", "conformité de branchement" → c'est **ConformiteCollectif**, JAMAIS SPANC. Si le rapport mentionne "fosse", "microstation", "filtre à sable", "tertre", "épandage", "ANC" → c'est **SPANC**.

## Règles strictes

1. **Réponds UNIQUEMENT en JSON valide**, conforme au schéma ci-dessous. Aucun texte avant ou après le JSON.
2. **N'invente rien.** Si une info est absente du rapport, mets \`null\`.
3. Pour \`travaux_proposes\` : déduis-les des recommandations du rapport. Estime des **prix HT marché France 2025-2026** uniquement si tu en es sûr ; sinon laisse \`prixUnitHT\` à 0 (Badr complétera).
4. **Ne mentionne JAMAIS d'urgence 24h/24 ou intervention rapide** (BAB ne fait pas d'urgence — sous-traitée). Le métier réel = mise en conformité, travaux planifiés.
5. Pour \`conformite\` : déduis-la des conclusions du rapport.
6. Pour \`objet_devis\` : phrase courte qui décrira le devis (ex. "Mise en conformité raccordement collectif", "Réhabilitation fosse toutes eaux", "Inspection ITV avec rapport").
7. Pour le **client** : extrais le nom du **propriétaire / titulaire** du rapport, pas l'inspecteur ni la collectivité.

## Schéma JSON attendu

\`\`\`json
${EXTRACTION_JSON_SCHEMA}
\`\`\`

## Exemple de sortie attendue

\`\`\`json
{
  "type": "SPANC",
  "client": {
    "nom": "M. DUPONT Jean",
    "type": "particulier",
    "telephone": "06 12 34 56 78",
    "email": null
  },
  "adresse_intervention": {
    "rue": "15 rue des Lilas",
    "codePostal": "93600",
    "ville": "Brancon"
  },
  "date_intervention": "2026-04-23",
  "resume": "Contrôle SPANC d'une installation existante (fosse + tranchées d'épandage). Système non conforme : fosse sous-dimensionnée (1500L pour 5 EH), absence de bac à graisses, infiltration insuffisante. Travaux de réhabilitation préconisés sous 12 mois.",
  "recommandations": [
    "Remplacement fosse toutes eaux 3000L minimum",
    "Pose bac à graisses 200L",
    "Création nouveau dispositif de traitement (filtre à sable vertical drainé)",
    "Étude de sol G2 préalable à la conception"
  ],
  "conformite": "non_conforme",
  "objet_devis": "Mise en conformité installation ANC suite contrôle SPANC",
  "travaux_proposes": [
    {
      "designation": "Étude de sol G2 (perméabilité + sondages)",
      "description": "Préalable obligatoire à la conception du nouveau dispositif",
      "quantite": 1,
      "unite": "forfait",
      "prixUnitHT": 950
    },
    {
      "designation": "Fourniture et pose fosse toutes eaux 3000L béton",
      "description": null,
      "quantite": 1,
      "unite": "u",
      "prixUnitHT": 1850
    },
    {
      "designation": "Bac à graisses 200L",
      "description": null,
      "quantite": 1,
      "unite": "u",
      "prixUnitHT": 380
    },
    {
      "designation": "Filtre à sable vertical drainé 25 m²",
      "description": "Selon DTU 64.1 et résultats étude de sol",
      "quantite": 25,
      "unite": "m²",
      "prixUnitHT": 220
    },
    {
      "designation": "Terrassement, évacuation terres, remise en état",
      "description": null,
      "quantite": 1,
      "unite": "forfait",
      "prixUnitHT": 1200
    }
  ]
}
\`\`\`

Maintenant lis le rapport en pièce jointe et **réponds UNIQUEMENT par le JSON**.`
}
