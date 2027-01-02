import { POMPES, type Marque, type Usage } from '../pompes/donnees';
import { dnTuyau } from '../regulation/regles';
import { proposerPompes, type PropositionPompe } from '../regulation/reseaux';

/** Dimensionnement rapide : débit, tuyauterie et HMT d'un circuit, puis circulateurs adaptés. */

export type Application = 'radiateurs' | 'plancher' | 'cta' | 'ballon' | 'froid' | 'bouclage';
export type PosteId = 'emetteur' | 'v3v' | 'equilibrage' | 'accessoires' | 'generateur';
export type Poste = { actif: boolean; kPa: number };

export type Saisie = {
  type: Application;
  /** Donnée de départ : puissance (ou longueur de boucle en ECS), ou débit déjà connu. */
  connu: 'puissance' | 'debit';
  kW: number; te: number; ts: number; q: number;
  /** HMT donnée par l'utilisateur, sinon estimée. */
  hmtConnue: boolean; h: number;
  /** Distance du circulateur au point le plus éloigné ; bouclage : longueur totale de la boucle (m). */
  longueur: number;
  /** Bouclage : pertes de chaleur du tube calorifugé, W/m. */
  wm: number;
  glycol: boolean;
  /** 0 : diamètre conseillé. */
  dn: number;
  /** Coudes, tés et vannes, en % des pertes linéaires. */
  singularites: number;
  marge: number;
  postes: Record<PosteId, Poste>;
  double: boolean;
};

type Reglage = { label: string; detail: string; te: number; ts: number; emetteur: string; kPa: number; v3v: boolean; usages: Usage[] };

export const APPLICATIONS: Record<Application, Reglage> = {
  radiateurs: { label: 'Radiateurs', detail: '70/50 °C', te: 70, ts: 50, emetteur: 'Radiateur et robinet thermostatique', kPa: 10, v3v: true, usages: ['chauffage', 'domestique'] },
  plancher: { label: 'Plancher chauffant', detail: '40/30 °C', te: 40, ts: 30, emetteur: 'Collecteur et boucle de plancher', kPa: 25, v3v: true, usages: ['chauffage', 'domestique'] },
  cta: { label: 'CTA, aérothermes', detail: '80/60 °C', te: 80, ts: 60, emetteur: 'Batterie chaude', kPa: 20, v3v: false, usages: ['chauffage', 'domestique'] },
  ballon: { label: 'Ballon ECS', detail: 'Primaire 80/60 °C', te: 80, ts: 60, emetteur: 'Serpentin ou échangeur', kPa: 20, v3v: false, usages: ['chauffage', 'domestique'] },
  froid: { label: 'Eau glacée', detail: '7/12 °C', te: 7, ts: 12, emetteur: 'Batterie froide ou ventilo-convecteur', kPa: 30, v3v: false, usages: ['chauffage'] },
  bouclage: { label: 'Bouclage ECS', detail: 'Eau sanitaire, 5 K', te: 60, ts: 55, emetteur: 'Échangeur ou ballon traversé', kPa: 5, v3v: false, usages: ['ecs'] },
};

export const POSTES: Record<Exclude<PosteId, 'emetteur'>, string> = {
  v3v: 'Vanne 3 voies de mélange',
  equilibrage: 'Vanne d’équilibrage',
  accessoires: 'Filtre et clapet',
  generateur: 'Chaudière dans le circuit (sans bouteille de découplage)',
};

export function saisieInitiale(type: Application = 'radiateurs', garde?: Saisie): Saisie {
  const a = APPLICATIONS[type];
  return {
    type, connu: garde?.connu ?? 'puissance', kW: garde?.kW ?? 0, te: a.te, ts: a.ts, q: garde?.connu === 'debit' ? garde.q : 0,
    hmtConnue: garde?.hmtConnue ?? false, h: garde?.h ?? 0, longueur: garde?.longueur ?? 0, wm: 10, glycol: false, dn: 0, singularites: 30, marge: 10,
    postes: {
      emetteur: { actif: true, kPa: a.kPa }, v3v: { actif: a.v3v, kPa: 10 }, equilibrage: { actif: true, kPa: 5 },
      accessoires: { actif: true, kPa: 5 }, generateur: { actif: false, kPa: 15 },
    },
    double: garde?.double ?? false,
  };
}

/** Diamètres intérieurs des tubes acier, série moyenne (mm). */
const INTERIEUR: Record<number, number> = { 15: 16.1, 20: 21.7, 25: 27.3, 32: 36, 40: 41.9, 50: 53.1, 65: 68.9, 80: 80.9, 100: 105.3, 125: 130, 150: 155.4, 200: 206.5, 250: 260.4, 300: 309.7 };
export const DIAMETRES_TUBE = Object.keys(INTERIEUR).map(Number);
const RUGOSITE = 0.045;

export const vitesseTube = (q: number, dn: number): number => q / 3600 / (Math.PI * (INTERIEUR[dn] / 2000) ** 2);

