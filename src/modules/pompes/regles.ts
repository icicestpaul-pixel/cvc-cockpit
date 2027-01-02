import type { GeneratedLine, Product } from '../../core/types';
import { brideRetenue, pBoulon, pBride, pJoint, produitVanne, pnEffectif } from '../vannes-equipements/regles';
import type { BrideType, Pn } from '../vannes-equipements/vannesEquipementsData';
import { ACCESSOIRES, POMPES, POMPE_PAR_ID, type Accessoire, type Marque, type Pompe, type Usage } from './donnees';
import { debitMax, hauteur, pointReference } from './courbes';

export type ChoixPompe = {
  id: string;
  pompeId: string;
  /** Nombre de postes identiques. */
  qty: number;
  /** Point de fonctionnement demandé : m³/h, m, et hauteur géométrique (relevage, surpression). */
  q: number;
  h: number;
  hgeo: number;
  avecKit: boolean;
  bride: BrideType;
  /** Accessoires optionnels cochés (identifiants du catalogue). */
  options: string[];
  /** Relevage : poste à 2 pompes. */
  duo: boolean;
  /** Pompe proposée en équivalence de ce modèle. */
  equivalentDe?: string;
  repere: string;
  /** Réseau de chauffage servi (module régulation). */
  reseauId?: string;
};

export type CategorieId = 'collectif' | 'domestique' | 'ecs' | 'relevage' | 'surpression';

export const CATEGORIES: { id: CategorieId; label: string; detail: string; usages: Usage[] }[] = [
  { id: 'collectif', label: 'Circulateurs collectifs', detail: 'Chauffage et climatisation', usages: ['chauffage'] },
  { id: 'domestique', label: 'Domestique et solaire', detail: 'Petits circuits', usages: ['domestique', 'solaire'] },
  { id: 'ecs', label: 'Eau chaude sanitaire', detail: 'Bouclage, corps inox ou bronze', usages: ['ecs'] },
  { id: 'relevage', label: 'Relevage', detail: 'Eaux claires et usées', usages: ['relevage'] },
  { id: 'surpression', label: 'Surpression et maintien', detail: 'Eau froide, bâches', usages: ['surpression', 'maintien'] },
];

export const categorieDe = (p: Pompe): CategorieId => CATEGORIES.find((c) => c.usages.includes(p.usage))?.id ?? 'collectif';

/** Gammes d'une catégorie et d'une marque, dans l'ordre du catalogue. */
export function gammesDe(categorie: CategorieId, marque: Marque): string[] {
  return [...new Set(POMPES.filter((p) => p.marque === marque && categorieDe(p) === categorie).map((p) => p.gamme))];
}

export const pompeDe = (id: string): Pompe | undefined => POMPE_PAR_ID.get(id);

export function choixPour(p: Pompe, base?: Partial<ChoixPompe>): ChoixPompe {
  const r = pointReference(p);
  return {
    id: '', pompeId: p.id, qty: 1, q: r.q, h: r.h, hgeo: 0, avecKit: true, bride: 'collerette_11B1', duo: false, repere: '',
    ...base,
    options: optionsDe(p, base?.duo ?? false).filter((o) => o.defaut).map((o) => o.acc.id),
  };
}

// ---------- Équivalence Wilo <-> Grundfos ----------

