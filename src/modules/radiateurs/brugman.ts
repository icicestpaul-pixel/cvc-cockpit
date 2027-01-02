import type { CatalogueRadiateurs, Modele, Raccordement, Taille } from './regles';
import { TAILLES_BRUGMAN } from './brugmanTailles';

/** Radiateurs Brugman : collections Casual, Centric et Vertical du « Manuel technique 2025 ». Le manuel ne donne ni prix ni code article. */
export type CollectionBrugman = 'casual' | 'centric' | 'verti';
export type Facade = 'nervures' | 'lisse' | 'lignesH' | 'lignesV';
export type FicheBrugman = {
  collection: CollectionBrugman; facade: Facade;
  /** Grille supérieure et joues latérales. Sur les verticaux : joues seules. */
  habillage: boolean;
  /** Consoles fournies avec le radiateur, ou à commander séparément. */
  consolesFournies: boolean;
  /** Seule teinte prévue au manuel : RAL 9016. */
  blancSeul: boolean;
  /** Place de la sortie basse à entraxe 50. */
  sortie: 'droite' | 'centre' | null;
  resume: string;
};
type Def = FicheBrugman & { nom: string; page: string; ep: Record<string, number> };

export const COLLECTIONS_BRUGMAN: [CollectionBrugman, string, string][] = [
  ['casual', 'Casual', 'Horizontal, latéral ou bas à droite'],
  ['centric', 'Centric', 'Horizontal, raccord central'],
  ['verti', 'Vertical', 'Centric Verti, H 1600 à 2200'],
];
const EP = { 11: 61, 21: 73, 22: 106, 33: 165 }, EP_PIANO = { 21: 74.5, 22: 107.5, 33: 166.5 };
const DEFS: Record<string, Def> = {
  c4: { nom: 'Compact 4', page: '8', ep: EP, collection: 'casual', facade: 'nervures', habillage: true, consolesFournies: true, blancSeul: false, sortie: null, resume: 'Nervuré, 4 raccords latéraux' },
  u6: { nom: 'Uni 6', page: '10', ep: EP, collection: 'casual', facade: 'nervures', habillage: true, consolesFournies: false, blancSeul: false, sortie: 'droite', resume: 'Nervuré, insert intégré, bas à droite' },
  pu: { nom: 'Piano Uni 6', page: '12', ep: EP_PIANO, collection: 'casual', facade: 'lisse', habillage: true, consolesFournies: false, blancSeul: false, sortie: 'droite', resume: 'Façade lisse, insert intégré, bas à droite' },
  hy: { nom: 'Hygiène', page: '14', ep: { 20: 73, 30: 165 }, collection: 'casual', facade: 'nervures', habillage: false, consolesFournies: false, blancSeul: false, sortie: 'droite', resume: 'Sans ailettes, pour la santé' },
  ce: { nom: 'Centric', page: '20', ep: EP, collection: 'centric', facade: 'nervures', habillage: true, consolesFournies: true, blancSeul: false, sortie: 'centre', resume: 'Nervuré, insert intégré' },
  pc: { nom: 'Piano Centric', page: '22', ep: EP_PIANO, collection: 'centric', facade: 'lisse', habillage: true, consolesFournies: true, blancSeul: false, sortie: 'centre', resume: 'Façade lisse, insert intégré' },
  cl: { nom: 'Centric Line', page: '24', ep: EP_PIANO, collection: 'centric', facade: 'lignesH', habillage: true, consolesFournies: true, blancSeul: true, sortie: 'centre', resume: 'Lignes horizontales, insert intégré' },
  vs: { nom: 'Centric Verti Standard', page: '30', ep: { 10: 51.5, 20: 73 }, collection: 'verti', facade: 'nervures', habillage: false, consolesFournies: true, blancSeul: true, sortie: 'centre', resume: 'Nervuré, sans habillage' },
  ve: { nom: 'Centric Verti', page: '32', ep: { 21: 73, 22: 106 }, collection: 'verti', facade: 'nervures', habillage: true, consolesFournies: true, blancSeul: false, sortie: 'centre', resume: 'Nervuré, joues latérales' },
  vp: { nom: 'Piano Centric Verti', page: '34', ep: { 21: 75, 22: 108 }, collection: 'verti', facade: 'lisse', habillage: true, consolesFournies: true, blancSeul: false, sortie: 'centre', resume: 'Façade lisse' },
  vl: { nom: 'Centric Verti Line', page: '36', ep: { 21: 75, 22: 108 }, collection: 'verti', facade: 'lignesV', habillage: true, consolesFournies: true, blancSeul: false, sortie: 'centre', resume: 'Lignes verticales' },
};
export const ORDRE_BRUGMAN = Object.values(DEFS).map((d) => d.nom);
export const estVertical = (m: Modele): boolean => m.gamme === 'verti';
/** Bouchon cité p. 38 pour raccorder par le haut les types 20 à 22. */
export const BOUCHON_HAUT = 'brug-13911990010';
/** Baisse de puissance maximale annoncée p. 38 en raccordement par le haut. */
export const COEF_HAUT = 0.85;

