/**
 * Catalogue des prestations OIB / BAB Assainissement avec fourchettes de prix.
 * Source : grille tarifaire métier 2025-2026 + observations de devis Badr.
 *
 * Utilisé pour :
 * - Suggérer des prix réalistes à l'IA (extraction rapport)
 * - Permettre d'ajouter rapidement une prestation classique au devis
 * - Régler un slider Complexité chantier qui pioche dans la fourchette
 */

export type Complexite = 'simple' | 'moyen' | 'complexe'

export interface Prestation {
  code: string                    // SLUG unique
  designation: string             // libellé qui apparaîtra sur le devis
  description?: string            // précision (DTU, norme, méthode)
  categorie: 'reseau_eu' | 'reseau_ep' | 'anc' | 'inspection' | 'curage' | 'terrassement' | 'regard' | 'urgence_sous_traitee' | 'divers'
  unite: 'forfait' | 'u' | 'ml' | 'm²' | 'm³' | 'h' | 'jour'
  prixBas: number
  prixMoyen: number
  prixHaut: number
  // Mots-clés rapport qui permettent de matcher cette prestation automatiquement
  matchKeywords: string[]
}

export const CATALOG: Prestation[] = [
  // === ANC (assainissement non collectif) ===
  {
    code: 'anc_etude_g2', designation: 'Étude de sol G2 (perméabilité + sondages)',
    description: 'Préalable obligatoire à la conception du dispositif ANC',
    categorie: 'anc', unite: 'forfait',
    prixBas: 750, prixMoyen: 950, prixHaut: 1400,
    matchKeywords: ['etude de sol', 'g2', 'perméabilité', 'sondages tariere'],
  },
  {
    code: 'anc_fosse_3000', designation: 'Fourniture et pose fosse toutes eaux 3000 L béton',
    categorie: 'anc', unite: 'u',
    prixBas: 1500, prixMoyen: 1850, prixHaut: 2400,
    matchKeywords: ['fosse toutes eaux', 'fosse 3000', 'remplacement fosse'],
  },
  {
    code: 'anc_microstation', designation: 'Microstation agréée 4 EH (Tricel/Premier Tech)',
    description: 'Filière compacte agréée arrêté 7/9/2009',
    categorie: 'anc', unite: 'u',
    prixBas: 4500, prixMoyen: 5500, prixHaut: 7000,
    matchKeywords: ['microstation', 'station compacte', 'station autonome'],
  },
  {
    code: 'anc_filtre_sable', designation: 'Filtre à sable vertical drainé 25 m²',
    description: 'Selon DTU 64.1 et résultats étude de sol',
    categorie: 'anc', unite: 'm²',
    prixBas: 180, prixMoyen: 220, prixHaut: 280,
    matchKeywords: ['filtre a sable', 'filtre sable', 'sable drainé'],
  },
  {
    code: 'anc_bac_graisses', designation: 'Bac à graisses 200 L',
    categorie: 'anc', unite: 'u',
    prixBas: 320, prixMoyen: 380, prixHaut: 480,
    matchKeywords: ['bac a graisses', 'bac graisse'],
  },
  {
    code: 'anc_tranchee', designation: "Tranchée d'infiltration superficielle",
    description: 'Lit drainant + tuyaux d\'épandage 100 mm',
    categorie: 'anc', unite: 'ml',
    prixBas: 75, prixMoyen: 95, prixHaut: 130,
    matchKeywords: ['tranchee infiltration', 'epandage', 'lit drainant'],
  },
  {
    code: 'anc_poste_relevage', designation: 'Poste de relevage / pompe ANC',
    categorie: 'anc', unite: 'u',
    prixBas: 1200, prixMoyen: 1600, prixHaut: 2200,
    matchKeywords: ['poste de relevage', 'pompe relevage', 'pompage ANC'],
  },
  {
    code: 'anc_vidange', designation: 'Vidange + neutralisation fosse existante',
    categorie: 'anc', unite: 'forfait',
    prixBas: 280, prixMoyen: 380, prixHaut: 550,
    matchKeywords: ['vidange', 'neutralisation', 'comblement fosse'],
  },

  // === Réseaux EU/EP ===
  {
    code: 'reseau_pvc_cr8_160', designation: 'Fourniture + pose PVC CR8 Ø160 sur lit de sable',
    categorie: 'reseau_eu', unite: 'ml',
    prixBas: 32, prixMoyen: 38, prixHaut: 55,
    matchKeywords: ['pvc cr8', 'pvc 160', 'canalisation eu', 'remplacement canalisation'],
  },
  {
    code: 'reseau_pvc_cr8_100', designation: 'Fourniture + pose PVC CR8 Ø100 sur lit de sable',
    categorie: 'reseau_eu', unite: 'ml',
    prixBas: 26, prixMoyen: 32, prixHaut: 45,
    matchKeywords: ['pvc 100', 'canalisation 100'],
  },
  {
    code: 'reseau_separation_ep', designation: 'Séparation et détournement descente EP',
    description: 'Vers système d\'infiltration ou réseau EP existant',
    categorie: 'reseau_ep', unite: 'u',
    prixBas: 280, prixMoyen: 350, prixHaut: 500,
    matchKeywords: ['descente ep', 'separation ep', 'detournement ep', 'descente raccordée eu'],
  },
  {
    code: 'reseau_te_visite_ep', designation: 'Té de visite ou regard en pied de gouttière',
    categorie: 'reseau_ep', unite: 'u',
    prixBas: 280, prixMoyen: 350, prixHaut: 480,
    matchKeywords: ['te de visite', 'regard pied gouttiere', 'culotte ep'],
  },
  {
    code: 'reseau_puisard', designation: 'Puisard d\'infiltration ou tranchée drainante',
    description: 'Gestion EP à la parcelle',
    categorie: 'reseau_ep', unite: 'forfait',
    prixBas: 1100, prixMoyen: 1500, prixHaut: 2100,
    matchKeywords: ['puisard', 'tranchee drainante', 'infiltration ep', 'gestion eaux pluviales'],
  },
  {
    code: 'reseau_condamnation_siphon', designation: 'Condamnation siphon de sol raccordé EU',
    categorie: 'reseau_eu', unite: 'u',
    prixBas: 180, prixMoyen: 250, prixHaut: 380,
    matchKeywords: ['siphon de sol', 'condamnation siphon'],
  },

  // === Regards ===
  {
    code: 'regard_eu_simple', designation: 'Création regard EU 40×40 cm + tampon B125',
    categorie: 'regard', unite: 'u',
    prixBas: 350, prixMoyen: 800, prixHaut: 1650,
    matchKeywords: ['regard eu', 'regard branchement', 'regard limite propriete', 'creation regard'],
  },
  {
    code: 'regard_ep', designation: 'Création regard EP 40×40 cm + tampon',
    categorie: 'regard', unite: 'u',
    prixBas: 350, prixMoyen: 700, prixHaut: 1500,
    matchKeywords: ['regard ep', 'regard eau pluviale'],
  },
  {
    code: 'regard_decanteur', designation: 'Regard décanteur / dégraisseur 80×80 cm',
    categorie: 'regard', unite: 'u',
    prixBas: 850, prixMoyen: 1200, prixHaut: 1800,
    matchKeywords: ['decanteur', 'degraisseur', 'regard 80'],
  },

  // === Inspection ===
  {
    code: 'itv_pavillon', designation: 'Inspection télévisée caméra HD pavillon',
    description: 'Rapport NF EN 13508-2',
    categorie: 'inspection', unite: 'forfait',
    prixBas: 700, prixMoyen: 1400, prixHaut: 2500,
    matchKeywords: ['inspection camera', 'itv', 'inspection televisee'],
  },
  {
    code: 'itv_lineaire', designation: 'Inspection caméra linéaire',
    categorie: 'inspection', unite: 'ml',
    prixBas: 4, prixMoyen: 6.5, prixHaut: 10,
    matchKeywords: ['inspection lineaire', 'camera ml'],
  },
  {
    code: 'test_etancheite', designation: "Test d'étanchéité branchement (fumée/colorant)",
    categorie: 'inspection', unite: 'forfait',
    prixBas: 280, prixMoyen: 450, prixHaut: 700,
    matchKeywords: ['test etancheite', 'fumee', 'colorant', 'controle branchement'],
  },

  // === Curage ===
  {
    code: 'curage_hp', designation: 'Curage haute pression réseau EU/EP',
    categorie: 'curage', unite: 'forfait',
    prixBas: 1800, prixMoyen: 3500, prixHaut: 6000,
    matchKeywords: ['curage', 'haute pression', 'hydrocurage'],
  },
  {
    code: 'curage_prealable', designation: 'Hydrocurage préalable à inspection',
    categorie: 'curage', unite: 'forfait',
    prixBas: 180, prixMoyen: 280, prixHaut: 450,
    matchKeywords: ['hydrocurage prealable', 'curage avant itv'],
  },

  // === Terrassement ===
  {
    code: 'terr_tranchee_meuble', designation: 'Ouverture tranchée Ø160 — terrain meuble',
    categorie: 'terrassement', unite: 'ml',
    prixBas: 55, prixMoyen: 65, prixHaut: 85,
    matchKeywords: ['tranchee meuble', 'ouverture tranchee'],
  },
  {
    code: 'terr_tranchee_dur', designation: 'Ouverture tranchée Ø160 — sol dur / dalle',
    categorie: 'terrassement', unite: 'ml',
    prixBas: 90, prixMoyen: 130, prixHaut: 180,
    matchKeywords: ['tranchee dur', 'tranchee dalle', 'sciage beton'],
  },
  {
    code: 'terr_remblai', designation: 'Remblaiement fouilles + évacuation terres + remise en état',
    categorie: 'terrassement', unite: 'forfait',
    prixBas: 280, prixMoyen: 380, prixHaut: 600,
    matchKeywords: ['remblai', 'evacuation terres', 'remise en etat'],
  },

  // === Divers ===
  {
    code: 'divers_majoration_acces', designation: "Majoration accès difficile / contrainte de chantier",
    categorie: 'divers', unite: 'forfait',
    prixBas: 250, prixMoyen: 450, prixHaut: 800,
    matchKeywords: ['acces difficile', 'contrainte', 'majoration'],
  },
  {
    code: 'divers_rapport', designation: 'Rapport écrit + envoi mairie / SPANC',
    categorie: 'divers', unite: 'forfait',
    prixBas: 50, prixMoyen: 80, prixHaut: 120,
    matchKeywords: ['rapport ecrit', 'envoi mairie', 'rapport spanc'],
  },
]