/** Gammes correspondantes, par ordre de préférence. */
const WILO_VERS_GRUNDFOS: Record<string, string[]> = {
  'Stratos MAXO': ['MAGNA3', 'MAGNA1'],
  'Stratos MAXO-D': ['MAGNA3 D', 'MAGNA1 D'],
  'Stratos MAXO-Z': ['MAGNA3 N', 'MAGNA1 N'],
  'Yonos MAXO': ['MAGNA1', 'MAGNA3'],
  'Yonos MAXO-D': ['MAGNA1 D', 'MAGNA3 D'],
  'Yonos PICO-D': ['MAGNA1 D', 'MAGNA3 D'],
  'Yonos PICO': ['ALPHA1 GO', 'ALPHA2 GO'],
  'Varios PICO-STG': ['ALPHA2 GO', 'ALPHA1 GO', 'ALPHA SOLAR'],
  'Poly Yonos PICO': ['ALPHA1 GO', 'ALPHA2 GO'],
  'Yonos GIGA2.0-I': ['TP', 'MAGNA3', 'NB / NBG'],
  'Yonos GIGA2.0-D': ['TPE3 D', 'TPD', 'MAGNA3 D'],
  'VeroTwin-DPL': ['TPD', 'TPE3 D'],
  'Star-Z NOVA': ['COMFORT PM'],
  'Star-Z': ['UP-N', 'UPS-N', 'ALPHA1 N', 'ALPHA2 N'],
  'TOP-Z': ['UPS-N', 'MAGNA1 N', 'MAGNA3 N', 'TP inox'],
  'VeroLine-IP-Z': ['TP inox', 'UPS-N'],
  'Drain TM/TMR/TMW 32': ['Unilift CC', 'Unilift KP', 'Unilift AP12'],
  'Rexa MINI3': ['Unilift AP35', 'Unilift AP35B', 'Unilift AP50', 'Unilift AP50B'],
  'Rexa UNI': ['Unilift AP50B', 'Unilift AP35B', 'Unilift AP50'],
  'Padus UNI': ['Unilift AP12'],
  'Atmos GIGA-N': ['NK / NKG'],
  'Atmos GIGA-B': ['NB / NBG', 'NBE / NBGE'],
  'Atmos GIGA-I': ['NB / NBG'],
  'Stratos GIGA2.0-I': ['TP', 'NB / NBG'],
  'Stratos GIGA2.0-D': ['TPE3 D', 'TPD'],
};

const GRUNDFOS_VERS_WILO: Record<string, string[]> = {
  MAGNA3: ['Stratos MAXO', 'Yonos MAXO'],
  'MAGNA3 D': ['Stratos MAXO-D', 'Yonos MAXO-D'],
  'MAGNA3 N': ['Stratos MAXO-Z', 'TOP-Z'],
  MAGNA1: ['Yonos MAXO', 'Stratos MAXO'],
  'MAGNA1 D': ['Yonos MAXO-D', 'Stratos MAXO-D', 'Yonos PICO-D'],
  'MAGNA1 N': ['Stratos MAXO-Z', 'TOP-Z'],
  TP: ['Yonos GIGA2.0-I'],
  TPD: ['VeroTwin-DPL', 'Yonos GIGA2.0-D'],
  'TPE3 D': ['Yonos GIGA2.0-D', 'VeroTwin-DPL'],
  'TP inox': ['VeroLine-IP-Z', 'TOP-Z'],
  'ALPHA1 GO': ['Yonos PICO', 'Varios PICO-STG'],
  'ALPHA2 GO': ['Yonos PICO', 'Varios PICO-STG'],
  'ALPHA SOLAR': ['Varios PICO-STG'],
  'COMFORT PM': ['Star-Z NOVA', 'Star-Z'],
  'ALPHA1 N': ['Star-Z', 'Stratos MAXO-Z'],
  'ALPHA2 N': ['Star-Z', 'Stratos MAXO-Z'],
  'UP-N': ['Star-Z'],
  'UPS-N': ['Star-Z', 'TOP-Z'],
  'Unilift CC': ['Drain TM/TMR/TMW 32'],
  'Unilift KP': ['Drain TM/TMR/TMW 32'],
  'Unilift AP12': ['Drain TM/TMR/TMW 32', 'Drain VC', 'Padus UNI'],
  'Unilift AP35': ['Rexa MINI3', 'Rexa UNI'],
  'Unilift AP35B': ['Rexa MINI3', 'Rexa UNI'],
  'Unilift AP50': ['Rexa UNI', 'Rexa MINI3'],
  'Unilift AP50B': ['Rexa UNI', 'Rexa MINI3'],
  'NB / NBG': ['Atmos GIGA-B'],
  'NBE / NBGE': ['Atmos GIGA-B'],
  'NK / NKG': ['Atmos GIGA-N'],
};

/** Gammes du catalogue sans équivalent imprimé chez l'autre fabricant. */
const SANS_EQUIVALENT: Record<string, string> = {
  'Drain VC': 'Le catalogue ne comporte pas de pompe de cave verticale à colonne chez Grundfos.',
  'Star-ZD': 'Le catalogue ne comporte pas de circulateur sanitaire double chez Grundfos : deux pompes simples en parallèle sont à étudier.',
  'Isar MODH1-E': 'Aucun surpresseur Grundfos ne figure dans le catalogue : demander à Grundfos un chiffrage au point de fonctionnement ci-dessus.',
  'WEH 2.0': 'Côté Grundfos, le maintien de pression et les bâches (p. 181) sont vendus sur consultation uniquement.',
  'WEV 2.0': 'Côté Grundfos, le maintien de pression et les bâches (p. 181) sont vendus sur consultation uniquement.',
  'Rexa PRO': 'Côté Grundfos, les pompes de relevage de cette taille sont vendues sur consultation uniquement.',
};

