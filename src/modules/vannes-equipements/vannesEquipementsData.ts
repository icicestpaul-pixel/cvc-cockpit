/**
 * Vannes et équipements : codes Cosmac, tables d'équivalences et kits de raccordement.
 * Sources : catalogue COSMAC (vannes papillon p. 260-261, brides p. 324, joints p. 326, tirants et écrous p. 325).
 * Les références « à compléter » attendent les codes Cosmac des familles non fournies.
 */

import { EQUIPEMENTS_2026 } from './catalogue2026';

export type FamilleId = 'papillons' | 'sphere' | 'soupape' | 'clapets' | 'filtres' | 'manchettes';

export type MontageType =
  | 'THREADED'
  | 'WAFER_LUG_CENTERING'
  | 'LUG_TAPPED'
  | 'FLANGED_STANDARD'
  | 'WAFER_CHECK_VALVE';

export type EquivalenceDn = { dn: number; inches: string | null; innerMm: number; outerMm: number };

export const DIAMETER_EQUIVALENCES: EquivalenceDn[] = [
  { dn: 8, inches: '1/4"', innerMm: 8, outerMm: 13.5 },
  { dn: 10, inches: '3/8"', innerMm: 10, outerMm: 17.2 },
  { dn: 15, inches: '1/2"', innerMm: 15, outerMm: 21.7 },
  { dn: 20, inches: '3/4"', innerMm: 20, outerMm: 26.9 },
  { dn: 25, inches: '1"', innerMm: 25, outerMm: 33.7 },
  { dn: 32, inches: '1"1/4', innerMm: 32, outerMm: 42.4 },
  { dn: 40, inches: '1"1/2', innerMm: 40, outerMm: 48.3 },
  { dn: 50, inches: '2"', innerMm: 50, outerMm: 60.3 },
  { dn: 65, inches: '2"1/2', innerMm: 60, outerMm: 76.1 },
  { dn: 80, inches: '3"', innerMm: 80, outerMm: 88.9 },
  { dn: 100, inches: '4"', innerMm: 102, outerMm: 114.3 },
  { dn: 125, inches: '5"', innerMm: 125, outerMm: 139.7 },
  { dn: 150, inches: '6"', innerMm: 150, outerMm: 168.3 },
  { dn: 200, inches: '8"', innerMm: 200, outerMm: 219.1 },
  { dn: 250, inches: '10"', innerMm: 250, outerMm: 273.0 },
  { dn: 300, inches: '12"', innerMm: 300, outerMm: 323.9 },
];

export const EQUIVALENCE_PAR_DN: Record<number, EquivalenceDn> = Object.fromEntries(
  DIAMETER_EQUIVALENCES.map((e) => [e.dn, e]),
);

export const FAMILLES: { id: FamilleId; label: string; hint: string }[] = [
  { id: 'papillons', label: 'Vannes papillons', hint: 'Oreilles de centrage, oreilles taraudées, motorisées' },
  { id: 'sphere', label: 'Vannes à sphère & Antithermosiphon', hint: 'Taraudées laiton ou inox' },
  { id: 'soupape', label: 'Robinets à soupape & Vannes à opercule', hint: 'Taraudés bronze / laiton, fonte à brides PN16' },
  { id: 'clapets', label: 'Clapets de non-retour', hint: 'Taraudés, fonte à brides, sandwich double battants' },
  { id: 'filtres', label: 'Filtres à tamis', hint: 'Taraudés laiton, fonte à brides PN16 ACS' },
  { id: 'manchettes', label: 'Manchettes d’écartement', hint: 'À brides NF 29323 et DIN 3202 F4 avec purge' },
];

export const MONTAGE_LABELS: Record<MontageType, string> = {
  THREADED: 'Taraudé',
  WAFER_LUG_CENTERING: 'Oreilles de centrage (Wafer)',
  LUG_TAPPED: 'Oreilles taraudées (Lug)',
  FLANGED_STANDARD: 'À brides',
  WAFER_CHECK_VALVE: 'Entre-brides sandwich',
};

/** Texte d'aide du montage dans le configurateur (règles A à E). */
export const MONTAGE_KIT: Record<MontageType, string> = {
  THREADED: 'Produit taraudé : aucun kit de raccordement.',
  WAFER_LUG_CENTERING: 'Kit automatique : 2 brides + tirants + écrous. Aucun joint : l’étanchéité est assurée par la manchette EPDM de la vanne papillon.',
  LUG_TAPPED: 'Kit automatique : 2 brides + vis H TH 6.8 (une vis par trou et par côté). Aucun joint : étanchéité par la manchette EPDM.',
  FLANGED_STANDARD: 'Kit automatique : 2 brides + 2 joints fibre ACS rose 2 mm + boulons TH 6.8 pour les 2 brides.',
  WAFER_CHECK_VALVE: 'Kit automatique : 2 brides + 2 joints fibre ACS rose 2 mm + tirants et écrous. Longueur des tirants à confirmer selon l’épaisseur du clapet.',
};

/** Infobulle de la ligne « 0 × Joint » selon le montage. */
export const JOINT_SANS: Partial<Record<MontageType, string>> = {
  WAFER_LUG_CENTERING: 'Sans joint : étanchéité assurée par la manchette EPDM de la vanne papillon',
  LUG_TAPPED: 'Sans joint : étanchéité assurée par la manchette EPDM de la vanne papillon',
  WAFER_CHECK_VALVE: 'Joints retirés à ta demande. Recoche l’option pour remettre 2 joints fibre ACS rose.',
};

// Joints fibre ACS rose 2 mm (à l'unité) - Nord Picardie Joints
export const JOINTS_ACS_ROSE: Record<number, { cosmac: string; ref: string; dim: string; label: string }> = {
  25: { cosmac: 'F005AQ', ref: '325', dim: '34x71', label: 'Joint fibre ACS rose 2 mm DN25' },
  32: { cosmac: 'F005AR', ref: '326', dim: '43x82', label: 'Joint fibre ACS rose 2 mm DN32' },
  40: { cosmac: 'F005AS', ref: '327', dim: '49x92', label: 'Joint fibre ACS rose 2 mm DN40' },
  50: { cosmac: 'F005AT', ref: '328', dim: '61x107', label: 'Joint fibre ACS rose 2 mm DN50' },
  65: { cosmac: 'F005AU', ref: '329', dim: '77x127', label: 'Joint fibre ACS rose 2 mm DN65' },
  80: { cosmac: 'F005AV', ref: '330', dim: '89x142', label: 'Joint fibre ACS rose 2 mm DN80' },
  100: { cosmac: 'F005AW', ref: '331', dim: '115x162', label: 'Joint fibre ACS rose 2 mm DN100' },
  125: { cosmac: 'F005AX', ref: '332', dim: '141x192', label: 'Joint fibre ACS rose 2 mm DN125' },
  150: { cosmac: 'F005AY', ref: '333', dim: '169x218', label: 'Joint fibre ACS rose 2 mm DN150' },
  200: { cosmac: 'F005AZ', ref: '335', dim: '220x273', label: 'Joint fibre ACS rose 2 mm DN200' },
};

