/**
 * Catalogue Chauffage Collectif 2026-2027 (Cosmac), pages 259 à 266.
 * Une variante = [DN, code article Cosmac, référence fournisseur, détail]. Code vide : non imprimé dans le catalogue.
 */
import type { Equipement, VarianteEquipement } from './vannesEquipementsData';

const v = (lignes: [number, string, string, string?][]): VarianteEquipement[] =>
  lignes.map(([dn, cosmac, ref, detail]) => ({ dn, cosmac, ref, detail }));

export const EQUIPEMENTS_2026: Equipement[] = [
  // ---------- Vannes à sphère ----------
  {
    id: 'sphere-v3-pn100', famille: 'sphere', marque: 'Marque à confirmer', montage: 'THREADED', acs: false, page: 'p. 259',
    nom: 'Vanne à sphère laiton V3 PN100',
    caracteristiques: 'Corps laiton • PN100 • Taraudée',
    variantes: v([[15, 'F10973', 'V3V015G64RBL3L0'], [20, 'F10976', 'V3V020G64RB3L0'], [25, 'F10899', 'V3V025G64RB3L0']]),
  },
  {
    id: 'sphere-inox-3p', famille: 'sphere', marque: 'Sferaco', montage: 'THREADED', acs: false, page: 'p. 259',
    nom: 'Vanne à sphère inox FF 3 pièces PN40 (série 790)',
    caracteristiques: 'Corps inox 3 pièces • PN40 • Femelle / femelle',
    variantes: v([[8, 'F64302', '790002'], [15, 'F15966', '790004'], [20, 'F64304', '790005'], [25, 'F64305', '790006'], [32, 'F64306', '790007'], [40, 'F18934', '790008']]),
  },
  {
    id: 'antithermo-laiton', famille: 'sphere', marque: 'Thermador', montage: 'THREADED', acs: false, page: 'p. 259',
    nom: 'Clapet vanne antithermosiphon 1" FF',
    caracteristiques: 'Femelle / femelle',
    variantes: v([[25, 'F00979', 'CBAL26']]),
  },

  // ---------- Robinets à soupape ----------
  {
    id: 'soupape-brides-r3240', pnFixe: 'PN16', famille: 'soupape', marque: 'Tecofi', montage: 'FLANGED_STANDARD', acs: false, page: 'p. 263',
    nom: 'Robinet à soupape à brides fonte PN16 (R3240)',
    caracteristiques: 'Corps fonte • Clapet, tige et siège inox 304 • PN16 • +120 °C',
    variantes: v([
      [15, 'F05820', 'R3240-0015'], [20, 'F05830', 'R3240-0020'], [25, 'F05865', 'R3240-0025'], [32, 'F05877', 'R3240-0032'],
      [40, 'F05878', 'R3240-0040'], [50, 'F05932', 'R3240-0050'], [65, 'F05949', 'R3240-0065'], [80, 'F05964', 'R3240-0080'],
      [100, 'F05965', 'R3240-0100'], [125, 'F05969', 'R3240-0125'], [150, 'F05975', 'R3240-0150'], [200, 'F05976', 'R3240-0200'],
      [250, 'F05980', 'R3240-0250'], [300, 'F05990', 'R3240-0300'],
    ]),
  },

  // ---------- Clapets ----------
  {
    id: 'clapet-laiton-305', famille: 'clapets', marque: 'Codital', montage: 'THREADED', acs: true, page: 'p. 264',
    nom: 'Clapet non-retour double guidage laiton (série 305)',
    caracteristiques: 'Corps laiton • ACS, 4MS • Taraudé',
    variantes: v([
      [10, 'PC7599', '305003'], [15, 'PC7600', '305004'], [20, 'PC7601', '305005'], [25, 'PC7602', '305006'], [32, 'PC7603', '305007'],
      [40, 'PC8322', '305008'], [50, 'PC7604', '305009'], [65, 'PA0875', '2002050006600'], [80, 'PA0876', '2002050008000'],
    ]),
  },
  {
    id: 'clapet-battant-525', famille: 'clapets', marque: 'ADG', montage: 'THREADED', acs: true, page: 'p. 264',
    nom: 'Clapet à battant métal horizontal (525BM)',
    caracteristiques: 'Montage horizontal • PN12 du 1/2" au 1", PN10 du 1"1/4 au 2" • +90 °C • Taraudé',
    variantes: v([[15, 'P01147', '525BM-15'], [20, 'P01151', '525BM-20'], [25, 'P01152', '525BM-26'], [32, 'P01155', '525BM-33'], [40, 'P01168', '525BM-40'], [50, 'P01174', '525BM-50']]),
  },
  {
    id: 'clapet-brides-369', pnFixe: 'PN16', famille: 'clapets', marque: 'Sferaco', montage: 'FLANGED_STANDARD', acs: false, page: 'p. 264',
    nom: 'Clapet non-retour à brides fonte toutes positions PN16 (série 369)',
    caracteristiques: 'Corps fonte • Obturateur inox • PN16 • +100 °C',
    variantes: v([[50, 'P62915', '369050'], [65, 'P18828', '369065'], [80, 'P18829', '369080'], [100, 'P18830', '369100'], [125, 'P18831', '369125'], [150, 'P18832', '369150'], [200, 'P62916', '369200'], [250, 'P62917', '369250']]),
  },
  {
    id: 'clapet-brides-ca3242', pnFixe: 'PN16', famille: 'clapets', marque: 'Tecofi', montage: 'FLANGED_STANDARD', acs: true, page: 'p. 264', codesACompleter: true,
    nom: 'Clapet toutes positions à brides fonte PN16 ACS (CA4248B-EA)',
    caracteristiques: 'Corps fonte GG25 époxy • Disque fonte ductile • Ressort inox 302 • EPDM ACS • -10 à +120 °C',
    variantes: v([[50, '', 'CA3242-0050'], [65, '', 'CA3242-0065'], [80, '', 'CA3242-0080'], [100, '', 'CA3242-0100'], [125, '', 'CA3242-0125'], [150, '', 'CA3242-0150'], [200, '', 'CA3242-0200'], [250, '', 'CA3242-0250'], [300, '', 'CA3242-0300']]),
  },
  {
    id: 'clapet-brides-336', famille: 'clapets', marque: 'Sferaco', montage: 'FLANGED_STANDARD', acs: false, page: 'p. 265',
    nom: 'Clapet de non-retour à boule à brides fonte GJS PN10 (série 336)',
    caracteristiques: 'Corps fonte GJS • Boule • PN10 • +70 °C',
    variantes: v([[40, 'F04023', '336040'], [50, 'F03970', '336050'], [65, 'F04292', '336065'], [80, 'F04298', '336080'], [100, 'F04299', '336100'], [125, 'F11393', '336125'], [150, 'F09834', '336150']]),
  },
  {
    id: 'clapet-sandwich-cb5440', famille: 'clapets', marque: 'Tecofi', montage: 'WAFER_CHECK_VALVE', acs: false, page: 'p. 265',
    nom: 'Clapet sandwich entre-brides acier PN16 (CB5440)',
    caracteristiques: 'Corps acier • EPDM • PN16 • +110 °C',
    variantes: v([[40, 'F05436', 'CB5440-0040'], [50, 'F05439', 'CB5440-0050'], [65, 'F05443', 'CB5440-0065'], [80, 'F05456', 'CB5440-0080'], [100, 'F05457', 'CB5440-0100'], [125, 'F05459', 'CB5440-0125'], [150, 'F05461', 'CB5440-0150'], [200, 'F05474', 'CB5440-0200'], [250, 'F05478', 'CB5440-0250'], [300, 'F05487', 'CB5440-0300']]),
  },
  {
    id: 'clapet-double-cb4448', famille: 'clapets', marque: 'Tecofi', montage: 'WAFER_CHECK_VALVE', acs: false, page: 'p. 265',
    nom: 'Clapet double battant entre-brides fonte ductile PN16 (CB4448)',
    caracteristiques: 'Corps fonte ductile • EPDM • PN16',
    variantes: v([[40, 'F007UE', 'CB4448-EP0040'], [50, 'F007UF', 'CB4448-EP0050'], [65, 'F007UG', 'CB4448-EP0065'], [80, 'F007UH', 'CB4448-EP0080'], [100, 'F007UI', 'CB4448-EP0100'], [125, 'F007UJ', 'CB4448-EP0125'], [150, 'F007UK', 'CB4448-EP0150'], [200, 'F007UL', 'CB4448-EP0200'], [250, 'F007UN', 'CB4448-EP0250'], [300, 'F007UP', 'CB4448-EP0300']]),
  },
  {
    id: 'clapet-double-cb4449', famille: 'clapets', marque: 'Tecofi', montage: 'WAFER_CHECK_VALVE', acs: true, page: 'p. 265',
    nom: 'Clapet double battant entre-brides ACS (CB4449-EA)',
    caracteristiques: 'Corps fonte GG25 • Battant inox 316 • EPDM ACS • 16 bar • +110 °C',
    variantes: v([[40, 'F007V7', 'CB4449-EA0040'], [50, 'F007V8', 'CB4449-EA0050'], [65, 'F007V9', 'CB4449-EA0065'], [80, 'F007VA', 'CB4449-EA0080'], [100, 'F007VC', 'CB4449-EA0100'], [125, 'F007VD', 'CB4449-EA0125'], [150, 'F007VE', 'CB4449-EA0150'], [200, 'F007VF', 'CB4449-EA0200'], [250, 'F007VG', 'CB4449-EA0250'], [300, 'F007VH', 'CB4449-EA0300']]),
  },

  // ---------- Filtres ----------
  {
    id: 'filtre-laiton-416', famille: 'filtres', marque: 'Codital', montage: 'THREADED', acs: false, page: 'p. 266',
    nom: 'Filtre Y à tamis laiton (416)',
    caracteristiques: 'Corps laiton • Taraudé',
    variantes: v([[10, 'P000LK', '2004160001200'], [15, 'P003T4', '2004160001500'], [20, 'P000LV', '2004160002000'], [25, 'P000LL', '2004160002600'], [32, 'P006I9', '2004160003300'], [40, 'P006IA', '2004160004000'], [50, 'P000LM', '2004160005000'], [65, 'P000LN', '2004160006600'], [80, 'P000LP', '2004160008000']]),
  },
  {
    id: 'filtre-laiton-vanne-purge', famille: 'filtres', marque: 'Codital', montage: 'THREADED', acs: false, page: 'p. 266',
    nom: 'Filtre laiton à vanne de purge',
    caracteristiques: 'Corps laiton • Vanne de purge intégrée • Taraudé',
    variantes: v([[15, 'P26375', '2024160001500'], [20, 'P25270', '2024160002000'], [25, 'P000LQ', '2024160002600'], [32, 'P000LR', '2024160003300'], [40, 'P000LS', '2024160004000'], [50, 'P000LT', '2024160005000']]),
  },
  {
    id: 'filtre-brides-f4240c', pnFixe: 'PN16', famille: 'filtres', marque: 'Tecofi', montage: 'FLANGED_STANDARD', acs: false, page: 'p. 266', optionRincage: true,
    nom: 'Filtre à tamis fonte à brides PN16 haute température (F4240C)',
    caracteristiques: 'Corps fonte GJL • Tamis inox 304 • PN16 • +200 °C',
    variantes: v([[15, 'F007UD', 'F4240C-0015'], [20, 'F007U8', 'F4240C-0020'], [25, 'F007U7', 'F4240C-0025'], [32, 'F007U6', 'F4240C-0032'], [40, 'F007TY', 'F4240C-0040'], [50, 'F007TX', 'F4240C-0050'], [65, 'F007TW', 'F4240C-0065'], [80, 'F007TV', 'F4240C-0080'], [100, 'F007TU', 'F4240C-0100'], [125, 'F007H4', 'F4240A-0125'], [150, 'F007TR', 'F4240C-0150'], [200, 'F007TT', 'F4240C-0200'], [250, 'F007TS', 'F4240C-0250']]),
  },
  {
    id: 'filtre-brides-f4240c-ea', famille: 'filtres', marque: 'Tecofi', montage: 'FLANGED_STANDARD', acs: true, page: 'p. 266', optionRincage: true,
    nom: 'Filtre à tamis Y fonte ductile à brides PN16 ACS (F4240C-EA)',
    caracteristiques: 'Corps fonte ductile • Tamis inox 304 • Joint EPDM ACS • 16 bar • -15 à +140 °C',
    variantes: v([[50, 'F007TK', 'F4240C-EA0050'], [65, 'F007TL', 'F4240C-EA0065'], [80, 'F007TM', 'F4240C-EA0080'], [100, 'F007TP', 'F4240C-EA0100'], [125, 'F007TQ', 'F4240C-EA0125']]),
  },

  // ---------- Manchettes d'écartement ----------
  {
    id: 'manchette-1195', pnFixe: 'PN10', famille: 'manchettes', marque: 'Sferaco', montage: 'FLANGED_STANDARD', acs: false, page: 'p. 262',
    nom: 'Manchette d’écartement à brides NF 29323 (série 1195)',
    caracteristiques: 'Écartement NF 29323 • PN10/16, PN10 en DN200',
    variantes: v([
      [40, 'F04445', '1195040', 'Longueur 103 mm'], [50, 'F04446', '1195050', 'Longueur 99 mm'], [65, 'F04447', '1195065', 'Longueur 108 mm'],
      [80, 'F04448', '1195080', 'Longueur 114 mm'], [100, 'F04449', '1195100', 'Longueur 120 mm'], [125, 'F04450', '1195125', 'Longueur 130 mm'],
      [150, 'F04451', '1195150', 'Longueur 144 mm'], [200, 'F04452', '1195200', 'Longueur 168 mm'],
    ]),
  },
  {
    id: 'manchette-1196', famille: 'manchettes', marque: 'Sferaco', montage: 'FLANGED_STANDARD', acs: false, page: 'p. 262',
    nom: 'Manchette d’écartement à brides DIN 3202 F4 avec purge 1/2" (série 1196)',
    caracteristiques: 'Écartement DIN 3202 F4 • Purge 1/2" • PN10/16',
    variantes: v([
      [40, 'F04471', '1196040', 'Longueur 107 mm'], [50, 'F04463', '1196050', 'Longueur 107 mm'], [65, 'F04474', '1196065', 'Longueur 124 mm'],
      [80, 'F04465', '1196080', 'Longueur 134 mm'], [100, 'F04464', '1196100', 'Longueur 138 mm'], [125, 'F04472', '1196125', 'Longueur 144 mm'],
      [150, 'F04473', '1196150', 'Longueur 154 mm'],
    ]),
  },
];
