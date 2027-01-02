import type { Catalog } from '../chaudieres-atlantic/catalogDb';
import type { RubisAnswers, RubisTemperature, RubisType } from './rules';
import type { BallonVariant, RubisAttributes, RubisVariant } from './types';

/*
 * Sources :
 * - [ATL] Catalogue Atlantic Systèmes 2026/2027 : étapes p. 215, tableaux « Sélection de
 *   l'échangeur » p. 229 et 231, débit de bouclage p. 234, kit économies et performances p. 237.
 *   Le catalogue renvoie à l'outil Aquatic pour le besoin du bâtiment : il n'imprime pas la formule.
 * - [COSTIC] Guide ADEME / COSTIC « Dimensionnement des systèmes de production d'ECS en habitat »,
 *   juin 2019 ; volume minimal et plage 300 à 4 000 L repris par Cegibat (GRDF).
 */

export const TYPOLOGIES = ['T1', 'T2', 'T3', 'T4', 'T5', 'T6'] as const;
export type Typologie = (typeof TYPOLOGIES)[number];
export type Parc = 'social' | 'prive';

/** [COSTIC] Équivalence en logements standards (T3 du parc social = 1). */
export const COEF_STANDARD: Record<Parc, Record<Typologie, number>> = {
  social: { T1: 0.6, T2: 0.7, T3: 1, T4: 1.4, T5: 1.8, T6: 1.9 },
  prive: { T1: 0.6, T2: 0.7, T3: 0.9, T4: 1.1, T5: 1.3, T6: 1.4 },
};

export type Besoin = {
  mode: 'logements' | 'connu';
  parc: Parc;
  logements: Record<Typologie, number>;
  bouclage: 'estime' | 'connu' | 'sans';
  /** Pertes de bouclage en kW (bouclage « connu »). */
  pertesKw: number | null;
  /** Débit de bouclage en L/h ; vide : calculé pour 5 K de chute. */
  debitBoucle: number | null;
  /** Arrivée du retour de boucle dans le ballon. */
  retour: 'haut' | 'bas';
};

export const BESOIN_VIDE: Besoin = {
  mode: 'logements',
  parc: 'social',
  logements: { T1: 0, T2: 0, T3: 0, T4: 0, T5: 0, T6: 0 },
  bouclage: 'estime',
  pertesKw: null,
  debitBoucle: null,
  retour: 'haut',
};

const positif = (v: unknown): number | null => {
  const n = Number(v);
  return v != null && v !== '' && Number.isFinite(n) && n > 0 ? n : null;
};

export function normalizeBesoin(raw: Partial<Besoin> | null | undefined): Besoin {
  const b = { ...BESOIN_VIDE, ...(raw ?? {}) };
  const logements = { ...BESOIN_VIDE.logements };
  for (const t of TYPOLOGIES) {
    logements[t] = Math.min(999, Math.max(0, Math.round(Number(b.logements?.[t]) || 0)));
  }
  return {
    mode: b.mode === 'connu' ? 'connu' : 'logements',
    parc: b.parc === 'prive' ? 'prive' : 'social',
    logements,
    bouclage: b.bouclage === 'connu' || b.bouclage === 'sans' ? b.bouclage : 'estime',
    pertesKw: positif(b.pertesKw),
    debitBoucle: positif(b.debitBoucle),
    retour: b.retour === 'bas' ? 'bas' : 'haut',
  };
}

export const nbLogements = (b: Besoin): number => TYPOLOGIES.reduce((s, t) => s + b.logements[t], 0);

export const nbStandards = (b: Besoin): number =>
  TYPOLOGIES.reduce((s, t) => s + b.logements[t] * COEF_STANDARD[b.parc][t], 0);

/** kW pour chauffer 1 L/h de 10 à 60 °C. */
const KW_PAR_LH = 50 / 860;

/** [COSTIC] Pointe sur 10 minutes, en litres à 60 °C, pour n logements réels. */
export const pointe10min = (n: number): number => 60 * n ** 0.503;

/** [COSTIC] Débit de pointe instantané, en L/h à 60 °C. */
export const debitInstantane = (n: number): number => 468 * n ** 0.503;