export type BrideItem = { cosmac: string; ref: string; pn: string; trous?: number };

export type BrideFamille = { label: string; marque: string; items: Record<number, BrideItem>; /** Brides percées PN10, à partir du DN200. */ itemsPn10?: Record<number, BrideItem> };

export type BrideType = 'collerette_11B1' | 'collerette_ez' | 'plate_01A' | 'taraudee_din' | 'taraudee_bsp';

// Brides Sferaco (collerette à souder type 11/B1 par défaut, plate 01/A, taraudée DIN)
export const FLANGES_CATALOG: Record<BrideType, BrideFamille> = {
  collerette_11B1: {
    label: 'Bride à collerette à souder type 11/B1',
    marque: 'Sferaco',
    items: {
      15: { cosmac: 'F31460', ref: '2100015', pn: '10/40' },
      20: { cosmac: 'F31461', ref: '2100020', pn: '10/40' },
      25: { cosmac: 'F31462', ref: '2100025', pn: '10/40' },
      32: { cosmac: 'F04072', ref: '2100032', pn: '10/40' },
      40: { cosmac: 'F04073', ref: '2100040', pn: '10/40' },
      50: { cosmac: 'F04074', ref: '2100050', pn: '10/16' },
      65: { cosmac: 'F04075', ref: '2100065', pn: '10/16' },
      80: { cosmac: 'F04076', ref: '2100080', pn: '10/16' },
      100: { cosmac: 'F30077', ref: '2100100', pn: '10/16' },
      125: { cosmac: 'F19326', ref: '2100125', pn: '10/16' },
      150: { cosmac: 'F04069', ref: '2100150', pn: '10/16' },
      200: { cosmac: 'F31309', ref: '2100200', pn: '16' },
      250: { cosmac: 'F31310', ref: '2100250', pn: '16' },
      300: { cosmac: 'F31311', ref: '2100300', pn: '16' },
    },
  },
  plate_01A: {
    label: 'Bride plate à souder type 01/A',
    marque: 'Sferaco',
    items: {
      40: { cosmac: 'F27115', ref: '2121040', pn: '10/16' },
      50: { cosmac: 'F27804', ref: '2121050', pn: '10/16' },
      65: { cosmac: 'F27805', ref: '2121065', pn: '10/16' },
      80: { cosmac: 'F27806', ref: '2121080', pn: '10/16' },
      100: { cosmac: 'F26353', ref: '2121101', pn: '10/16' },
      125: { cosmac: 'F27807', ref: '2121126', pn: '10/16' },
      200: { cosmac: 'F27810', ref: '2121201', pn: '16' },
      250: { cosmac: 'F27812', ref: '2121251', pn: '16' },
    },
    itemsPn10: {
      200: { cosmac: 'F27809', ref: '2121200', pn: '10' },
      250: { cosmac: 'F27811', ref: '2121250', pn: '10' },
    },
  },
  collerette_ez: {
    label: 'Bride à collerette EZ à souder type 11/B1',
    marque: 'Sferaco',
    items: {
      40: { cosmac: 'F25327', ref: '2153040', pn: '10/40' },
      50: { cosmac: 'F15342', ref: '2153050', pn: '10/16' },
      65: { cosmac: 'F15343', ref: '2153065', pn: '10/16' },
      80: { cosmac: 'F26354', ref: '2153080', pn: '10/16' },
      100: { cosmac: 'F15340', ref: '2153100', pn: '10/16' },
      125: { cosmac: 'F11893', ref: '2153125', pn: '10/16' },
      150: { cosmac: 'F15341', ref: '2153150', pn: '10/16' },
    },
  },
  taraudee_bsp: {
    label: 'Bride taraudée BSP face surélevée type 13/B1',
    marque: 'Sferaco',
    items: {
      25: { cosmac: 'F31586', ref: '2123025', pn: '10/40' },
      32: { cosmac: 'F31434', ref: '2123032', pn: '10/40' },
      40: { cosmac: 'F31435', ref: '2123040', pn: '10/40' },
      50: { cosmac: 'F31436', ref: '2123050', pn: '10/16' },
      65: { cosmac: 'F31437', ref: '2123065', pn: '10/16', trous: 4 },
      80: { cosmac: 'F31438', ref: '2123080', pn: '10/16' },
      100: { cosmac: 'F31439', ref: '2123100', pn: '10/16' },
    },
  },
  taraudee_din: {
    label: 'Bride taraudée DIN PN 10/16',
    marque: 'Sferaco',
    items: {
      32: { cosmac: 'F15392', ref: 'F566G032', pn: '10/16' },
      40: { cosmac: 'F15393', ref: 'F566G040', pn: '10/16' },
      50: { cosmac: 'F09261', ref: 'F566G050', pn: '10/16' },
      65: { cosmac: 'F09262', ref: 'F566G065', pn: '10/16' },
      80: { cosmac: 'F09263', ref: 'F566G080', pn: '10/16' },
      100: { cosmac: 'F15390', ref: 'F566G100', pn: '10/16' },
    },
  },
};

export const BRIDES_LABELS: Record<BrideType, string> = {
  collerette_11B1: 'Collerette 11/B1',
  collerette_ez: 'Collerette EZ 11/B1',
  plate_01A: 'Plate 01/A',
  taraudee_din: 'Taraudée DIN',
  taraudee_bsp: 'Taraudée BSP 13/B1',
};

export type Pn = 'PN10' | 'PN16';

export type TirantRegle = { qty: number; dim: string; cosmac: string; ref: string; m: 16 | 20 | 24 };