const consoleDe = (code: string, type: string): 'L' | 'J' => (code === 'c4' || type === '11' ? 'L' : 'J');
export const codeConsoles = (type: string, h: number): string => `brug-consoles-${type === '11' ? 'l' : 'j'}-${type}-${h}`;

/** [épaisseur mur à façade, axe des raccords au mur], en mm, lus sur les coupes cotées. */
function cotesMur(code: string, type: string, ep: number): [string, string] {
  if (code === 'vs') return type === '10' ? ['74', '40'] : ['101', '64'];
  if (estVertiCode(code)) return [String(ep + 28), type === '21' ? '64' : '81'];
  const f = (n: number): string => n.toLocaleString('fr-FR');
  if (type === '11') return [`${f(ep + 30)} à ${f(ep + 50)}`, '57 à 77'];
  if (code === 'c4') return [`${f(ep + 34)} à ${f(ep + 40)}`, type === '22' ? '87 à 93' : '71 à 77'];
  return [`${f(ep + 31)} à ${f(ep + 43)}`, type === '22' ? '84 à 96' : '68 à 80'];
}
const estVertiCode = (code: string): boolean => code.startsWith('v');

function raccordements(code: string, type: string): Raccordement[] {
  if (code === 'c4') return ['L'];
  if (code === 'vs' && type === '10') return ['C', 'L'];
  return estVertiCode(code) ? ['M', 'L'] : ['E', 'L'];
}

/** Ajoute les modèles, tailles et produits Brugman au catalogue des radiateurs. */
export function ajouterBrugman(modeles: Modele[], tailles: CatalogueRadiateurs['tailles'], produits: CatalogueRadiateurs['produits']): void {
  const parCode = new Map<string, Modele>();
  const source = (page: string): { doc: string; ref: string } => ({ doc: 'Brugman, manuel technique 2025', ref: `p. ${page}` });
  for (const ligne of TAILLES_BRUGMAN.trim().split('\n')) {
    const [code, type, hauteur, page, n, kgm, lm, liste] = ligne.split('|');
    const d = DEFS[code], h = Number(hauteur), ep = d.ep[type];
    let m = parCode.get(code);
    if (!m) {
      const { nom, page: _p, ep: _e, ...fiche } = d;
      m = { nom: `Brugman ${nom}`, gamme: d.collection, c: raccordements(code, type), aVerifier: false, tailles: [], fab: 'Brugman', fiche };
      parCode.set(code, m);
      modeles.push(m);
    }
    const [saillie, axe] = cotesMur(code, type, ep);
    for (const x of liste.split(' ')) {
      const [l, w, pre] = x.split(':').map(Number);
      const k: Taille = {
        code: `brug-${code}-${type}-${h}-${l}`, ref: `${d.nom} ${type}/${h}/${l}`, h, l, type, page, nom: `H ${h} x L ${l} mm`,
        p75: w, p55: 0, p45: 0, n: Number(n), elec: 0, ok: true, profondeur: ep,
        kg: Math.round(Number(kgm) * l / 100) / 10, litres: Math.round(Number(lm) * l / 10) / 100,
        c: raccordements(code, type), saillie, axe, prereglage: pre,
      };
      m.tailles.push(k);
      tailles.set(k.code, { k, m });
      produits.set(k.code, {
        id: k.code, manufacturer: 'Brugman', designation: `Radiateur Brugman ${d.nom} type ${type}, H ${h} x L ${l} mm`, reference: k.ref, kind: 'equipement', unit: 'U',
        characteristics: `${w} W en 75/65/20, blanc RAL 9016`, status: 'confirmed', source: source(page), priceHt: null,
      });
    }
    if (!d.consolesFournies) {
      const id = codeConsoles(type, h);
      produits.set(id, {
        id, manufacturer: 'Brugman', designation: `Consoles en ${consoleDe(code, type)} Brugman pour type ${type}, H ${h} mm, avec chevilles, vis, bouchon et purgeur`, reference: '', kind: 'hydraulique', unit: 'Jeu',
        status: 'to_confirm', source: source(d.page), priceHt: null,
      });
    }
  }
  produits.set(BOUCHON_HAUT, {
    id: BOUCHON_HAUT, manufacturer: 'Brugman', designation: 'Bouchon pour raccordement par le haut, Centric Verti types 20 à 22', reference: '13911990010', kind: 'hydraulique', unit: 'U',
    status: 'confirmed', source: source('38'), priceHt: null,
  });
}

/** Texte de fixation du manuel pour ce radiateur. */
export function texteConsoles(m: Modele, k: Taille): string {
  const code = k.code.split('-')[1];
  if (estVertical(m)) return k.type === '10' ? 'Consoles courtes, bouchon et purgeur livrés avec le radiateur.' : 'Consoles en J, bouchon et purgeur livrés avec le radiateur.';
  const t = consoleDe(code, k.type);
  const milieu = t === 'L' && k.l >= 1800 ? ' À partir de 1800 mm : un point de fixation en plus au milieu.' : '';
  return (m.fiche?.consolesFournies
    ? `Consoles en ${t}, chevilles, vis, bouchon et purgeur livrés avec le radiateur.`
    : `Consoles en ${t}, chevilles, vis, bouchon et purgeur à commander à part. Le manuel ne donne pas leur code article : ligne « à confirmer » dans la demande de prix.`) + milieu;
}