/** [COSTIC] Puissance du couple échangeur + ballon, hors bouclage, en kW. */
export const puissanceStockage = (ns: number, litres: number, arrets: boolean): number =>
  ns * (arrets ? 17 * litres ** -0.385 : 14 * litres ** -0.365);

/**
 * [COSTIC] Volume minimal. Avec arrêts de circulation : V10min x (2,4 + 0,18 x pertes).
 * En circulation permanente : limite basse de la méthode, 300 L.
 */
export const volumeMini = (n: number, pertes: number, arrets: boolean): number =>
  arrets ? Math.max(300, pointe10min(n) * (2.4 + 0.18 * pertes)) : 300;

/**
 * Volume maximal de validité : 4 000 L ; pour 10 logements le guide donne 750 L (permanent) ou
 * 1 000 L (arrêts). Entre les deux, on garde la même proportion par logement standard (hypothèse).
 */
export const volumeMaxi = (ns: number, arrets: boolean): number =>
  Math.min(4000, Math.max(10, ns) * (arrets ? 100 : 75));

/** Les ballons du catalogue sont à quelques litres de leur taille nominale (291 L pour 300). */
const TOLERANCE = 0.97;

/** Estimation calée sur les 3 bâtiments types de Cegibat (27, 41 et 81 logements). */
export const pertesEstimees = (n: number): number => (n > 0 ? 1.45 + 0.072 * n : 0);

export type Bouclage = { pertes: number; debit: number };

export function bouclageDe(b: Besoin): Bouclage {
  const pertes =
    b.bouclage === 'sans' ? 0 : b.bouclage === 'connu' ? b.pertesKw ?? 0 : pertesEstimees(nbLogements(b));
  const debit = b.bouclage === 'sans' ? 0 : (b.bouclage === 'connu' ? b.debitBoucle : null) ?? (pertes * 860) / 5;
  return { pertes, debit };
}

/** [COSTIC] Puissance ajoutée par le bouclage sur un échangeur avec ballon, en kW. */
export function supplementBouclage(pSans: number, bo: Bouclage, retour: Besoin['retour']): number {
  if (retour === 'bas') return bo.debit > 0 ? 0.7 * bo.debit ** 0.5 : 0;
  return bo.pertes > 0 && pSans > 0 ? (27.3 * bo.pertes ** 2) / pSans : 0;
}

/** Ce que le Rubis Evo doit fournir. */
export type Exigence = {
  kW: number;
  /** Débit au secondaire, en L/h. */
  debit: number;
  /** Débit de bouclage à dépasser au secondaire (semi-instantané), en L/h. */
  boucle: number;
};

export type Proposition = { modele: string; qty: number; kW: number };

export type Couple = {
  ballon: BallonVariant | null;
  ballonQty: number;
  litres: number;
  exigence: Exigence;
  rubis: Proposition | null;
};

const kwDe = (a: RubisAttributes, t: RubisTemperature): number => (t === 80 ? a.kw_80 : t === 70 ? a.kw_70 : a.kw_65);

/** Un modèle par puissance, du plus petit au plus gros (c'est aussi l'ordre des prix). */
export function modelesDe(catalog: Catalog, type: RubisType): RubisVariant[] {
  const vus = new Map<string, RubisVariant>();
  for (const r of catalog.rubis) if (r.attributes.type === type && !vus.has(r.attributes.modele)) vus.set(r.attributes.modele, r);
  return [...vus.values()].sort((x, y) => Number(x.attributes.modele) - Number(y.attributes.modele));
}

export function convient(a: RubisAttributes, qty: number, t: RubisTemperature, e: Exigence): boolean {
  if (kwDe(a, t) * qty < e.kW) return false;
  if (a.type !== 'si') return true;
  // [ATL p. 234] Débit de bouclage impérativement inférieur au débit secondaire.
  // Le débit de charge doit aussi passer dans le circulateur secondaire (débit du tableau à 80 °C).
  // Hors retour en bas, il découle de la puissance : pas de second contrôle sur une valeur arrondie.
  const debitMax = a.m3h_80 * 1000 * qty;
  return e.boucle < debitMax && (e.debit <= e.kW / KW_PAR_LH + 1 || e.debit <= debitMax);
}

