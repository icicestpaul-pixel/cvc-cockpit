import type { Product } from '../../core/types';
import type { GeneratedLine } from '../../core/types';

/** Radiateurs Finimetal et robinetterie assortie : compatibilités et règles. Les désignations viennent de Supabase. */
export type Marque = 'F' | 'C' | 'D' | 'O' | 'G';
/** E : insert intégré entraxe 50. L : latéral 15/21. C : central 15/21 entraxe 50, sans insert. */
export type Raccordement = 'E' | 'L' | 'C';
/** e : équerre, d : droit, i : équerre inversé. */
export type Forme = 'e' | 'd' | 'i';
export type Regime = '75' | '55' | '45';
export type Role = 'tete' | 'corps' | 'kit' | 'kit+' | 'module' | 'retour' | 'raccord' | 'bouchon';
type Fixation = 'M30' | 'RA' | 'CC' | 'sans' | '';
type Piece = { m: Marque; role: Role; fix: Fixation; lot: number };
type Offre = { tetes: string[]; e: string[]; d: string[]; i?: string[]; re?: string; rd?: string };
type Niveau = 'ok' | 'dim' | 'conf';

export const MARQUES: Record<Marque, string> = {
  C: 'Comap',
  D: 'Danfoss',
  O: 'Oventrop',
  G: 'Giacomini',
  F: 'Finimetal',
};
export const NIVEAUX: Record<Niveau, string> = {
  ok: 'Confirmée par un fabricant',
  dim: 'Raccords compatibles',
  conf: 'À confirmer',
};
export const RACCORDEMENTS: Record<Raccordement, string> = {
  E: 'Insert intégré, entraxe 50',
  L: 'Latéral 15/21',
  C: 'Central, entraxe 50',
};
export const FORMES: Record<Forme, string> = {
  e: 'Équerre',
  d: 'Droit',
  i: 'Équerre inversé',
};
export const REGIMES: [Regime, string][] = [['75', '75/65'], ['55', '55/45'], ['45', '45/35']];
export const GAMMES: [Gamme, string][] = [['reggane', 'Reggane 3010'], ['t6', 'T6 3010'], ['vert', 'Verticaux'], ['deco', 'Chorus Décli’c'], ['sdb', 'Sèche-serviettes'], ['lamella', 'Lamella']];
export type Gamme = 'reggane' | 't6' | 'vert' | 'deco' | 'sdb' | 'lamella';
export const TUBES: [string, string][] = [['', 'À prévoir à part'], ['fini-racmc16', 'Multicouche 16 x 2'], ['fini-racmc20', 'Multicouche 20 x 2'], ['fini-racper12', 'PER 10/12'], ['fini-racper16', 'PER 13/16'], ['fini-racper20', 'PER 16/20'], ['fini-s11102', 'Cuivre 10/12'], ['fini-s11103', 'Cuivre 12/14'], ['fini-s11105', 'Cuivre 14/16'], ['fini-s11106', 'Cuivre 16/18']];