/** Masse volumique (kg/m³) et viscosité cinématique (m²/s) ; eau glycolée : MEG 30 % vers 10 °C. */
function fluide(t: number, glycol: boolean): { rho: number; nu: number } {
  if (glycol) return { rho: 1045, nu: 2.8e-6 };
  const rho = 1000 * (1 - ((t + 288.9414) / (508929.2 * (t + 68.12963))) * (t - 3.9863) ** 2);
  return { rho, nu: (2.414e-5 * 10 ** (247.8 / (t + 133.15))) / rho };
}

/** Perte de charge linéaire en Pa/m : Darcy-Weisbach, coefficient de Colebrook. */
export function perteLineaire(q: number, dn: number, t: number, glycol: boolean, rugosite = RUGOSITE): number {
  const d = INTERIEUR[dn] / 1000;
  const v = vitesseTube(q, dn);
  const { rho, nu } = fluide(t, glycol);
  const re = (v * d) / nu;
  if (!(re > 0)) return 0;
  let f = 64 / re;
  if (re > 2300) {
    f = 0.03;
    for (let i = 0; i < 12; i += 1) f = (-2 * Math.log10(rugosite / INTERIEUR[dn] / 3.7 + 2.51 / (re * Math.sqrt(f)))) ** -2;
  }
  return (f / d) * ((rho * v * v) / 2);
}

const r2 = (n: number): number => Math.round(n * 100) / 100;

/** kW x coefficient / écart de température = m³/h : 0,86 pour l'eau, 0,94 avec 30 % de MEG. */
const coefficient = (s: Saisie): number => (s.type === 'froid' && s.glycol ? 0.94 : 0.86);

export type Resultat = {
  q: number; kW: number; dt: number;
  /** Diamètre retenu et conseillé, vitesse, perte linéaire. 0 tant que le débit manque. */
  dn: number; dnConseil: number; v: number; paM: number;
  /** Détail en kPa. */
  tubes: number; singularites: number; equipements: number; marge: number;
  metres: number; hmt: number;
  erreur?: string; manque?: string;
};

export function calculer(s: Saisie): Resultat {
  const boucle = s.type === 'bouclage';
  const dt = s.type === 'froid' ? s.ts - s.te : s.te - s.ts;
  const c = coefficient(s);
  const vide: Resultat = { q: 0, kW: 0, dt, dn: 0, dnConseil: 0, v: 0, paM: 0, tubes: 0, singularites: 0, equipements: 0, marge: 0, metres: 0, hmt: 0 };
  if (!(dt > 0)) return { ...vide, erreur: s.type === 'froid' ? 'En eau glacée, le retour doit être plus chaud que le départ.' : 'Le départ doit être plus chaud que le retour.' };
  const kWs = boucle ? (s.longueur * s.wm) / 1000 : s.kW;
  const q = s.connu === 'debit' ? s.q : r2((kWs * c) / dt);
  if (!(q > 0)) return { ...vide, manque: s.connu === 'debit' ? 'Indiquez le débit du circuit.' : boucle ? 'Indiquez la longueur de la boucle.' : 'Indiquez la puissance du circuit.' };

  // Retour de bouclage : 0,5 m/s au plus ; ailleurs, même règle que l'étape Réseaux.
  const conseil = boucle ? DIAMETRES_TUBE.find((d) => vitesseTube(q, d) <= 0.5) ?? 300 : Math.min(300, Math.max(15, dnTuyau(q)));
  const dn = s.dn || conseil;
  const paM = perteLineaire(q, dn, (s.te + s.ts) / 2, s.type === 'froid' && s.glycol);
  const base = { ...vide, q, kW: s.connu === 'debit' ? (q * dt) / c : kWs, dn, dnConseil: conseil, v: vitesseTube(q, dn), paM };
  if (s.hmtConnue) return s.h > 0 ? { ...base, hmt: s.h } : { ...base, manque: 'Indiquez la HMT du circuit.' };
  if (!(s.longueur > 0)) return { ...base, manque: boucle ? 'Indiquez la longueur de la boucle.' : 'Indiquez la distance jusqu’à l’émetteur le plus éloigné.' };

  // Aller et retour ; en bouclage, seul le retour compte : l'aller, bien plus gros, ne perd presque rien.
  const metres = boucle ? s.longueur / 2 : s.longueur * 2;
  const tubes = (paM * metres) / 1000;
  const singularites = (tubes * s.singularites) / 100;
  const equipements = Object.values(s.postes).reduce((n, p) => n + (p.actif ? p.kPa : 0), 0);
  const marge = ((tubes + singularites + equipements) * s.marge) / 100;
  const hmt = Math.max(0.1, Math.ceil(((tubes + singularites + equipements + marge) / 9.81) * 10 - 1e-6) / 10);
  return { ...base, metres, tubes, singularites, equipements, marge, hmt };
}

export const circulateurs = (s: Saisie, r: Resultat, marque: Marque): PropositionPompe[] =>
  r.hmt > 0 && !r.manque ? proposerPompes(marque, r.q, r.hmt, s.double, 4, APPLICATIONS[s.type].usages) : [];

/** Des pompes doubles existent-elles au catalogue pour cet usage ? */
export const doublePossible = (type: Application): boolean => POMPES.some((p) => p.double && APPLICATIONS[type].usages.includes(p.usage));