/** Tirants zingués (sans écrous), quantité pour 1 montage, par DN et par PN. */
export const WAFER_TIE_RODS: Record<number, Record<Pn, TirantRegle>> = {
  32: { PN10: { qty: 4, dim: '16x110', cosmac: 'F14881', ref: 'ADX16110Z', m: 16 }, PN16: { qty: 4, dim: '16x110', cosmac: 'F14881', ref: 'ADX16110Z', m: 16 } },
  40: { PN10: { qty: 4, dim: '16x110', cosmac: 'F14881', ref: 'ADX16110Z', m: 16 }, PN16: { qty: 4, dim: '16x110', cosmac: 'F14881', ref: 'ADX16110Z', m: 16 } },
  50: { PN10: { qty: 4, dim: '16x120', cosmac: 'F27127', ref: 'ADX16130Z', m: 16 }, PN16: { qty: 4, dim: '16x120', cosmac: 'F27127', ref: 'ADX16130Z', m: 16 } },
  65: { PN10: { qty: 4, dim: '16x120', cosmac: 'F27127', ref: 'ADX16130Z', m: 16 }, PN16: { qty: 8, dim: '16x120', cosmac: 'F27127', ref: 'ADX16130Z', m: 16 } },
  80: { PN10: { qty: 8, dim: '16x130', cosmac: 'F27127', ref: 'ADX16130Z', m: 16 }, PN16: { qty: 8, dim: '16x130', cosmac: 'F27127', ref: 'ADX16130Z', m: 16 } },
  100: { PN10: { qty: 8, dim: '16x130', cosmac: 'F27127', ref: 'ADX16130Z', m: 16 }, PN16: { qty: 8, dim: '16x130', cosmac: 'F27127', ref: 'ADX16130Z', m: 16 } },
  125: { PN10: { qty: 8, dim: '16x140', cosmac: 'F14882', ref: 'ADX16140Z', m: 16 }, PN16: { qty: 8, dim: '16x140', cosmac: 'F14882', ref: 'ADX16140Z', m: 16 } },
  150: { PN10: { qty: 8, dim: '20x150', cosmac: 'F14884', ref: 'ADX20150Z', m: 20 }, PN16: { qty: 8, dim: '20x150', cosmac: 'F14884', ref: 'ADX20150Z', m: 20 } },
  200: { PN10: { qty: 8, dim: '20x160', cosmac: 'F14885', ref: 'ADX20170Z', m: 20 }, PN16: { qty: 12, dim: '20x160', cosmac: 'F14885', ref: 'ADX20170Z', m: 20 } },
  250: { PN10: { qty: 12, dim: '20x170', cosmac: 'F14885', ref: 'ADX20170Z', m: 20 }, PN16: { qty: 12, dim: '24x180', cosmac: 'F14886', ref: 'ADX24180Z', m: 24 } },
  300: { PN10: { qty: 12, dim: '20x180', cosmac: 'F14883', ref: 'ADX20200Z', m: 20 }, PN16: { qty: 12, dim: '24x190', cosmac: 'F14886', ref: 'ADX24180Z', m: 24 } },
};

/** Écrous hexagonaux zingués (LM Fixations), 2 par tirant. */
export const NUTS_BY_M: Record<number, { cosmac: string; ref: string; label: string; marque: string }> = {
  16: { cosmac: 'F14898', ref: 'EH16Z', label: 'Écrou hexagonal zingué M16', marque: 'LM Fixations' },
  20: { cosmac: 'F14899', ref: 'EH20Z', label: 'Écrou hexagonal zingué M20', marque: 'LM Fixations' },
  24: { cosmac: 'F14900', ref: 'EH24Z', label: 'Écrou hexagonal zingué M24', marque: 'LM Fixations' },
};

/** Alternative aux tirants : tige filetée zinguée de 1 m (TFZ, catalogue Cosmac 2014). */
export const THREADED_RODS: Record<number, { cosmac: string; label: string; marque: string }> = {
  16: { cosmac: 'F14911', label: 'Tige filetée zinguée 1 m M16 (TFZ16)', marque: 'Plafometal' },
  20: { cosmac: 'F14912', label: 'Tige filetée zinguée 1 m M20 (TFZ20)', marque: 'Plafometal' },
  24: { cosmac: 'F14913', label: 'Tige filetée zinguée 1 m M24 (TFZ24)', marque: 'LM Fixations' },
};

/** Boulon ou vis zingué TH 6.8 (LM Fixations), catalogue 2026-2027 p. 324. */
export type BoulonZingue = { dim: string; ref: string; cosmac: string; alerte?: string; /** Code absent du catalogue 2026-2027. */ ancien?: boolean };

const boulon = (dim: string, ref: string, cosmac: string, alerte?: string): BoulonZingue => ({ dim, ref, cosmac, alerte });
const lesDeux = (b: BoulonZingue): Record<Pn, BoulonZingue> => ({ PN10: b, PN16: b });

/**
 * Trous par bride (perçage EN 1092-1, PN10/PN16) : 4 jusqu'au DN65, 8 du DN80 au DN150,
 * puis 8 (PN10) ou 12 (PN16) au DN200, et 12 au DN250 et DN300.
 */
export const FLANGE_HOLES: Record<number, Record<Pn, number>> = {
  15: { PN10: 4, PN16: 4 }, 20: { PN10: 4, PN16: 4 }, 25: { PN10: 4, PN16: 4 },
  32: { PN10: 4, PN16: 4 }, 40: { PN10: 4, PN16: 4 }, 50: { PN10: 4, PN16: 4 },
  65: { PN10: 4, PN16: 8 }, 80: { PN10: 8, PN16: 8 }, 100: { PN10: 8, PN16: 8 },
  125: { PN10: 8, PN16: 8 }, 150: { PN10: 8, PN16: 8 },
  200: { PN10: 8, PN16: 12 }, 250: { PN10: 12, PN16: 12 }, 300: { PN10: 12, PN16: 12 },
};

/** Nombre de trous par bride pour un DN et un PN. */
export const trousParBride = (dn: number, pn: Pn): number => FLANGE_HOLES[dn]?.[pn] ?? 4;

