import { debitMax, hauteur, pointReel } from '../pompes/courbes';
import { POMPES, type Marque } from '../pompes/donnees';
import type { PropositionPompe } from '../regulation/reseaux';
import { DIAMETRES_TUBE, perteLineaire, vitesseTube } from './calcul';

/** Dimensionnement d'un poste de relevage : débit, tube de refoulement, HMT, puis pompes adaptées. */

export type Effluent = 'claires' | 'grises' | 'vannes';
export type Appareil = 'wc' | 'urinoir' | 'lavabo' | 'douche' | 'baignoire' | 'evier' | 'linge' | 'vaisselle' | 'siphon';
export type UsageBatiment = 'logement' | 'frequent' | 'public';

export type SaisieRelevage = {
  type: Effluent;
  /** Départ : surface de pluie ou appareils raccordés selon l'effluent, sinon débit connu. */
  connu: 'calcul' | 'debit';
  /** m³/h. */
  q: number;
  /** m² en projection horizontale, et l/min par m². */
  surface: number; pluie: number;
  appareils: Partial<Record<Appareil, number>>;
  usage: UsageBatiment;
  hmtConnue: boolean; h: number;
  /** Du niveau bas de la fosse au point haut du refoulement (m). */
  denivele: number;
  longueur: number;
  coudes: number;
  dn: number;
  marge: number;
  duo: boolean;
  tension: 'toutes' | 'mono' | 'tri';
};

/** `passage` et `dnMini` en mm : DN 80 au moins avec WC, DN 32 sinon (NF EN 12056-4). */
export const EFFLUENTS: Record<Effluent, { label: string; detail: string; passage: number; dnMini: number }> = {
  claires: { label: 'Eaux claires', detail: 'Pluie, drainage, infiltration', passage: 5, dnMini: 32 },
  grises: { label: 'Eaux usées sans WC', detail: 'Lavabos, douches, buanderie', passage: 35, dnMini: 32 },
  vannes: { label: 'Eaux usées avec WC', detail: 'Passage libre de 44 mm au moins', passage: 44, dnMini: 80 },
};

/** Unités de raccordement en l/s, NF EN 12056-2. */
export const APPAREILS: Record<Appareil, { label: string; du: number }> = {
  wc: { label: 'WC', du: 2 }, urinoir: { label: 'Urinoirs', du: 0.5 }, lavabo: { label: 'Lavabos', du: 0.5 }, douche: { label: 'Douches', du: 0.8 }, baignoire: { label: 'Baignoires', du: 0.8 },
  evier: { label: 'Éviers', du: 0.8 }, linge: { label: 'Lave-linge', du: 0.8 }, vaisselle: { label: 'Lave-vaisselle', du: 0.8 }, siphon: { label: 'Siphons de sol', du: 0.8 },
};
export const USAGES: Record<UsageBatiment, { label: string; k: number }> = {
  logement: { label: 'Logements, bureaux', k: 0.5 }, frequent: { label: 'Hôtel, école, restaurant, santé', k: 0.7 }, public: { label: 'Sanitaires publics, sport', k: 1 },
};
export const appareilsDe = (t: Effluent): Appareil[] => (Object.keys(APPAREILS) as Appareil[]).filter((a) => t === 'vannes' || (a !== 'wc' && a !== 'urinoir'));

export const V_MINI = 0.7;
export const V_MAXI = 2.3;

export function relevageInitial(): SaisieRelevage {
  return { type: 'grises', connu: 'calcul', q: 0, surface: 0, pluie: 3, appareils: {}, usage: 'logement', hmtConnue: false, h: 0, denivele: 0, longueur: 0, coudes: 4, dn: 0, marge: 10, duo: false, tension: 'toutes' };
}

export type ResultatRelevage = {
  /** Débit qui arrive à la fosse, et débit demandé à la pompe (m³/h). */
  arrivee: number; q: number; releve: boolean;
  dn: number; dnConseil: number; v: number;
  geo: number; tubes: number; singularites: number; marge: number; hmt: number;
  paM: number; manque?: string;
};

const r2 = (n: number): number => Math.round(n * 100) / 100;
/** Débit (m³/h) qui donne 0,7 m/s dans le tube. */
const debitAuto = (dn: number): number => V_MINI / vitesseTube(1, dn);
/** Tube en service : plus rugueux qu'un tube neuf. */
const RUGOSITE_REFOULEMENT = 0.25;