export type Ecart = { critere: string; a: string; b: string; ok: boolean; note?: string };

export type Equivalence = {
  pompe: Pompe;
  /** Hauteur disponible au débit demandé, 0 si hors courbe. */
  dispo: number;
  /** dispo / demandé. */
  couverture: number;
  verdict: 'direct' | 'adaptation' | 'insuffisant' | 'consultation';
  ecarts: Ecart[];
  score: number;
};

const pnMax = (p: Pompe): number => Number(p.pn.split('/').pop()) || 0;
/** Diamètre d'usage : G 2 = 30 chez Wilo, 32 chez Grundfos. */
const dnUsage = (p: Pompe): number => (p.dn === 30 ? 32 : p.dn === 26 ? 25 : p.dn);
const fr = (n: number, d = 1): string => n.toLocaleString('fr-FR', { maximumFractionDigits: d });
export const libelleTension = (p: Pompe): string => (p.tension === 'mono' ? '1~230 V' : '3~400 V');

function comparer(a: Pompe, b: Pompe): Ecart[] {
  const out: Ecart[] = [];
  const relevage = a.usage === 'relevage';
  if (a.racc || b.racc) {
    const ok = a.bride === b.bride && dnUsage(a) === dnUsage(b);
    out.push({ critere: 'Raccordement', a: a.racc || '-', b: b.racc || '-', ok, note: ok ? undefined : 'Raccord ou réduction à prévoir' });
  }
  if (a.entraxe && b.entraxe) {
    const d = a.entraxe - b.entraxe;
    const kit = b.marque === 'Grundfos' && b.dn === 40 && b.bride && a.dn === 40;
    out.push({
      critere: 'Entraxe', a: `${a.entraxe} mm`, b: `${b.entraxe} mm`, ok: d === 0,
      note: d === 0 ? undefined : Math.abs(d) < 15 ? `Écart de ${Math.abs(d)} mm à reprendre` : d > 0 ? (kit && (d === 30 || d === 70) ? `Adaptateur KIT A + ${d} mm` : `Manchette de ${d} mm à prévoir`) : `${-d} mm de tuyauterie à reprendre`,
    });
  }
  if (a.pn && b.pn) out.push({ critere: 'Pression', a: `PN ${a.pn}`, b: `PN ${b.pn}`, ok: pnMax(b) >= pnMax(a), note: pnMax(b) >= pnMax(a) ? undefined : 'Pression de service à vérifier' });
  out.push({ critere: 'Alimentation', a: libelleTension(a), b: libelleTension(b), ok: a.tension === b.tension, note: a.tension === b.tension ? undefined : 'Protection électrique à adapter' });
  if (relevage) {
    out.push({ critere: 'Passage libre', a: `${a.passage ?? '?'} mm`, b: `${b.passage ?? '?'} mm`, ok: (b.passage ?? 0) >= (a.passage ?? 0) * 0.85, note: (b.passage ?? 0) >= (a.passage ?? 0) * 0.85 ? undefined : 'Taille des matières à vérifier' });
    out.push({ critere: 'Flotteur', a: a.flotteur ? 'Oui' : 'Non', b: b.flotteur ? 'Oui' : 'Non', ok: !a.flotteur || !!b.flotteur });
  }
  return out;
}