// Boulonnerie zinguée TH 6.8, p. 324. Le M24x90 n'y figure pas : code du catalogue Cosmac 2014.
const B1250 = boulon('M12x50', 'B1250Z', 'F14888');
const B1660 = boulon('M16x60', 'B1660Z', 'F14891');
const B1670 = boulon('M16x70', 'B1670Z', 'F14892');
const B2080 = boulon('M20x80', 'B2080Z', 'F14894');
const B2490: BoulonZingue = { ...boulon('M24x90', 'B2490Z', 'F14895'), ancien: true };
const V1630 = boulon('M16x30', 'V1630Z', 'F14917');
const V1635 = boulon('M16x35', 'V1635Z', 'F14918');
const V1640 = boulon('M16x40', 'V1640Z', 'F14919');
/** Taille demandée par le tableau p. 262, sans code article dans le catalogue. */
const sansCode = (dim: string, alerte = 'taille du tableau p. 262, absente de la page 324'): BoulonZingue => boulon(dim, '', '', alerte);

/** Boulon plus long que le tableau de la page 262 : la taille du tableau n'a pas de code Cosmac connu. */
const plusLong = (b: BoulonZingue, tableau: string): BoulonZingue => ({
  ...b,
  alerte: `le tableau p. 262 indique ${tableau}, absent de la page 324 ; ${b.dim} retenu`,
});

/**
 * Boulons pour l'assemblage de 2 brides, d'après le tableau p. 262 du catalogue 2026-2027.
 */
export const STANDARD_FLANGE_BOLTS: Record<number, Record<Pn, BoulonZingue>> = {
  15: lesDeux(B1250), 20: lesDeux(B1250), 25: lesDeux(B1250),
  32: lesDeux(plusLong(B1660, 'M16x50')), 40: lesDeux(B1660), 50: lesDeux(B1660), 65: lesDeux(B1660),
  80: lesDeux(B1660), 100: lesDeux(B1660), 125: lesDeux(B1670),
  150: lesDeux(plusLong(B2080, 'M20x70')),
  200: { PN10: plusLong(B2080, 'M20x70'), PN16: B2080 },
  250: { PN10: B2080, PN16: B2490 },
  300: { PN10: B2080, PN16: B2490 },
};

/**
 * Vis H pour oreilles taraudées, tableau « Emploi des Vis » p. 262 : 1 vis par trou et par côté de la vanne.
 * La longueur n'est jamais remplacée : une vis trop longue bute dans l'oreille, une trop courte ne tient pas.
 * PN10 en DN250 et DN300 : le tableau imprime 4 vis M16x55 en rouge, contredit par les 12 trous de la page 324.
 */
const V_PN10_A_CONFIRMER = sansCode('M20, longueur à confirmer', 'le tableau p. 262 indique 4 vis M16x55, mais la bride PN10 a 12 trous');
export const LUG_SCREWS: Record<number, Record<Pn, BoulonZingue>> = {
  32: lesDeux(sansCode('M16x55')), 40: lesDeux(V1630), 50: lesDeux(V1635),
  65: lesDeux(V1640), 80: lesDeux(V1640), 100: lesDeux(sansCode('M16x45')), 125: lesDeux(sansCode('M16x50')),
  150: lesDeux(sansCode('M20x50')),
  200: { PN10: sansCode('M20x50'), PN16: sansCode('M20x55') },
  250: { PN10: V_PN10_A_CONFIRMER, PN16: sansCode('M24x65') },
  300: { PN10: V_PN10_A_CONFIRMER, PN16: sansCode('M24x65') },
};

/** Robinet de rinçage filtre EZfitt (option des filtres à brides). */
export const RINCAGE_FILTRE: Record<'1/2' | '3/4', { cosmac: string; ref: string; label: string }> = {
  '1/2': { cosmac: 'P56960', ref: '19212', label: 'Robinet de rinçage filtre EZfitt 1/2"' },
  '3/4': { cosmac: 'P56961', ref: '19213', label: 'Robinet de rinçage filtre EZfitt 3/4"' },
};

export const rinçagePourDn = (dn: number): { cosmac: string; ref: string; label: string } =>
  dn <= 100 ? RINCAGE_FILTRE['1/2'] : RINCAGE_FILTRE['3/4'];

export type VarianteEquipement = { dn: number; cosmac: string; ref: string; detail?: string };

export type Equipement = {
  id: string;
  famille: FamilleId;
  sousFamille?: string;
  nom: string;
  marque: string;
  montage: MontageType;
  acs: boolean;
  caracteristiques: string;
  /** true : codes Cosmac non fournis, marqués « à compléter » dans le listing. */
  codesACompleter?: boolean;
  /** Option de la case « Ajouter robinet de rinçage filtre EZfitt ». */
  optionRincage?: boolean;
  /** Catalogue Cosmac d'où viennent les codes ("Cosmac 2014", "Les Essentiels 2017"). */
  source?: string;
  /** PN imposé par le catalogue à partir du DN200. */
  pnFixe?: Pn;
  /** Page du catalogue 2026-2027. */
  page?: string;
  variantes: VarianteEquipement[];
};