/** kit : tête comprise. kit+ : tête et retour compris. lot : pièces par conditionnement. */
export const ROBINETTERIE: Record<string, Piece> = {
  'fini-trvfin2': { m: 'F', role: 'tete', fix: 'M30', lot: 1 },
  'fini-csn15e': { m: 'F', role: 'corps', fix: 'M30', lot: 1 },
  'fini-csn15d': { m: 'F', role: 'corps', fix: 'M30', lot: 1 },
  'fini-msn15e': { m: 'F', role: 'corps', fix: 'sans', lot: 1 },
  'fini-msn15d': { m: 'F', role: 'corps', fix: 'sans', lot: 1 },
  'fini-crn15e': { m: 'F', role: 'retour', fix: '', lot: 1 },
  'fini-trn15d': { m: 'F', role: 'retour', fix: '', lot: 1 },
  'fini-kitrcd': { m: 'F', role: 'kit+', fix: '', lot: 1 },
  'fini-kitrcg': { m: 'F', role: 'kit+', fix: '', lot: 1 },
  'fini-vanhd': { m: 'F', role: 'module', fix: '', lot: 1 },
  'fini-vanhe': { m: 'F', role: 'module', fix: '', lot: 1 },
  'fini-s10005': { m: 'F', role: 'module', fix: '', lot: 1 },
  'fini-s10007': { m: 'F', role: 'module', fix: '', lot: 1 },
  'fini-r50desbl': { m: 'F', role: 'kit', fix: '', lot: 1 },
  'fini-r50desch': { m: 'F', role: 'kit', fix: '', lot: 1 },
  'fini-g00um0000a': { m: 'F', role: 'bouchon', fix: '', lot: 1 },
  'comap-r100100': { m: 'C', role: 'tete', fix: 'M30', lot: 1 },
  'comap-r110100': { m: 'C', role: 'tete', fix: 'M30', lot: 1 },
  'comap-r868404b': { m: 'C', role: 'corps', fix: 'M30', lot: 1 },
  'comap-r869404b': { m: 'C', role: 'corps', fix: 'M30', lot: 1 },
  'comap-r867404b': { m: 'C', role: 'corps', fix: 'M30', lot: 1 },
  'comap-r805404': { m: 'C', role: 'corps', fix: 'M30', lot: 1 },
  'comap-r807404': { m: 'C', role: 'corps', fix: 'M30', lot: 1 },
  'comap-rk858424': { m: 'C', role: 'kit+', fix: '', lot: 1 },
  'comap-rk859424': { m: 'C', role: 'kit+', fix: '', lot: 1 },
  'comap-rk857424': { m: 'C', role: 'kit+', fix: '', lot: 1 },
  'comap-428204b': { m: 'C', role: 'retour', fix: '', lot: 1 },
  'comap-429204b': { m: 'C', role: 'retour', fix: '', lot: 1 },
  'comap-960206-af': { m: 'C', role: 'module', fix: '', lot: 1 },
  'comap-965206-af': { m: 'C', role: 'module', fix: '', lot: 1 },
  'comap-748025': { m: 'C', role: 'corps', fix: 'M30', lot: 1 },
  'comap-748015': { m: 'C', role: 'corps', fix: 'M30', lot: 1 },
  'comap-749026': { m: 'C', role: 'corps', fix: 'M30', lot: 1 },
  'comap-749016': { m: 'C', role: 'corps', fix: 'M30', lot: 1 },
  'danfoss-015g3030': { m: 'D', role: 'tete', fix: 'M30', lot: 1 },
  'danfoss-015g3090': { m: 'D', role: 'tete', fix: 'RA', lot: 1 },
  'danfoss-015g4590': { m: 'D', role: 'tete', fix: 'RA', lot: 1 },
  'danfoss-015g3380': { m: 'D', role: 'tete', fix: 'RA', lot: 1 },
  'danfoss-013g4201': { m: 'D', role: 'corps', fix: 'RA', lot: 1 },
  'danfoss-013g4202': { m: 'D', role: 'corps', fix: 'RA', lot: 1 },
  'danfoss-013g4203': { m: 'D', role: 'corps', fix: 'RA', lot: 1 },
  'danfoss-013g7713': { m: 'D', role: 'corps', fix: 'RA', lot: 1 },
  'danfoss-013g7714': { m: 'D', role: 'corps', fix: 'RA', lot: 1 },
  'danfoss-013g7710': { m: 'D', role: 'corps', fix: 'RA', lot: 1 },
  'danfoss-003l0363': { m: 'D', role: 'retour', fix: '', lot: 1 },
  'danfoss-003l0364': { m: 'D', role: 'retour', fix: '', lot: 1 },
  'danfoss-003l0391': { m: 'D', role: 'module', fix: '', lot: 1 },
  'danfoss-003l0393': { m: 'D', role: 'module', fix: '', lot: 1 },
  'danfoss-013g7873': { m: 'D', role: 'module', fix: '', lot: 1 },
  'danfoss-013g7874': { m: 'D', role: 'module', fix: '', lot: 1 },
  'danfoss-013g7875': { m: 'D', role: 'module', fix: '', lot: 1 },
  'danfoss-013g4278': { m: 'D', role: 'kit', fix: '', lot: 1 },
  'danfoss-013g4276': { m: 'D', role: 'kit', fix: '', lot: 1 },
  'danfoss-013g4281': { m: 'D', role: 'kit', fix: '', lot: 1 },
  'danfoss-013g4279': { m: 'D', role: 'kit', fix: '', lot: 1 },
  'oventrop-1011465': { m: 'O', role: 'tete', fix: 'M30', lot: 1 },
  'oventrop-1011365': { m: 'O', role: 'tete', fix: 'M30', lot: 1 },
  'oventrop-1012066': { m: 'O', role: 'tete', fix: 'M30', lot: 1 },
  'oventrop-1012069': { m: 'O', role: 'tete', fix: 'M30', lot: 1 },
  'oventrop-1183704': { m: 'O', role: 'corps', fix: 'M30', lot: 1 },
  'oventrop-1183804': { m: 'O', role: 'corps', fix: 'M30', lot: 1 },
  'oventrop-1183904': { m: 'O', role: 'corps', fix: 'M30', lot: 1 },
  'oventrop-1091062': { m: 'O', role: 'retour', fix: '', lot: 1 },
  'oventrop-1091162': { m: 'O', role: 'retour', fix: '', lot: 1 },
  'oventrop-1015813': { m: 'O', role: 'module', fix: '', lot: 1 },
  'oventrop-1015814': { m: 'O', role: 'module', fix: '', lot: 1 },
  'oventrop-1184083': { m: 'O', role: 'corps', fix: 'M30', lot: 1 },
  'oventrop-1184084': { m: 'O', role: 'corps', fix: 'M30', lot: 1 },
  'giacomini-r470hx001': { m: 'G', role: 'tete', fix: 'M30', lot: 1 },
  'giacomini-r469hx001': { m: 'G', role: 'tete', fix: 'M30', lot: 1 },
  'giacomini-r470x001': { m: 'G', role: 'tete', fix: 'CC', lot: 1 },
  'giacomini-r469x001': { m: 'G', role: 'tete', fix: 'CC', lot: 1 },
  'giacomini-r401lx033': { m: 'G', role: 'corps', fix: 'M30', lot: 1 },
  'giacomini-r402lx033': { m: 'G', role: 'corps', fix: 'M30', lot: 1 },
  'giacomini-r415lx033': { m: 'G', role: 'corps', fix: 'M30', lot: 1 },
  'giacomini-r401hdbx103': { m: 'G', role: 'corps', fix: 'M30', lot: 1 },
  'giacomini-r402hdbx103': { m: 'G', role: 'corps', fix: 'M30', lot: 1 },
  'giacomini-r16x033': { m: 'G', role: 'retour', fix: '', lot: 1 },
  'giacomini-r17x033': { m: 'G', role: 'retour', fix: '', lot: 1 },
  'giacomini-r387x002': { m: 'G', role: 'module', fix: '', lot: 1 },
  'giacomini-r388x002': { m: 'G', role: 'module', fix: '', lot: 1 },
  'giacomini-r385tx013': { m: 'G', role: 'corps', fix: 'CC', lot: 1 },
  'giacomini-r386tx013': { m: 'G', role: 'corps', fix: 'CC', lot: 1 },
  'fini-racmc16': { m: 'F', role: 'raccord', fix: '', lot: 1 },
  'fini-racmc20': { m: 'F', role: 'raccord', fix: '', lot: 1 },
  'fini-racper12': { m: 'F', role: 'raccord', fix: '', lot: 10 },
  'fini-racper16': { m: 'F', role: 'raccord', fix: '', lot: 10 },
  'fini-racper20': { m: 'F', role: 'raccord', fix: '', lot: 10 },
  'fini-s11102': { m: 'F', role: 'raccord', fix: '', lot: 2 },
  'fini-s11103': { m: 'F', role: 'raccord', fix: '', lot: 2 },
  'fini-s11105': { m: 'F', role: 'raccord', fix: '', lot: 2 },
  'fini-s11106': { m: 'F', role: 'raccord', fix: '', lot: 2 },
};