export function calculerRelevage(s: SaisieRelevage): ResultatRelevage {
  const e = EFFLUENTS[s.type];
  const vide: ResultatRelevage = { arrivee: 0, q: 0, releve: false, dn: 0, dnConseil: 0, v: 0, geo: 0, tubes: 0, singularites: 0, marge: 0, hmt: 0, paM: 0 };
  let arrivee = s.q;
  if (s.connu === 'calcul') {
    if (s.type === 'claires') arrivee = (s.surface * s.pluie * 60) / 1000;
    else {
      const liste = appareilsDe(s.type).filter((a) => (s.appareils[a] ?? 0) > 0);
      const somme = liste.reduce((n, a) => n + (s.appareils[a] ?? 0) * APPAREILS[a].du, 0);
      // Jamais moins que le plus gros appareil seul.
      arrivee = Math.max(USAGES[s.usage].k * Math.sqrt(somme), ...liste.map((a) => APPAREILS[a].du), 0) * 3.6;
    }
  }
  arrivee = r2(arrivee);
  if (!(arrivee > 0)) return { ...vide, manque: s.connu === 'debit' ? 'Indiquez le débit à relever.' : s.type === 'claires' ? 'Indiquez la surface qui reçoit la pluie.' : 'Indiquez les appareils raccordés.' };

  const possibles = DIAMETRES_TUBE.filter((d) => d >= e.dnMini);
  const conseil = possibles.find((d) => vitesseTube(arrivee, d) <= 1.5) ?? 300;
  const dn = s.dn >= e.dnMini ? s.dn : conseil;
  // La pompe se vide par à-coups : son débit doit au moins tenir 0,7 m/s pour ne rien laisser dans le tube.
  const mini = Math.ceil(debitAuto(dn) * 10) / 10;
  const releve = arrivee < mini;
  const q = releve ? mini : arrivee;
  const v = vitesseTube(q, dn);
  const base = { ...vide, arrivee, q, releve, dn, dnConseil: conseil, v, geo: s.denivele };
  if (s.hmtConnue) return s.h > 0 ? { ...base, geo: Math.min(s.denivele, s.h), hmt: s.h } : { ...base, manque: 'Indiquez la HMT.' };
  if (!(s.denivele > 0)) return { ...base, manque: 'Indiquez le dénivelé à franchir.' };
  const paM = perteLineaire(q, dn, 15, false, RUGOSITE_REFOULEMENT);
  const tubes = (paM * Math.max(s.longueur, s.denivele)) / 9810;
  // Clapet à boule 2,5, vanne 0,3, sortie 1, et 0,5 par coude.
  const singularites = ((3.8 + 0.5 * s.coudes) * v * v) / 19.62;
  const marge = ((tubes + singularites) * s.marge) / 100;
  return { ...base, paM, tubes, singularites, marge, hmt: Math.ceil((s.denivele + tubes + singularites + marge) * 10 - 1e-6) / 10 };
}

/** Pompes qui tiennent le point et laissent passer les matières, une par gamme. */
export function pompesRelevage(s: SaisieRelevage, r: ResultatRelevage, marque: Marque, max = 4): PropositionPompe[] {
  if (!(r.hmt > 0) || r.manque) return [];
  const { passage } = EFFLUENTS[s.type];
  const tous = POMPES.filter((p) => p.usage === 'relevage' && p.marque === marque && (p.passage ?? 0) >= passage && (s.tension === 'toutes' || p.tension === s.tension)).flatMap((pompe): PropositionPompe[] => {
    const dispo = hauteur(pompe, r.q) ?? 0;
    if (dispo < r.hmt) return [];
    const part = r.q / debitMax(pompe);
    let score = (dispo / r.hmt - 1) * 0.6 + Math.log2((pompe.passage ?? passage) / Math.max(passage, 10)) * 0.25;
    score += part < 0.15 ? (0.15 - part) * 3 : part > 0.9 ? (part - 0.9) * 4 : 0;
    // Une pompe seule se pilote par son flotteur ; un poste double par son coffret.
    if (Boolean(pompe.flotteur) === s.duo) score += 0.12;
    if (pompe.consult) score += 6;
    if (!pompe.code) score += 0.25;
    if (pompe.fiab === 'estimee') score += 0.05;
    if (pompe.alerte) score += 0.03;
    return [{ pompe, dispo, score }];
  }).sort((a, b) => a.score - b.score);
  const vues = new Set<string>();
  // Les gammes sur consultation ne servent que si aucun modèle chiffrable ne convient.
  const utiles = tous.some((x) => !x.pompe.consult) ? tous.filter((x) => !x.pompe.consult) : tous;
  return utiles.filter((x) => !vues.has(x.pompe.gamme) && vues.add(x.pompe.gamme)).slice(0, max);
}

/** Débit réel de la pompe à pleine vitesse sur ce refoulement. */
export const debitReel = (x: PropositionPompe, r: ResultatRelevage): number | undefined => pointReel(x.pompe, { q: r.q, h: r.hmt }, r.geo)?.q;