/** Premier modèle du catalogue qui couvre le besoin ; plusieurs appareils si un seul ne suffit pas. */
export function choisirRubis(catalog: Catalog, type: RubisType, t: RubisTemperature, e: Exigence): Proposition | null {
  const modeles = modelesDe(catalog, type);
  for (let qty = 1; qty <= 4; qty++) {
    const m = modeles.find((r) => convient(r.attributes, qty, t, e));
    if (m) return { modele: m.attributes.modele, qty, kW: kwDe(m.attributes, t) };
  }
  return null;
}

/** L'ordre des ballons n'est pas garanti par la base : Corhydro à bride, jaquette souple, par défaut. */
export const ballonParDefaut = (catalog: Catalog): BallonVariant | undefined =>
  catalog.ballons.find((b) => b.code === 'ballon-corhydro-500-bride-souple') ?? catalog.ballons[0];

export type Dimensionnement = {
  /** Ce qu'il manque pour calculer, ou null. */
  manque: string | null;
  n: number;
  ns: number;
  bouclage: Bouclage;
  arrets: boolean;
  /** Pointe 10 minutes (L à 60 °C), pour des logements. */
  v10: number | null;
  vMin: number | null;
  vMax: number | null;
  couples: Couple[];
  /** Solution retenue automatiquement. */
  retenu: Couple | null;
  notes: string[];
};

type Entree = Pick<
  RubisAnswers,
  'type' | 'temperature' | 'puissanceEcs' | 'kitEco' | 'ballonFourni' | 'ballonCode' | 'ballonQty' | 'ballonFixe' | 'volumeExistant' | 'besoin' | 'auto'
>;

/** Exigence pour un volume donné (semi-instantané) ou sans ballon (instantané). */
function exigenceLogements(a: Entree, litres: number | null): Exigence {
  const b = a.besoin;
  const bo = bouclageDe(b);
  const n = nbLogements(b);
  if (a.type === 'i' || litres == null) {
    const debit = debitInstantane(n);
    return { kW: debit * KW_PAR_LH + bo.pertes, debit, boucle: 0 };
  }
  // Méthode valable à partir de 10 logements standards : en dessous, on calcule pour 10.
  const pSans = puissanceStockage(Math.max(10, nbStandards(b)), litres, a.kitEco);
  const kW = pSans + supplementBouclage(pSans, bo, b.retour);
  const debit = b.retour === 'bas' ? pSans / KW_PAR_LH + bo.debit : kW / KW_PAR_LH;
  return { kW, debit, boucle: bo.debit };
}