export const OFFRE: Record<Raccordement, Record<Marque, Offre>> = {
  E: {
    F: { tetes: ['fini-trvfin2'], e: ['fini-vanhe', 'fini-s10007'], d: ['fini-vanhd', 'fini-s10005'] },
    C: { tetes: ['comap-r100100', 'comap-r110100'], e: ['comap-965206-af'], d: ['comap-960206-af'] },
    D: { tetes: ['danfoss-015g3030'], e: ['danfoss-003l0393', 'danfoss-013g7874', 'danfoss-013g7875'], d: ['danfoss-003l0391', 'danfoss-013g7873'] },
    O: { tetes: ['oventrop-1011465', 'oventrop-1011365', 'oventrop-1012066', 'oventrop-1012069'], e: ['oventrop-1015814'], d: ['oventrop-1015813'] },
    G: { tetes: ['giacomini-r470hx001', 'giacomini-r469hx001', 'fini-trvfin2'], e: ['giacomini-r388x002'], d: ['giacomini-r387x002'] },
  },
  L: {
    F: { tetes: ['fini-trvfin2'], e: ['fini-csn15e', 'fini-msn15e', 'fini-kitrcd', 'fini-kitrcg'], d: ['fini-csn15d', 'fini-msn15d'], re: 'fini-crn15e', rd: 'fini-trn15d' },
    C: { tetes: ['comap-r100100', 'comap-r110100'], e: ['comap-rk858424', 'comap-r868404b'], d: ['comap-rk859424', 'comap-r869404b', 'comap-r805404'], i: ['comap-rk857424', 'comap-r867404b', 'comap-r807404'], re: 'comap-428204b', rd: 'comap-429204b' },
    D: { tetes: ['danfoss-015g3090', 'danfoss-015g4590', 'danfoss-015g3380'], e: ['danfoss-013g4201', 'danfoss-013g7713'], d: ['danfoss-013g4202', 'danfoss-013g7714'], i: ['danfoss-013g4203', 'danfoss-013g7710'], re: 'danfoss-003l0363', rd: 'danfoss-003l0364' },
    O: { tetes: ['oventrop-1011465', 'oventrop-1011365', 'oventrop-1012066', 'oventrop-1012069'], e: ['oventrop-1183704'], d: ['oventrop-1183804'], i: ['oventrop-1183904'], re: 'oventrop-1091062', rd: 'oventrop-1091162' },
    G: { tetes: ['giacomini-r470hx001', 'giacomini-r469hx001'], e: ['giacomini-r401lx033', 'giacomini-r401hdbx103'], d: ['giacomini-r402lx033', 'giacomini-r402hdbx103'], i: ['giacomini-r415lx033'], re: 'giacomini-r16x033', rd: 'giacomini-r17x033' },
  },
  C: {
    F: { tetes: [], e: ['fini-r50desbl', 'fini-r50desch'], d: ['fini-r50desbl', 'fini-r50desch'] },
    C: { tetes: ['comap-r100100', 'comap-r110100'], e: ['comap-748025', 'comap-748015'], d: ['comap-749026', 'comap-749016'] },
    D: { tetes: [], e: ['danfoss-013g4281', 'danfoss-013g4279'], d: ['danfoss-013g4278', 'danfoss-013g4276'] },
    O: { tetes: ['oventrop-1012066', 'oventrop-1012069', 'oventrop-1011465', 'oventrop-1011365'], e: ['oventrop-1184084'], d: ['oventrop-1184083'] },
    G: { tetes: ['giacomini-r470x001', 'giacomini-r469x001'], e: ['giacomini-r386tx013'], d: ['giacomini-r385tx013'] },
  },
};