/** Classe les modèles de l'autre marque au point demandé (débit q, hauteur h). */
export function equivalences(p: Pompe, q: number, h: number, max = 4): { liste: Equivalence[]; message?: string } {
  const gammes = (p.marque === 'Wilo' ? WILO_VERS_GRUNDFOS : GRUNDFOS_VERS_WILO)[p.gamme] ?? [];
  if (gammes.length === 0) return { liste: [], message: SANS_EQUIVALENT[p.gamme] ?? 'Aucun équivalent dans le catalogue pour cette gamme.' };
  const liste: Equivalence[] = [];
  for (const c of POMPES) {
    const rang = gammes.indexOf(c.gamme);
    if (rang < 0 || c.marque === p.marque) continue;
    const dispo = Math.max(0, hauteur(c, q) ?? 0);
    const couverture = h > 0 ? dispo / h : 1;
    const ecarts = comparer(p, c);
    const ecart = (critere: string): boolean => ecarts.some((e) => e.critere === critere && !e.ok);
    let score = rang * 0.3;
    score += couverture < 1 ? (1 - couverture) * 4 : (couverture - 1) * 0.9;
    score += Math.abs(Math.log(debitMax(c) / debitMax(p))) * 0.35;
    if (p.bride !== c.bride) score += 0.5;
    score += Math.abs(Math.log2(dnUsage(c) / dnUsage(p))) * 1.5;
    if (ecart('Entraxe')) score += 0.1 + Math.abs(p.entraxe - c.entraxe) / 1000;
    if (ecart('Pression')) score += 0.15;
    if (ecart('Alimentation')) score += 0.35;
    if (ecart('Passage libre')) score += 0.3;
    if (p.flotteur !== undefined && p.flotteur !== c.flotteur) score += 0.2;
    if (c.consult) score += p.consult ? 0 : 1.5;
    if (!c.code) score += 0.05;
    const verdict = c.consult ? 'consultation' : couverture < 0.97 ? 'insuffisant' : ecarts.every((e) => e.ok) ? 'direct' : 'adaptation';
    liste.push({ pompe: c, dispo, couverture, verdict, ecarts, score });
  }
  liste.sort((a, b) => a.score - b.score);
  // Un modèle qui couvre le point passe toujours devant un modèle insuffisant.
  const couvre = liste.filter((e) => e.couverture >= 0.97);
  const retenus = [...couvre, ...liste.filter((e) => e.couverture < 0.97 && e.couverture > 0.5)].slice(0, max);
  return {
    liste: retenus,
    message: couvre.length === 0
      ? `Aucun modèle ${p.marque === 'Wilo' ? 'Grundfos' : 'Wilo'} du catalogue ne couvre ${fr(q)} m³/h à ${fr(h)} m dans cette famille : consulter le fabricant.`
      : undefined,
  };
}

// ---------- Produits ----------

const A_COMPLETER = 'À compléter';
const DOC = 'Catalogue Chauffage Collectif 2026-2027';
const CATALOGUE = new Map<string, Product>();

function memo(id: string, creer: () => Product): Product {
  let p = CATALOGUE.get(id);
  if (!p) {
    p = creer();
    CATALOGUE.set(id, p);
  }
  return p;
}

export function caracteristiques(p: Pompe): string {
  return [
    p.ref && `Réf. fournisseur ${p.ref}`, p.racc, p.entraxe ? `entraxe ${p.entraxe} mm` : '', p.pn && `PN ${p.pn}`, libelleTension(p),
    p.double ? 'pompe double' : '', p.acs ? 'eau chaude sanitaire' : '', p.passage ? `passage ${p.passage} mm` : '', p.flotteur ? 'avec flotteur' : '',
  ].filter(Boolean).join(' • ');
}

function produitDePompe(p: Pompe): Product {
  return memo(`pompe:${p.id}`, () => ({
    id: `pompe:${p.id}`, manufacturer: p.marque, designation: p.nom, reference: p.code || (p.consult ? 'Sur consultation' : A_COMPLETER), kind: 'equipement', category: 'pompe', unit: 'U',
    characteristics: caracteristiques(p), status: p.code && !p.alerte ? 'confirmed' : 'to_confirm',
    source: { doc: DOC, ref: `p. ${p.page}`, note: p.alerte ?? (p.code ? undefined : 'Aucun code article imprimé au catalogue pour cette référence.') },
  }));
}

function produitAccessoire(a: Accessoire): Product {
  return memo(`pompe-acc:${a.id}`, () => ({
    id: `pompe-acc:${a.id}`, manufacturer: a.marque, designation: a.nom, reference: a.code || A_COMPLETER, kind: 'equipement', category: 'pompe', unit: 'U',
    characteristics: `Réf. fournisseur ${a.ref}`, status: a.code ? 'confirmed' : 'to_confirm',
    source: { doc: DOC, ref: `p. ${a.page}`, note: a.code ? undefined : 'Aucun code article imprimé au catalogue pour cette référence.' },
  }));
}