export function dimensionner(a: Entree, catalog: Catalog, boilerKw: number | null): Dimensionnement {
  const b = a.besoin;
  const n = nbLogements(b);
  const ns = nbStandards(b);
  const logements = b.mode === 'logements';
  const bo = logements ? bouclageDe(b) : { pertes: 0, debit: 0 };
  const arrets = a.type === 'si' && a.kitEco;
  const avecVolume = logements && a.type === 'si' && n > 0;
  const out: Dimensionnement = {
    manque: null,
    n,
    ns,
    bouclage: bo,
    arrets,
    v10: logements && n > 0 ? pointe10min(n) : null,
    vMin: avecVolume ? volumeMini(n, bo.pertes, arrets) : null,
    vMax: avecVolume ? volumeMaxi(ns, arrets) : null,
    couples: [],
    retenu: null,
    notes: [],
  };
  const couple = (ballon: BallonVariant | null, ballonQty: number, litres: number, exigence: Exigence): Couple => ({
    ballon,
    ballonQty,
    litres,
    exigence,
    rubis: choisirRubis(catalog, a.type, a.temperature, exigence),
  });
  const actuel = catalog.ballons.find((x) => x.code === a.ballonCode);

  if (!logements) {
    if (!a.puissanceEcs) return { ...out, manque: 'Indique la puissance ECS nécessaire.' };
    const e: Exigence = { kW: a.puissanceEcs, debit: a.puissanceEcs / KW_PAR_LH, boucle: 0 };
    const litres = a.type === 'si' && a.ballonFourni && actuel ? actuel.attributes.litres * a.ballonQty : 0;
    out.retenu = couple(a.type === 'si' && a.ballonFourni ? actuel ?? null : null, a.ballonQty, litres, e);
    out.couples = [out.retenu];
    if (a.type === 'si') out.notes.push('Puissance saisie : le volume du ballon reste à ton choix, il n’est pas calculé.');
    return out;
  }

  if (n === 0) return { ...out, manque: 'Indique le nombre de logements.' };
  if (b.bouclage === 'connu' && b.pertesKw == null) return { ...out, manque: 'Indique les pertes du bouclage en kW.' };
  if (b.bouclage === 'estime') out.notes.push('Pertes de bouclage estimées : à remplacer par la valeur de l’étude.');

  if (a.type === 'i') {
    out.retenu = couple(null, 0, 0, exigenceLogements(a, null));
    out.couples = [out.retenu];
    return out;
  }

  if (ns < 10) out.notes.push('Moins de 10 logements standards : hors méthode, calcul fait pour 10. À faire confirmer par Atlantic.');
  const vMin = out.vMin as number;
  const vMax = out.vMax as number;

  if (!a.ballonFourni) {
    if (!a.volumeExistant) return { ...out, manque: 'Indique le volume du ballon prévu (étape Ballon).' };
    out.retenu = couple(null, 0, a.volumeExistant, exigenceLogements(a, a.volumeExistant));
    out.couples = [out.retenu];
  } else {
    const pref = (actuel ?? ballonParDefaut(catalog))?.attributes;
    const taille = catalog.ballons
      .filter(
        (x) =>
          x.attributes.gamme === pref?.gamme &&
          x.attributes.ouverture === pref.ouverture &&
          x.attributes.jaquette === pref.jaquette &&
          !x.code.includes('-tb-'), // taille basse : seulement si on la choisit
      )
      .sort((x, y) => x.attributes.litres - y.attributes.litres);
    for (let q = 1; q <= 4 && out.couples.length === 0; q++) {
      out.couples = taille
        .map((x) => ({ x, v: x.attributes.litres * q }))
        .filter(({ v }) => v >= vMin * TOLERANCE && v <= vMax / TOLERANCE)
        .map(({ x, v }) => couple(x, q, v, exigenceLogements(a, v)));
    }
    if ((a.ballonFixe || !a.auto) && actuel) {
      const v = actuel.attributes.litres * a.ballonQty;
      out.retenu =
        out.couples.find((c) => c.ballon?.code === actuel.code && c.ballonQty === a.ballonQty) ??
        couple(actuel, a.ballonQty, v, exigenceLogements(a, v));
    } else {
      // Le plus petit ballon valable, sauf si les chaudières du projet demandent plus de stockage.
      const possibles = out.couples.filter((c) => c.rubis);
      out.retenu =
        (boilerKw != null ? possibles.find((c) => c.exigence.kW <= boilerKw) ?? possibles[possibles.length - 1] : possibles[0]) ?? null;
    }
    if (!out.retenu) {
      if (vMin > vMax) {
        return { ...out, manque: `Ce bâtiment demande au moins ${Math.round(vMin)} L de stockage, au-delà de la méthode (${Math.round(vMax)} L) : choisis les circulateurs toujours en marche, ou consulte Atlantic.` };
      }
      return { ...out, manque: `Aucun ballon ${pref?.gamme ?? ''} de ce type ne convient (${Math.round(vMin)} à ${Math.round(vMax)} L) : change de gamme, ou consulte Atlantic.` };
    }
  }

  const v = out.retenu.litres;
  if (v < vMin * TOLERANCE) out.notes.push(`Ballon trop petit : ${Math.round(v)} L pour un minimum de ${Math.round(vMin)} L.`);
  if (v > vMax / TOLERANCE) out.notes.push(`Ballon au-dessus de la plage de la méthode (${Math.round(vMax)} L) : à faire confirmer par Atlantic.`);
  return out;
}

/** Le Rubis Evo choisi couvre-t-il le besoin ? null si rien à comparer. */
export function rubisSuffisant(a: RubisAnswers, d: Dimensionnement, catalog: Catalog): boolean | null {
  const v = modelesDe(catalog, a.type).find((r) => r.attributes.modele === a.modele);
  return d.retenu && v ? convient(v.attributes, a.qty, a.temperature, d.retenu.exigence) : null;
}