const EQUIPEMENTS_INITIAUX: Equipement[] = [
  // ---------- 1. Vannes papillons (COSMAC p. 260-261) ----------
  {
    id: 'tec-cent-ch', famille: 'papillons', sousFamille: 'wafer', marque: 'Tecofi', montage: 'WAFER_LUG_CENTERING', acs: false, page: 'p. 261',
    nom: 'Vanne papillon oreilles de centrage fonte GGG40 — EPDM CH Non ACS',
    caracteristiques: 'Corps fonte ductile GGG40 époxy bleu • Papillon fonte ductile GGG40 • Manchette EPDM CH • +130 °C • PN10/16 • Levier',
    variantes: [
      { dn: 50, cosmac: 'F0678G', ref: 'VPG4448-02EP0050' },
      { dn: 65, cosmac: 'F0678H', ref: 'VPG4448-02EP0065' },
      { dn: 80, cosmac: 'F0678I', ref: 'VPG4448-02EP0080' },
      { dn: 100, cosmac: 'F0678D', ref: 'VPG4448-02EP0100' },
      { dn: 125, cosmac: 'F0678E', ref: 'VPG4448-02EP0125' },
      { dn: 150, cosmac: 'F0678F', ref: 'VPG4448-02EP0150' },
    ],
  },
  {
    id: 'tec-cent-acs', famille: 'papillons', sousFamille: 'wafer', marque: 'Tecofi', montage: 'WAFER_LUG_CENTERING', acs: true, page: 'p. 261',
    nom: 'Vanne papillon oreilles de centrage GGG40 — Papillon Inox 316 ACS',
    caracteristiques: 'Corps fonte GGG40 époxy bleu • Papillon inox 316 • Manchette EPDM ACS • +130 °C • PN10/16 • Levier',
    variantes: [
      { dn: 40, cosmac: 'F0079C', ref: 'VPG4449-02EP0040' },
      { dn: 50, cosmac: 'F0079D', ref: 'VPG4449-02EP0050' },
      { dn: 65, cosmac: 'F0079E', ref: 'VPG4449-02EP0065' },
      { dn: 80, cosmac: 'F0079F', ref: 'VPG4449-02EP0080' },
      { dn: 100, cosmac: 'F0079G', ref: 'VPG4449-02EP0100' },
      { dn: 125, cosmac: 'F0079H', ref: 'VPG4449-02EP0125' },
      { dn: 150, cosmac: 'F0079I', ref: 'VPG4449-02EP0150' },
      { dn: 200, cosmac: 'F0079M', ref: 'VPG4449-02EP0200' },
    ],
  },
  {
    id: 'tec-tar-ch', famille: 'papillons', sousFamille: 'lug', marque: 'Tecofi', montage: 'LUG_TAPPED', acs: false, page: 'p. 261',
    nom: 'Vanne papillon oreilles taraudées fonte GG25 — EPDM CH Non ACS',
    caracteristiques: 'Corps fonte GG25 époxy bleu • Papillon fonte ductile • Manchette EPDM CH • +130 °C • PN10/16 • Levier (DN200 à 300 : réducteur)',
    variantes: [
      { dn: 50, cosmac: 'F0678N', ref: 'VPG4648-02EP0050' },
      { dn: 65, cosmac: 'F0678P', ref: 'VPG4648-02EP0065' },
      { dn: 80, cosmac: 'F0678Q', ref: 'VPG4648-02EP0080' },
      { dn: 100, cosmac: 'F0678L', ref: 'VPG4648-02EP0100' },
      { dn: 125, cosmac: 'F0678M', ref: 'VPG4648-02EP0125' },
      { dn: 150, cosmac: 'F007HZ', ref: 'VPG4648-02EP0150' },
      { dn: 200, cosmac: 'F007I0', ref: 'VPG4648-08EP0200' },
      { dn: 250, cosmac: 'F007I1', ref: 'VPG4648-08EP0250' },
      { dn: 300, cosmac: 'F007I2', ref: 'VPG4648-08EP0300' },
    ],
  },
  {
    id: 'tec-tar-acs', famille: 'papillons', sousFamille: 'lug', marque: 'Tecofi', montage: 'LUG_TAPPED', acs: true, page: 'p. 261',
    codesACompleter: true,
    nom: 'Vanne papillon oreilles taraudées GGG40 — Papillon Inox 316 ACS',
    caracteristiques: 'Corps fonte GGG40 époxy bleu • Papillon inox 316 • Manchette EPDM ACS • +130 °C • PN10/16 • Levier',
    variantes: [
      { dn: 40, cosmac: '', ref: 'VPG4649-02EP0040' },
      { dn: 50, cosmac: '', ref: 'VPG4649-02EP0050' },
      { dn: 65, cosmac: '', ref: 'VPG4649-02EP0065' },
      { dn: 80, cosmac: '', ref: 'VPG4649-02EP0080' },
      { dn: 100, cosmac: '', ref: 'VPG4649-02EP0100' },
      { dn: 125, cosmac: '', ref: 'VPG4649-02EP0125' },
      { dn: 150, cosmac: '', ref: 'VPG4649-02EP0150' },
      { dn: 200, cosmac: '', ref: 'VPG4649-02EP0200' },
      { dn: 250, cosmac: '', ref: 'VPG4649-02EP0250' },
      { dn: 300, cosmac: '', ref: 'VPG4649-02EP0300' },
    ],
  },
  {
    id: 'tec-tar-red-acs', famille: 'papillons', sousFamille: 'lug', marque: 'Tecofi', montage: 'LUG_TAPPED', acs: true, page: 'p. 261',
    codesACompleter: true,
    nom: 'Vanne papillon oreilles taraudées GS — Inox 316 ACS, réducteur manuel',
    caracteristiques: 'Corps fonte GS époxy bleu • Papillon inox 316 • Manchette EPDM ACS • +130 °C • PN10/16 • Réducteur manuel',
    variantes: [
      { dn: 150, cosmac: '', ref: 'VPG4649-08EP0150' },
      { dn: 200, cosmac: '', ref: 'VPG4649-08EP0200' },
      { dn: 250, cosmac: '', ref: 'VPG4649-08EP0250' },
      { dn: 300, cosmac: '', ref: 'VPG4649-08EP0300' },
    ],
  },
  {
    id: 'wat-xylia-tar', famille: 'papillons', sousFamille: 'wafer', marque: 'Watts', montage: 'WAFER_LUG_CENTERING', acs: false, page: 'p. 260',
    nom: 'Vanne papillon XYLIA poignée crantée fonte FG — Oreilles de centrage',
    caracteristiques: 'Corps fonte FG noire époxy • Papillon fonte époxy / inox (DN50) • Manchette EPDM non ACS • +120 °C • PN10/16 • Levier',
    variantes: [
      { dn: 50, cosmac: 'P006X3', ref: '149G34903P' },
      { dn: 65, cosmac: 'P006X4', ref: '149G34904P' },
      { dn: 80, cosmac: 'P006X5', ref: '149G34905P' },
      { dn: 100, cosmac: 'P006X6', ref: '149G34906P' },
      { dn: 125, cosmac: 'P006X7', ref: '149G34907P' },
      { dn: 150, cosmac: 'P006X8', ref: '149G34908P' },
      { dn: 200, cosmac: 'P006X9', ref: '149G34949P' },
    ],
  },
  {
    id: 'wat-xylia-red', famille: 'papillons', sousFamille: 'wafer', marque: 'Watts', montage: 'WAFER_LUG_CENTERING', acs: false, page: 'p. 260',
    nom: 'Vanne papillon XYLIA à réducteur manuel — Oreilles de centrage',
    caracteristiques: 'Corps fonte FG noire époxy • Papillon fonte époxy • Manchette EPDM non ACS • +120 °C • PN10/16 • Réducteur manuel',
    variantes: [
      { dn: 125, cosmac: 'P001KG', ref: '149G34927R' },
      { dn: 150, cosmac: 'P001KH', ref: '149G34928R' },
      { dn: 200, cosmac: 'P001KI', ref: '149G34929R' },
      { dn: 250, cosmac: 'P0026G', ref: '149G34930R' },
      { dn: 300, cosmac: 'P0026K', ref: '149G34931R' },
    ],
  },
  {
    id: 'wat-sylax-mot', famille: 'papillons', sousFamille: 'motorisee', marque: 'Watts', montage: 'WAFER_LUG_CENTERING', acs: false, page: 'p. 260',
    nom: 'Vanne papillon SYLAX motorisée électrique (cascade) — Oreilles de centrage',
    caracteristiques: 'Corps fonte époxy bleu Watts • Papillon inox (DN32/40) ou fonte FGS • Manchette EPDM • +120 °C • PN10/16 • Motorisation électrique',
    variantes: [
      { dn: 40, cosmac: 'P001JN', ref: '149G083955' },
      { dn: 50, cosmac: 'P001JP', ref: '149G083741' },
      { dn: 65, cosmac: 'P001JR', ref: '149G083730' },
      { dn: 80, cosmac: 'P001JS', ref: '149G083731' },
      { dn: 100, cosmac: 'P001JT', ref: '149G088534' },
    ],
  },
  {
    id: 'wat-sylax2', famille: 'papillons', sousFamille: 'wafer', marque: 'Watts', montage: 'WAFER_LUG_CENTERING', acs: false, page: 'p. 260',
    nom: 'Vanne papillon SYLAX2 fonte — Oreilles de centrage',
    caracteristiques: 'Corps fonte époxy bleu foncé • Papillon fonte FGS • Manchette EPDM • +120 °C • PN10/16 • Levier',
    variantes: [
      { dn: 50, cosmac: 'P001DB', ref: '149G036113' },
      { dn: 65, cosmac: 'P001D8', ref: '149G039453' },
      { dn: 80, cosmac: 'P001D9', ref: '149G023622' },
      { dn: 100, cosmac: 'P001DA', ref: '149G038573' },
    ],
  },
  {
    id: 'wat-xylia-cent', famille: 'papillons', sousFamille: 'wafer', marque: 'Watts', montage: 'WAFER_LUG_CENTERING', acs: false, page: 'p. 260',
    nom: 'Vanne papillon oreilles de centrage XYLIA fonte FGL — Papillon époxy',
    caracteristiques: 'Corps fonte FGL noire • Papillon fonte époxy • Manchette EPDM non ACS • +120 °C • PN10/16 • Levier',
    variantes: [
      { dn: 50, cosmac: 'P006WW', ref: '149G34923P' },
      { dn: 65, cosmac: 'P006WX', ref: '149G34924P' },
      { dn: 80, cosmac: 'P006WY', ref: '149G34925P' },
      { dn: 100, cosmac: 'P006WZ', ref: '149G34926P' },
      { dn: 125, cosmac: 'P001KG', ref: '149G34927R' },
      { dn: 150, cosmac: 'P006X1', ref: '149G34928P' },
      { dn: 200, cosmac: 'P006X2', ref: '149G34979P' },
    ],
  },

  // ---------- 2. Vannes à sphère & Antithermosiphon ----------
  {
    id: 'sphere-laiton', famille: 'sphere', marque: 'Sferaco', montage: 'THREADED', acs: false, source: 'Les Essentiels 2017',
    nom: 'Vanne à sphère taraudée laiton, poignée acier plate (série 580)',
    caracteristiques: 'Corps laiton • Passage intégral • PN30 • -10 à +100 °C • Femelle / femelle BSP',
    variantes: [
      { dn: 15, cosmac: 'F04635', ref: '580004' },
      { dn: 20, cosmac: 'F04636', ref: '580005' },
      { dn: 25, cosmac: 'F04637', ref: '580006' },
      { dn: 32, cosmac: 'F04638', ref: '580007' },
      { dn: 40, cosmac: 'F04639', ref: '580008' },
      { dn: 50, cosmac: 'F04640', ref: '580009' },
      { dn: 65, cosmac: 'F04700', ref: '580010' },
      { dn: 80, cosmac: 'F04701', ref: '580011' },
    ],
  },
  {
    id: 'sphere-inox', famille: 'sphere', marque: 'Sferaco', montage: 'THREADED', acs: false, source: 'Les Essentiels 2017',
    nom: 'Vanne à sphère taraudée inox 316, poignée inox (série 706)',
    caracteristiques: 'Corps inox CF8M • Passage intégral • PN40 • +180 °C • Femelle / femelle BSP',
    variantes: [
      { dn: 15, cosmac: 'F09479', ref: '706004' },
      { dn: 20, cosmac: 'F09480', ref: '706005' },
      { dn: 25, cosmac: 'F09481', ref: '706006' },
      { dn: 32, cosmac: 'F09482', ref: '706007' },
      { dn: 40, cosmac: 'F09483', ref: '706008' },
      { dn: 50, cosmac: 'F62884', ref: '706009' },
    ],
  },

  // ---------- 3. Robinets à soupape & Vannes à opercule ----------
  {
    id: 'soupape-taraudee', famille: 'soupape', marque: 'Sferaco', montage: 'THREADED', acs: false, page: 'p. 263',
    nom: 'Robinet à soupape taraudé bronze, chapeau vissé (série 460)',
    caracteristiques: 'Corps bronze • Clapet métal • Tige montante • PN16 • TMS 150 °C • Femelle / femelle BSP',
    variantes: [
      { dn: 15, cosmac: 'F09568', ref: '460004' },
      { dn: 20, cosmac: 'F04406', ref: '460005' },
      { dn: 25, cosmac: 'F09569', ref: '460006' },
      { dn: 32, cosmac: 'F09570', ref: '460007' },
      { dn: 40, cosmac: 'F09571', ref: '460008' },
      { dn: 50, cosmac: 'F09572', ref: '460009' },
    ],
  },
  {
    id: 'soupape-brides', famille: 'soupape', marque: 'Sferaco', montage: 'FLANGED_STANDARD', acs: false, source: 'Cosmac 2014',
    nom: 'Robinet à soupape à brides fonte PN16, tige et siège inox (série 101)',
    caracteristiques: 'Corps fonte • Tige et siège inox • DIN 3356 / NF 29355 • PN16 • TMS 120 °C • Volant montant',
    variantes: [
      { dn: 15, cosmac: 'F18319', ref: '101015' },
      { dn: 20, cosmac: 'F18320', ref: '101020' },
      { dn: 25, cosmac: 'F18321', ref: '101025' },
      { dn: 32, cosmac: 'F18322', ref: '101032' },
      { dn: 40, cosmac: 'F18323', ref: '101040' },
      { dn: 50, cosmac: 'F12041', ref: '101050' },
      { dn: 65, cosmac: 'F12038', ref: '101065' },
      { dn: 80, cosmac: 'F12039', ref: '101080' },
      { dn: 100, cosmac: 'F18324', ref: '101100' },
      { dn: 125, cosmac: 'F12035', ref: '101125' },
      { dn: 150, cosmac: 'F12036', ref: '101150' },
    ],
  },
  {
    id: 'opercule-laiton', famille: 'soupape', marque: 'Sferaco', montage: 'THREADED', acs: false, page: 'p. 263',
    nom: 'Vanne à opercule laiton taraudée (série 102)',
    caracteristiques: 'Corps laiton • Passage intégral • PN16 • TMS 80 °C • Femelle / femelle BSP',
    variantes: [
      { dn: 15, cosmac: 'F04060', ref: '102004' },
      { dn: 20, cosmac: 'F04062', ref: '102005' },
      { dn: 25, cosmac: 'F04097', ref: '102006' },
      { dn: 32, cosmac: 'F04098', ref: '102007' },
      { dn: 40, cosmac: 'F04099', ref: '102008' },
      { dn: 50, cosmac: 'F03998', ref: '102009' },
    ],
  },
  {
    id: 'opercule-brides', famille: 'soupape', marque: 'Buracco', montage: 'FLANGED_STANDARD', acs: false, source: 'Cosmac 2014',
    nom: 'Vanne à opercule acier à brides PN10, tige à vis intérieure (série 574)',
    caracteristiques: 'Corps acier • Écartement DIN 3352 • PN10 • TMS 120 °C • Brides DN',
    variantes: [
      { dn: 65, cosmac: 'F13505', ref: '574F65' },
      { dn: 80, cosmac: 'F13506', ref: '574F80' },
      { dn: 100, cosmac: 'F13501', ref: '574F100' },
      { dn: 125, cosmac: 'F13496', ref: '574F125' },
      { dn: 150, cosmac: 'F13502', ref: '574F150' },
      { dn: 200, cosmac: 'F13503', ref: '574F200' },
    ],
  },

  // ---------- 4. Clapets de non-retour ----------
  {
    id: 'clapet-laiton', famille: 'clapets', marque: 'Sferaco', montage: 'THREADED', acs: false, source: 'Les Essentiels 2017',
    nom: 'Clapet de non-retour laiton toutes positions (série 307)',
    caracteristiques: 'Corps laiton • Obturateur laiton • Ressort inox • PN25 • Toutes positions • Taraudé BSP',
    variantes: [
      { dn: 15, cosmac: 'F62656', ref: '307004' },
      { dn: 20, cosmac: 'F62657', ref: '307005' },
      { dn: 25, cosmac: 'F62658', ref: '307006' },
      { dn: 32, cosmac: 'F62659', ref: '307007' },
      { dn: 40, cosmac: 'F62660', ref: '307008' },
      { dn: 50, cosmac: 'F62661', ref: '307009' },
    ],
  },
  {
    id: 'clapet-fonte-taraude', famille: 'clapets', marque: 'Sferaco', montage: 'THREADED', acs: false, page: 'p. 265',
    nom: 'Clapet à boule fonte taraudé PN10 (série 335)',
    caracteristiques: 'Corps fonte GJS • Bille • PN10 • TMS 70 °C • Liquides chargés • Taraudé BSP',
    variantes: [
      { dn: 25, cosmac: 'F11392', ref: '335006' },
      { dn: 32, cosmac: 'F03974', ref: '335007' },
      { dn: 40, cosmac: 'F03975', ref: '335008' },
      { dn: 50, cosmac: 'F03976', ref: '335009' },
      { dn: 65, cosmac: 'F03977', ref: '335010' },
      { dn: 80, cosmac: 'F30104', ref: '335011' },
    ],
  },
  {
    id: 'clapet-brides-boule', famille: 'clapets', marque: 'Socla', montage: 'FLANGED_STANDARD', acs: false, source: 'Cosmac 2014',
    nom: 'Clapet de non-retour à boule à brides fonte PN10 (série 418)',
    caracteristiques: 'Corps fonte • Bille • PN10 • TMS 60/70 °C • Toutes positions • Brides DN',
    variantes: [
      { dn: 65, cosmac: 'F16066', ref: '149B3141' },
      { dn: 80, cosmac: 'F16067', ref: '149B3142' },
      { dn: 100, cosmac: 'F16068', ref: '149B3143' },
      { dn: 125, cosmac: 'F18446', ref: '149B3144' },
      { dn: 150, cosmac: 'F18447', ref: '149B3145' },
      { dn: 200, cosmac: 'F18448', ref: '149B3146' },
    ],
  },
  {
    id: 'clapet-brides-battant', famille: 'clapets', marque: 'Sferaco', montage: 'FLANGED_STANDARD', acs: false, source: 'Cosmac 2014',
    nom: 'Clapet de non-retour à battant à brides fonte PN16 (série 366)',
    caracteristiques: 'Corps fonte • Obturateur fonte, axe inox • Joint nitrile • PN16 • TMS 110 °C • Brides DN',
    variantes: [
      { dn: 50, cosmac: 'F04357', ref: '366050' },
      { dn: 65, cosmac: 'F03986', ref: '366065' },
      { dn: 80, cosmac: 'F04356', ref: '366080' },
      { dn: 100, cosmac: 'F04096', ref: '366100' },
      { dn: 125, cosmac: 'F09497', ref: '366125' },
      { dn: 150, cosmac: 'F09498', ref: '366150' },
      { dn: 200, cosmac: 'F15929', ref: '366200' },
      { dn: 250, cosmac: 'F09500', ref: '366250' },
    ],
  },
  {
    id: 'clapet-sandwich', famille: 'clapets', marque: 'Valfit', montage: 'WAFER_CHECK_VALVE', acs: false, source: 'Cosmac 2014',
    nom: 'Clapet de non-retour entre-brides double battants (CDB)',
    caracteristiques: 'Corps fonte • Double battant • Joint nitrile • Clapet inox • PN10 • TMS 120 °C • Entre-brides',
    variantes: [
      { dn: 50, cosmac: 'F18637', ref: 'CDB50' },
      { dn: 65, cosmac: 'F17127', ref: 'CDB65' },
      { dn: 80, cosmac: 'F17128', ref: 'CDB80' },
      { dn: 100, cosmac: 'F17124', ref: 'CDB100' },
      { dn: 125, cosmac: 'F17125', ref: 'CDB125' },
      { dn: 150, cosmac: 'F17126', ref: 'CDB150' },
      { dn: 200, cosmac: 'F18185', ref: 'CDB200' },
      { dn: 250, cosmac: 'F18186', ref: 'CDB250' },
    ],
  },

  // ---------- 5. Filtres à tamis ----------
  {
    id: 'filtre-laiton-purge', famille: 'filtres', marque: 'Sferaco', montage: 'THREADED', acs: false, source: 'Les Essentiels 2017',
    nom: 'Filtre à tamis laiton avec purge, cartouche inox (série 211)',
    caracteristiques: 'Corps laiton • Tamis inox amovible • Bouchon de purge à vider • PN16 • TMS 120 °C • Taraudé femelle / femelle',
    variantes: [
      { dn: 15, cosmac: 'F61904', ref: '211004' },
      { dn: 20, cosmac: 'F61906', ref: '211005' },
      { dn: 25, cosmac: 'F61907', ref: '211006' },
      { dn: 32, cosmac: 'F61908', ref: '211007' },
      { dn: 40, cosmac: 'F61909', ref: '211008' },
      { dn: 50, cosmac: 'F61910', ref: '211009' },
    ],
  },
  {
    id: 'filtre-laiton-sans-purge', famille: 'filtres', marque: 'Sferaco', montage: 'THREADED', acs: false, source: 'Les Essentiels 2017',
    nom: 'Filtre à tamis laiton en Y sans purge, cartouche inox (série 206)',
    caracteristiques: 'Corps laiton • Cartouche inox 6/10 mm • PN16 • TMS 120 °C • Taraudé femelle / femelle',
    variantes: [
      { dn: 15, cosmac: 'F04151', ref: '206004' },
      { dn: 20, cosmac: 'F04300', ref: '206005' },
      { dn: 25, cosmac: 'F04152', ref: '206006' },
      { dn: 32, cosmac: 'F04153', ref: '206007' },
      { dn: 40, cosmac: 'F04154', ref: '206008' },
      { dn: 50, cosmac: 'F04155', ref: '206009' },
      { dn: 65, cosmac: 'F04156', ref: '206010' },
    ],
  },
  {
    id: 'filtre-brides-fonte', famille: 'filtres', marque: 'Sferaco', montage: 'FLANGED_STANDARD', acs: false, source: 'Cosmac 2014',
    optionRincage: true,
    nom: 'Filtre à tamis fonte à brides PN16, cartouche inox (série 220)',
    caracteristiques: 'Corps fonte FT25 • Cartouche inox amovible • PN16 • TMS 120 °C • Brides DN • Version ACS à confirmer',
    variantes: [
      { dn: 40, cosmac: 'F08782', ref: '220040' },
      { dn: 50, cosmac: 'F04014', ref: '220050' },
      { dn: 65, cosmac: 'F04020', ref: '220065' },
      { dn: 80, cosmac: 'F04016', ref: '220080' },
      { dn: 100, cosmac: 'F04017', ref: '220100' },
      { dn: 125, cosmac: 'F11344', ref: '220125' },
      { dn: 150, cosmac: 'F11351', ref: '220150' },
      { dn: 200, cosmac: 'F11358', ref: '220200' },
    ],
  },

  // ---------- 6. Manchettes d'écartement ----------
  {
    id: 'manchette-nf29323', famille: 'manchettes', marque: 'Sferaco', montage: 'FLANGED_STANDARD', acs: false, source: 'Cosmac 2014',
    nom: 'Manchette d’écartement à brides NF 29323 avec prise 1/2" (série 600 NF)',
    caracteristiques: 'Corps fonte • Écartement NF 29323 • PN10/16 • Prise 1/2"',
    variantes: [
      { dn: 50, cosmac: 'F17139', ref: 'CEN50' },
      { dn: 65, cosmac: 'F17140', ref: 'CEN65' },
      { dn: 80, cosmac: 'F17141', ref: 'CEN80' },
      { dn: 100, cosmac: 'F17135', ref: 'CEN100' },
      { dn: 125, cosmac: 'F17136', ref: 'CEN125' },
      { dn: 150, cosmac: 'F17137', ref: 'CEN150' },
      { dn: 200, cosmac: 'F17138', ref: 'CEN200' },
    ],
  },
  {
    id: 'manchette-din3202-f4', famille: 'manchettes', marque: 'Sferaco', montage: 'FLANGED_STANDARD', acs: false, source: 'Cosmac 2014',
    nom: 'Manchette d’écartement à brides DIN 3202 F4 avec purge 1/2" (série 600 DIN)',
    caracteristiques: 'Corps fonte • Écartement DIN 3202 • PN10/16 • Prise de purge 1/2"',
    variantes: [
      { dn: 50, cosmac: 'F17132', ref: 'CED50' },
      { dn: 65, cosmac: 'F17133', ref: 'CED65' },
      { dn: 80, cosmac: 'F17134', ref: 'CED80' },
      { dn: 100, cosmac: 'F17129', ref: 'CED100' },
      { dn: 125, cosmac: 'F17130', ref: 'CED125' },
      { dn: 150, cosmac: 'F18424', ref: 'CED150' },
      { dn: 200, cosmac: 'F17131', ref: 'CED200' },
    ],
  },
];

/** Catalogue 2026-2027 d'abord, puis les références reprises d'anciens catalogues (champ source). */
export const EQUIPEMENTS: Equipement[] = [
  ...EQUIPEMENTS_INITIAUX.filter((e) => !e.source),
  ...EQUIPEMENTS_2026,
  ...EQUIPEMENTS_INITIAUX.filter((e) => e.source),
];