export function produitPompe(id: string): Product | undefined {
  const connu = CATALOGUE.get(id);
  if (connu) return connu;
  if (id.startsWith('pompe:')) {
    const p = pompeDe(id.slice(6));
    return p && produitDePompe(p);
  }
  if (id.startsWith('pompe-acc:')) {
    const a = ACCESSOIRES[id.slice(10)];
    return a && produitAccessoire(a);
  }
  return produitVanne(id);
}

// ---------- Accessoires et kit ----------

export type OptionPompe = { acc: Accessoire; qte: number; defaut: boolean; note: string; groupe?: string };

/** Accessoires du catalogue proposés avec ce modèle. */
export function optionsDe(p: Pompe, duo: boolean): OptionPompe[] {
  const out: OptionPompe[] = [];
  const n = duo ? 2 : 1;
  const ajouter = (id: string, qte: number, defaut: boolean, note: string, groupe?: string): void => {
    out.push({ acc: ACCESSOIRES[id], qte, defaut, note, groupe });
  };
  if (p.consult) return out;
  if (p.usage === 'relevage' && p.marque === 'Grundfos') {
    const b = p.gamme === 'Unilift AP35B' || p.gamme === 'Unilift AP50B';
    const gros = b || p.racc === 'G 2';
    if (b) ajouter('pied', n, false, 'Montage sur pied dans une fosse');
    if (p.gamme !== 'Unilift KP' && p.gamme !== 'Unilift CC') ajouter(gros ? 'clapet50' : 'clapet40', n, false, 'Évite le retour d’eau dans la fosse');
    ajouter(gros ? 'vanne50' : 'vanne40', n, false, 'Isole la pompe du refoulement');
    ajouter(duo ? 'lc2' : 'lc1', 1, false, `Commande de ${n} pompe${duo ? 's' : ''}`);
    ajouter('flott', duo ? 3 : 2, false, 'À prévoir avec le coffret, un de plus pour une alarme');
  }
  if (p.usage === 'maintien') {
    Object.values(ACCESSOIRES).filter((a) => a.id.startsWith('bache')).forEach((a) => ajouter(a.id, 1, a.id === 'bache200', 'Volume à choisir selon l’installation', 'Bâche'));
  }
  if (p.gamme.startsWith('Yonos MAXO')) ajouter('connect', 1, false, 'Report d’état et pilotage');
  if (p.gamme === 'Poly Yonos PICO') {
    ajouter('m76', 1, true, 'Adaptation sur corps existant', 'Bride d’adaptation');
    ajouter('m126', 1, false, 'Adaptation sur corps existant', 'Bride d’adaptation');
  }
  if (p.gamme === 'VeroLine-IP-Z') ajouter('nec33', 1, false, 'Kit Wilo pour IP-Z');
  if (p.gamme === 'UP-N') {
    ajouter('ts3t', 1, false, 'Programmation journalière');
    ajouter('ts3w', 1, false, 'Programmation hebdomadaire');
  }
  if (p.gamme.endsWith('GO')) ajouter('mini', 1, false, 'Pour l’afficheur des défauts');
  return out;
}

/** Jeu de raccords union adapté au filetage. */
function raccordUnion(p: Pompe): string | undefined {
  if (p.bride || p.usage === 'relevage' || p.usage === 'surpression' || p.usage === 'maintien' || p.racc.startsWith('Rp') || p.dn === 26) return undefined;
  if (p.marque === 'Wilo') return ({ 15: 'wu15', 20: 'wu20', 25: p.acs ? 'wuz25' : 'wu25', 30: 'wu30' } as Record<number, string>)[p.dn];
  return ({ 15: 'gu15', 20: 'gu20', 25: 'gu25', 32: 'gu32' } as Record<number, string>)[p.dn];
}

/** Les circulateurs DN 65 sont percés à 4 trous, la plupart des contre-brides DN 65 PN 16 à 8 trous. */
export const NOTE_DN65 = 'DN 65 : les circulateurs sont en général percés à 4 trous. Vérifiez que la contre-bride l’est aussi (la taraudée BSP F31437 du catalogue a 4 trous).';

export type BesoinPompe = { produit: Product; qte: number; note?: string };