export const COMPAT: Record<Raccordement, Record<Marque, [Niveau, string]>> = {
  E: {
    F: ['ok', 'Tête et robinets d’isolement prévus par Finimetal pour ces radiateurs (p. 53, 55 et 158).'],
    C: ['ok', 'Finimetal cite les têtes Senso et Sensity (p. 53 et 54). Modules Comap : 3/4" Eurocône femelle côté radiateur, entraxe 50.'],
    D: ['ok', 'Danfoss liste Reggane 3010 et T6 3010 pour ses têtes M30 (catalogue 2026, p. 24). Finimetal cite l’ancienne tête RAW-K, que Danfoss remplace par la React M30.'],
    O: ['ok', 'L’insert du radiateur est un Oventrop M30 x 1,5 et Finimetal cite les têtes Uni (p. 53). La Pinox H, aussi citée, n’est plus fabriquée.'],
    G: ['conf', 'Le filetage M30 x 1,5 est le même, mais Giacomini réserve ces têtes à ses robinets série H et Finimetal ne les cite pas. À faire confirmer, ou prendre la tête TRVFIN2. Les corps R387 et R388 ont bien l’entraxe 50 en 3/4".'],
  },
  L: {
    F: ['ok', 'Corps, coudes et tés prévus par Finimetal pour la génération 3010 (p. 156 et 157).'],
    C: ['dim', 'Orifices 15/21 femelles du radiateur, raccords mâles 1/2" chez Comap. Têtes et corps en M30 x 1,5.'],
    D: ['dim', 'Orifices 15/21 femelles du radiateur, raccords mâles 1/2" chez Danfoss. Ces corps prennent les têtes à fixation RA, pas les têtes M30.'],
    O: ['dim', 'Orifices 15/21 femelles du radiateur, raccords mâles R 1/2 chez Oventrop. Têtes et corps en M30 x 1,5.'],
    G: ['dim', 'Orifices 15/21 femelles du radiateur, raccords mâles 1/2" chez Giacomini. Têtes et corps en M30 x 1,5.'],
  },
  C: {
    F: ['ok', 'Robinets design entraxe 50 prévus par Finimetal pour ses modèles à raccordement central (p. 155), en installation bitube.'],
    C: ['dim', 'Sortie mâle 1/2" et entraxe 50 chez Comap, comme les orifices du radiateur. Bitube.'],
    D: ['dim', 'Kit VHX-DUO pour 2 orifices 1/2" à entraxe 50. Finimetal vend lui-même un kit VHX-D/RAX pour Kos et Faro (p. 90).'],
    O: ['dim', 'Multiblock T : 1/2" côté radiateur et entraxe 50, comme les orifices du radiateur. Bitube.'],
    G: ['dim', 'Entraxe 50, adaptateurs mâles 1/2" fournis. Têtes Giacomini Clip-Clap.'],
  },
};