/**
 * Pioche un prix dans la fourchette selon la complexité.
 */
export function priceForComplexite(p: Prestation, c: Complexite): number {
  if (c === 'simple') return p.prixBas
  if (c === 'complexe') return p.prixHaut
  return p.prixMoyen
}

/**
 * Recherche dans le catalogue par mots-clés (utilisé par l'IA pour mapper
 * un désordre rapport → prestation standardisée).
 */
export function findPrestation(keyword: string): Prestation | undefined {
  const k = keyword.toLowerCase()
  return CATALOG.find((p) => p.matchKeywords.some((kw) => k.includes(kw)))
}

/**
 * Retourne les prestations d'une catégorie (pour les pickers UI).
 */
export function prestationsByCategorie(c: Prestation['categorie']): Prestation[] {
  return CATALOG.filter((p) => p.categorie === c)
}

export const CATEGORIE_LABELS: Record<Prestation['categorie'], string> = {
  reseau_eu: 'Réseau EU',
  reseau_ep: 'Réseau EP',
  anc: 'ANC (fosse, microstation)',
  inspection: 'Inspection caméra',
  curage: 'Curage',
  terrassement: 'Terrassement',
  regard: 'Regards',
  urgence_sous_traitee: 'Urgence (sous-traitée)',
  divers: 'Divers',
}