/** Matériel d'un poste (1 pompe, ou 2 pour un relevage double). */
export function besoinsPompe(x: ChoixPompe): BesoinPompe[] {
  const p = pompeDe(x.pompeId);
  if (!p) return [];
  const n = x.duo && p.usage === 'relevage' ? 2 : 1;
  const out: BesoinPompe[] = [{ produit: produitDePompe(p), qte: n, note: n === 2 ? 'Poste à 2 pompes' : undefined }];
  if (x.avecKit && !p.consult) {
    if (p.bride) {
      // Pompe à brides : contre-brides, joints fibre ACS rose et boulons. Relevage : refoulement seul.
      const cotes = (p.usage === 'relevage' ? 1 : 2) * n;
      const pn: Pn = pnEffectif(p.dn, pnMax(p) >= 16 ? 'PN16' : 'PN10');
      const { type, substitut } = brideRetenue(x.bride, p.dn, pn);
      const bride = pBride(type, p.dn, pn);
      const boulon = pBoulon(p.dn, pn);
      if (bride) out.push({ produit: bride, qte: cotes, note: substitut ? 'Modèle demandé indisponible dans ce diamètre : collerette 11/B1 retenue' : 'Contre-bride, une par raccordement' });
      out.push({ produit: pJoint(p.dn), qte: cotes, note: 'Joint fibre ACS rose, un par bride' });
      if (boulon) out.push({ produit: boulon.produit, qte: boulon.trous * cotes, note: `${boulon.trous} boulons par bride` });
    } else {
      const union = raccordUnion(p);
      if (union) out.push({ produit: produitAccessoire(ACCESSOIRES[union]), qte: 1, note: 'Raccords union des deux côtés' });
    }
    const origine = x.equivalentDe ? pompeDe(x.equivalentDe) : undefined;
    if (origine && p.marque === 'Grundfos' && p.dn === 40 && p.bride && origine.dn === 40) {
      const d = origine.entraxe - p.entraxe;
      if (d === 30 || d === 70) out.push({ produit: produitAccessoire(ACCESSOIRES[`kita${d}`]), qte: 1, note: `Rattrape l’entraxe de ${origine.entraxe} mm` });
    }
  }
  for (const o of optionsDe(p, x.duo)) if (x.options.includes(o.acc.id)) out.push({ produit: produitAccessoire(o.acc), qte: o.qte, note: o.note });
  return out;
}

export function genererPompes(liste: ChoixPompe[]): GeneratedLine[] {
  const agg = new Map<string, GeneratedLine>();
  for (const x of liste) {
    const q = Math.max(1, Math.floor(x.qty) || 1);
    for (const b of besoinsPompe(x)) {
      const l = agg.get(b.produit.id);
      if (l) l.qty += b.qte * q;
      else agg.set(b.produit.id, { productId: b.produit.id, qty: b.qte * q, note: b.note });
    }
  }
  return [...agg.values()];
}

export const configLabelPompes = (liste: ChoixPompe[]): string => `${liste.length} poste${liste.length > 1 ? 's' : ''} de pompage`;

/** Sélection enregistrée : retire les pompes disparues du catalogue, complète les champs manquants. */
export function lirePompes(x: unknown): ChoixPompe[] {
  if (!Array.isArray(x)) return [];
  return (x as Partial<ChoixPompe>[]).flatMap((c) => {
    const p = c && typeof c.pompeId === 'string' ? pompeDe(c.pompeId) : undefined;
    return p ? [{ ...choixPour(p), ...c, options: Array.isArray(c.options) ? c.options : [] } as ChoixPompe] : [];
  });
}

export function alertesPompes(liste: ChoixPompe[]): string[] {
  const out = new Set<string>();
  let sansCode = 0;
  for (const x of liste) {
    const p = pompeDe(x.pompeId);
    if (!p) continue;
    const nom = `${x.repere ? `${x.repere}, ` : ''}${p.nom}`;
    sansCode += besoinsPompe(x).filter((b) => b.produit.reference === A_COMPLETER).length;
    const dispo = hauteur(p, x.q) ?? 0;
    if (dispo < x.h * 0.97) out.add(`${nom} : ${fr(dispo)} m disponibles à ${fr(x.q)} m³/h pour ${fr(x.h)} m demandés.`);
    if (p.dn === 65 && p.bride && x.avecKit && x.bride !== 'taraudee_bsp') out.add(NOTE_DN65);
    if (p.alerte) out.add(`${nom} : ${p.alerte}`);
    if (p.fiab === 'estimee') out.add(`${nom} : courbe estimée, point de fonctionnement à confirmer sur la fiche ${p.marque}.`);
  }
  if (sansCode) out.add(`${sansCode} ligne(s) « Circulateurs, relevage, surpression » sans code Cosmac : à compléter avant chiffrage.`);
  return [...out];
}