export type Taille = {
  code: string; ref: string; h: number; l: number; type: string; nom: string; page: string;
  p75: number; p55: number; p45: number; n: number; elec: number; ok: boolean;
  /** Épaisseur en mm lue dans le catalogue, si indiquée (Lamella 65/95/120 mm). */
  profondeur?: number;
  /** Nombre de tubes lu dans le catalogue (Chorus Décli’c). */
  tubes?: number;
  /** Énergie lue dans le catalogue : eau chaude, électrique ou mixte. */
  energie?: string;
  /** Présence d'un soufflant Speed’Air. */
  soufflant?: boolean;
  /** Type de raccordement lu dans le catalogue (lateral, central_50…). */
  raccordement?: string;
};
export type Modele = { nom: string; gamme: Gamme; c: Raccordement[]; aVerifier: boolean; tailles: Taille[]; tubes?: number };

/** Forme et dimensions du radiateur pour la vue 3D, déduites du modèle et de la taille lus en base. */
function caracteristiques3D(m: Modele, k: Taille): { forme: 'panneau' | 'lamella' | 'vert' | 'deco' | 'sdb'; largeur: number; hauteur: number; profondeur: number; elements?: number; typePanneau?: string } {
  const nom = m.nom.toLowerCase();
  const type = / type (\d+)$/.exec(m.nom)?.[1] ?? '';
  switch (m.gamme) {
    case 'lamella': {
      const ep = k.profondeur || Number(/ép\. (65|95|120) mm/.exec(m.nom)?.[1]) || 100;
      return { forme: 'lamella', largeur: (k.l || 1000) / 1000, hauteur: (k.h || 600) / 1000, profondeur: ep / 1000 };
    }
    case 'vert':
      return { forme: 'vert', largeur: (k.l || 450) / 1000, hauteur: (k.h || 1800) / 1000, profondeur: 0.065 };
    case 'deco':
      return { forme: 'deco', largeur: (k.l || 600) / 1000, hauteur: (k.h || 755) / 1000, profondeur: 0.06, elements: k.tubes ?? m.tubes };
    case 'sdb':
      return { forme: 'sdb', largeur: (k.l || 500) / 1000, hauteur: (k.h || 1200) / 1000, profondeur: 0.06 };
    default: {
      // Panneaux Reggane / T6 : profondeur selon le type (10 = 61 mm, 11 = 61, 21 = 66, 22 = 100, 33 = 155 mm).
      const prof: Record<string, number> = { '10': 0.061, '11': 0.061, '21': 0.066, '22': 0.1, '32': 0.15, '33': 0.155 };
      const habille = nom.includes('habill') || nom.includes('déco') || nom.includes('deco');
      const profondeur = prof[type] ?? (/^\d?1$/.test(type) ? 0.061 : type === '21' ? 0.066 : 0.1);
      return { forme: 'panneau', largeur: (k.l || 1000) / 1000, hauteur: (k.h || 600) / 1000, profondeur: habille ? profondeur + 0.012 : profondeur, typePanneau: type };
    }
  }
}

export function modele3DRadiateur(m: Modele, k: Taille): {
  type: 'radiateur'; largeur: number; hauteur: number; profondeur: number; forme: 'panneau' | 'lamella' | 'vert' | 'deco' | 'sdb'; elements?: number; typePanneau?: string; titre: string;
  nom: string; energie?: string; soufflant?: boolean; raccordement?: string;
} {
  return {
    type: 'radiateur', ...caracteristiques3D(m, k),
    titre: `${m.nom} — ${k.h} x ${k.l} mm`,
    nom: m.nom,
    energie: k.energie,
    soufflant: k.soufflant,
    raccordement: k.raccordement,
  };
}
export type CatalogueRadiateurs = {
  modeles: Modele[];
  tailles: Map<string, { k: Taille; m: Modele }>;
  produits: Map<string, Product>;
};
/** Ligne lue par loadFamily. */
export type LigneFamille = {
  code: string | null; reference: string; label: string | null; status: string; document_page: string | null;
  attributes: unknown; product: { name: string; unit: string | null; characteristics: unknown };
};
export const FAMILLES_RADIATEURS = ['radiateurs-panneaux', 'panneaux-habilles', 'radiateurs-verticaux', 'radiateurs-decoratifs', 'seche-serviettes', 'lamella'];
/** [famille, fabricant] */
export const FAMILLES_ROBINETTERIE: [string, string][] = [
  ['robinetterie-radiateurs', 'finimetal'], ['accessoires-radiateurs', 'finimetal'], ['robinetterie-comap', 'comap'],
  ['robinetterie-danfoss', 'danfoss'], ['robinetterie-oventrop', 'oventrop'], ['robinetterie-giacomini', 'giacomini'],
];

function raccordementsDe(famille: string, nom: string, rac: string): [Raccordement[], boolean] {
  if (famille === 'lamella') return [['L'], false];
  if (famille === 'radiateurs-panneaux' || famille === 'panneaux-habilles') return [rac === 'lateral' ? ['L'] : ['E', 'L'], false];
  if (famille === 'radiateurs-verticaux') return [['C'], false];
  if (famille === 'radiateurs-decoratifs') return [['L'], false];
  const [n, energie] = nom.split(' — ');
  if (energie === 'électrique') return [[], false];
  if (energie === 'mixte') return n.includes('Raccord Central') || n === 'Chorus Bains' ? [['C'], false] : [['L'], true];
  if (rac === 'central_50' || ['Arborescence', 'Arborescence Smart', 'Sanaga'].includes(n)) return [['C'], false];
  if (['Lemo', 'Bawa Double', 'Squara', 'Squasy'].includes(n)) return [['C', 'L'], false];
  return [['L'], n === 'Tahiti Surf Chromé'];
}

export function construireCatalogue(
  radiateurs: [string, LigneFamille[]][],
  robinetterie: [string, LigneFamille[]][],
): CatalogueRadiateurs {
  const modeles = new Map<string, Modele>();
  const tailles: CatalogueRadiateurs['tailles'] = new Map();
  const produits = new Map<string, Product>();
  const ajouter = (r: LigneFamille, fabricant: string, caracteristiques: string): void => {
    if (!r.code) return;
    produits.set(r.code, {
      id: r.code, manufacturer: fabricant, designation: r.label ?? r.product.name, reference: r.reference, kind: 'equipement',
      unit: r.product.unit || 'U', characteristics: caracteristiques || undefined, status: r.status === 'to_confirm' ? 'to_confirm' : 'confirmed',
      source: { doc: `Catalogue ${fabricant}`, ref: r.document_page ? `p. ${r.document_page}` : undefined }, priceHt: null,
    });
  };
  for (const [famille, lignes] of radiateurs) for (const r of lignes) {
    if (!r.code) continue;
    const a = (r.attributes ?? {}) as Record<string, unknown>;
    const num = (k: string): number => Number(a[k]) || 0;
    const type = / type (\d+)$/.exec(r.product.name)?.[1] ?? '';
    let nom = type ? r.product.name.replace(/ type \d+$/, '') : r.product.name;
    const rac = String(a.raccordement ?? '');
    if (famille === 'seche-serviettes' && rac === 'central_50' && nom.startsWith('Banga')) nom = nom.replace(' — ', ' Raccord Central — ');
    let m = modeles.get(nom);
    if (!m) {
      const [c, aVerifier] = raccordementsDe(famille, nom, rac);
      const gamme: Gamme = famille === 'radiateurs-verticaux' ? 'vert' : famille === 'radiateurs-decoratifs' ? 'deco' : famille === 'seche-serviettes' ? 'sdb' : famille === 'lamella' ? 'lamella' : nom.startsWith('Reggane') ? 'reggane' : 't6';
      m = { nom, gamme, c, aVerifier, tailles: [] };
      modeles.set(nom, m);
    }
    const p75 = num('w_75_65_20') || num('w_dt50');
    const libelle = (r.label ?? r.reference).split(' — ');
    const k: Taille = {
      code: r.code, ref: r.reference, h: num('hauteur'), l: num('longueur'), type, page: r.document_page ?? '', p75,
      nom: type ? `H ${num('hauteur')} x L ${num('longueur')} mm` : libelle.slice(m.gamme === 'sdb' ? 2 : 1).join(' — '),
      p55: num('w_55_45_20') || num('w_dt30'), p45: num('w_45_35_20'), n: num('pente_n'), elec: num('w_electrique'), ok: r.status !== 'to_confirm',
      profondeur: num('epaisseur') || num('profondeur') || undefined,
      tubes: num('tubes') || undefined,
      energie: String(a.energie ?? '') || undefined,
      soufflant: Boolean(a.soufflant) || undefined,
      raccordement: rac || undefined,
    };
    m.tailles.push(k);
    tailles.set(k.code, { k, m });
    const tubes = num('tubes');
    if (tubes && m.tubes === undefined) m.tubes = tubes;
    ajouter(r, 'Finimetal', [p75 ? `${p75} W en 75/65/20` : '', k.elec ? `${k.elec} W électriques` : '', 'blanc RAL 9016'].filter(Boolean).join(', '));
  }
  for (const m of modeles.values()) m.tailles.sort((x, y) => x.type.localeCompare(y.type) || x.h - y.h || x.l - y.l);
  for (const [fabricant, lignes] of robinetterie) for (const r of lignes) if (r.code && ROBINETTERIE[r.code]) ajouter(r, fabricant, '');
  return { modeles: [...modeles.values()].sort((x, y) => x.nom.localeCompare(y.nom, 'fr')), tailles, produits };
}

/** Puissance au régime demandé : valeur imprimée, sinon calculée avec la pente n du radiateur. */
export function watts(k: Taille, r: Regime): { w: number; calc: boolean } {
  const lu = r === '75' ? k.p75 : r === '55' ? k.p55 : k.p45;
  if (lu || !k.p75) return { w: lu, calc: false };
  const n = k.n || (k.p45 ? Math.log(k.p75 / k.p45) / Math.log(2.5) : k.p55 ? Math.log(k.p75 / k.p55) / Math.log(5 / 3) : 1.3);
  return { w: Math.round(k.p75 * ((r === '55' ? 30 : 20) / 50) ** n), calc: true };
}

export type ChoixRadiateur = {
  id: string; piece: string; modele: string; code: string; qty: number; regime: Regime; besoin: number | null;
  c: Raccordement | ''; marque: Marque | ''; forme: Forme; corps: string;
  /** '-' : sans tête, '' : tête comprise ou sans objet. */
  tete: string; tube: string;
};
export const RADIATEUR_DEFAUT: ChoixRadiateur = {
  id: '', piece: '', modele: 'Reggane 3010 Compact', code: 'fini-22k-600-1000', qty: 1, regime: '75', besoin: null,
  c: 'L', marque: 'C', forme: 'e', corps: '', tete: '', tube: '',
};
const estKit = (code: string): boolean => ROBINETTERIE[code]?.role.startsWith('kit') ?? false;

export function tetesDe(r: ChoixRadiateur): string[] {
  const x = ROBINETTERIE[r.corps];
  if (!r.marque || !r.c || !x) return [];
  const fix = r.c === 'E' ? 'M30' : x.fix;
  return estKit(r.corps) || fix === 'sans' ? [] : OFFRE[r.c][r.marque].tetes.filter((t) => ROBINETTERIE[t].fix === fix);
}
/** Sortie 3/4" Eurocône documentée : les raccords de tube Finimetal s'y montent. */
export const sortieEurocone = (r: ChoixRadiateur): boolean => r.marque !== '' && (r.c === 'E' || (r.c === 'C' && r.marque !== 'D' && r.marque !== 'F'));

/** Remplace toute option qui n'existe pas pour ce radiateur par la première valable. */
export function normaliser(x: Partial<ChoixRadiateur>, cat: CatalogueRadiateurs): ChoixRadiateur {
  const r: ChoixRadiateur = { ...RADIATEUR_DEFAUT, ...x };
  const m = cat.modeles.find((o) => o.nom === r.modele) ?? cat.modeles[0];
  if (!m) return r;
  const t = cat.tailles.get(r.code);
  r.modele = m.nom;
  if (!t || t.m !== m) r.code = m.tailles[0].code;
  r.qty = Math.min(999, Math.max(1, Math.round(r.qty || 1)));
  if (m.c.length === 0) { r.c = ''; r.marque = ''; } else if (r.c === '' || !m.c.includes(r.c)) r.c = m.c[0];
  if (r.marque && r.c) {
    const o = OFFRE[r.c][r.marque];
    if (!o[r.forme]) r.forme = 'e';
    const corps = o[r.forme] ?? o.e;
    if (!corps.includes(r.corps)) r.corps = corps[0];
    const tetes = tetesDe(r);
    if (tetes.length === 0) r.tete = ''; else if (r.tete !== '-' && !tetes.includes(r.tete)) r.tete = tetes[0];
  } else { r.corps = ''; r.tete = ''; }
  if (!sortieEurocone(r)) r.tube = '';
  return r;
}

export type PieceKit = { code: string; n: number; lot: number };
/** Toutes les pièces d'un radiateur : radiateur, tête, corps, retour, raccords, bouchons. */
export function kit(x: ChoixRadiateur, cat: CatalogueRadiateurs): PieceKit[] {
  const r = normaliser(x, cat);
  const out: PieceKit[] = [{ code: r.code, n: 1, lot: 1 }];
  if (r.marque && r.c) {
    const o = OFFRE[r.c][r.marque];
    if (r.tete && r.tete !== '-') out.push({ code: r.tete, n: 1, lot: 1 });
    out.push({ code: r.corps, n: 1, lot: 1 });
    const retour = r.forme === 'd' ? o.rd : o.re;
    if (r.c === 'L' && ROBINETTERIE[r.corps].role !== 'kit+' && retour) out.push({ code: retour, n: 1, lot: 1 });
    if (r.tube) out.push({ code: r.tube, n: 2, lot: ROBINETTERIE[r.tube].lot });
  }
  // Insert intégré utilisé en latéral : 2 bouchons pleins sur les orifices du bas (p. 53 et 159).
  if (r.c === 'L' && cat.tailles.get(r.code)?.m.c.includes('E')) out.push({ code: 'fini-g00um0000a', n: 2, lot: 1 });
  return out;
}
const giacominiAConfirmer = (r: ChoixRadiateur): boolean => r.c === 'E' && r.marque === 'G' && r.tete.startsWith('giacomini-');

/** Une seule ligne par référence pour tout le projet, avec les pièces de la maison en note. */
export function genererRadiateurs(liste: ChoixRadiateur[], cat: CatalogueRadiateurs): GeneratedLine[] {
  const sommes = new Map<string, { n: number; lot: number; pieces: Map<string, number>; note: string }>();
  for (const e of liste) {
    const r = normaliser(e, cat);
    for (const k of kit(r, cat)) {
      const s = sommes.get(k.code) ?? { n: 0, lot: k.lot, pieces: new Map<string, number>(), note: '' };
      s.n += k.n * r.qty;
      if (k.code === r.code && r.piece.trim()) s.pieces.set(r.piece.trim(), (s.pieces.get(r.piece.trim()) ?? 0) + r.qty);
      if (k.code === r.tete && giacominiAConfirmer(r)) s.note = 'À confirmer par Giacomini sur un insert intégré Finimetal.';
      if (k.code === 'fini-g00um0000a') s.note = 'Raccordement latéral : remplace les bouchons des 2 orifices du bas.';
      sommes.set(k.code, s);
    }
  }
  return [...sommes].map(([productId, s]) => ({
    productId, qty: Math.ceil(s.n / s.lot),
    note: [[...s.pieces].map(([p, n]) => (n > 1 ? `${p} x ${n}` : p)).join(', '), s.note].filter(Boolean).join(' ') || undefined,
  }));
}
export const puissanceTotale = (liste: ChoixRadiateur[], cat: CatalogueRadiateurs): number =>
  liste.reduce((t, e) => { const r = normaliser(e, cat); const k = cat.tailles.get(r.code)?.k; return t + (k ? k.p75 * r.qty : 0); }, 0);

export function alertesRadiateurs(liste: ChoixRadiateur[], cat: CatalogueRadiateurs): string[] {
  const rs = liste.map((e) => normaliser(e, cat));
  const out: string[] = [];
  if (rs.some(giacominiAConfirmer)) out.push('Têtes Giacomini sur un insert intégré Finimetal : fais confirmer l’association par Giacomini, ou prends la tête TRVFIN2.');
  const noms = [...new Set(rs.filter((r) => r.marque && cat.tailles.get(r.code)?.m.aVerifier).map((r) => r.modele))];
  if (noms.length) out.push(`${noms.join(', ')} : le catalogue ne montre pas clairement les deux orifices à utiliser. Vérifie le raccordement avant de commander.`);
  return out;
}
/** Groupe du listing pour une ligne du module radiateurs. */
export function groupeRadiateur(productId: string | undefined): 'radiateur' | 'robinetterie' | 'raccord' {
  const role = productId ? ROBINETTERIE[productId]?.role : undefined;
  return !role ? 'radiateur' : role === 'raccord' || role === 'bouchon' ? 'raccord' : 'robinetterie';
}
