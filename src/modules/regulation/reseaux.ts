import { maxV3vCircuits } from '../chaudieres-atlantic/rules';
import { debitMax, hauteur } from '../pompes/courbes';
import { POMPES, type Marque, type Pompe, type Usage } from '../pompes/donnees';
import { choixPour, equivalences, pompeDe, type ChoixPompe, type Equivalence } from '../pompes/regles';
import { besoinReseau, pompesChauffage, vannesReseau, type EtatChaufferie, type Modif } from './chaufferie';
import { SERVO_PAR_ID, VANNE_PAR_ID } from './donnees';
import { BESOIN_DEFAUT, PREF_DEFAUT, choixVanne, debitDe, dnTuyau, evaluer, nouvelId, proposer, puissanceDe, type Besoin, type ChoixRegul, type Proposition } from './regles';

/** Réseaux de chauffage décrits un par un : débit, HMT, circulateur et vanne 3 voies. */

export type TypeReseau = 'radiateurs' | 'plancher' | 'cta' | 'aerothermes' | 'ballon';
export type ReseauChauffage = {
  id: string; nom: string; type: TypeReseau;
  /** Réseau mélangé (vanne 3 voies motorisée) ou direct. */
  melange: boolean;
  kW: number; te: number; ts: number;
  /** m³/h et mètres. HMT à 0 : pas encore renseignée. */
  q: number; h: number;
  /** HMT donnée sans la vanne 3 voies : sa perte de charge est ajoutée. */
  horsVanne: boolean;
  marque: Marque; double: boolean;
  /** Modèles choisis à la main ; vide : la meilleure proposition. */
  pompeId: string; vanneId: string;
};

export const TYPES: Record<TypeReseau, { label: string; te: number; ts: number; melange: boolean; note?: string }> = {
  radiateurs: { label: 'Radiateurs', te: 70, ts: 50, melange: true },
  plancher: { label: 'Plancher chauffant', te: 40, ts: 30, melange: true, note: 'Plancher chauffant : prévoir aussi une sécurité de température indépendante de la régulation.' },
  cta: { label: 'CTA', te: 80, ts: 60, melange: false },
  aerothermes: { label: 'Aérothermes', te: 80, ts: 60, melange: false },
  ballon: { label: 'Ballon ECS', te: 80, ts: 60, melange: false },
};

const arrondi = (n: number, pas: number): number => Math.round(n / pas) * pas;
const r1 = (n: number): number => Math.round(n * 10) / 10;
const r2 = (n: number): number => Math.round(n * 100) / 100;
export const debitReseau = (kW: number, te: number, ts: number): number => r2(debitDe(kW, te, ts));
export const kwReseau = (q: number, te: number, ts: number): number => r1(puissanceDe(q, te, ts));

export function lireReseaux(x: unknown): ReseauChauffage[] {
  if (!Array.isArray(x)) return [];
  const n = (v: unknown, d: number): number => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : d);
  return (x as Partial<ReseauChauffage>[]).flatMap((r) => {
    if (!r || typeof r.id !== 'string') return [];
    const type: TypeReseau = r.type && r.type in TYPES ? r.type : 'radiateurs';
    const t = TYPES[type];
    return [{
      id: r.id, nom: typeof r.nom === 'string' ? r.nom : 'Réseau', type, melange: r.melange ?? t.melange, kW: n(r.kW, 0), te: n(r.te, t.te), ts: n(r.ts, t.ts), q: n(r.q, 0), h: n(r.h, 0),
      horsVanne: r.horsVanne === true, marque: r.marque === 'Grundfos' ? 'Grundfos' : 'Wilo', double: r.double === true,
      pompeId: typeof r.pompeId === 'string' && pompeDe(r.pompeId) ? r.pompeId : '', vanneId: typeof r.vanneId === 'string' && VANNE_PAR_ID.has(r.vanneId) ? r.vanneId : '',
    }];
  });
}

// ---------- Circulateur ----------

export type PropositionPompe = { pompe: Pompe; dispo: number; score: number };

/** Gammes de remplacement ou solaires : hors d'un réseau de chauffage neuf. */
const HORS_RESEAU = new Set(['Varios PICO-STG', 'Poly Yonos PICO']);

/** Circulateurs qui tiennent le débit et la HMT, un par gamme, du mieux adapté au moins adapté. */
export function proposerPompes(marque: Marque, q: number, h: number, double: boolean, max = 4, usages: Usage[] = ['chauffage', 'domestique']): PropositionPompe[] {
  if (!(q > 0 && h > 0)) return [];
  const tuyau = dnTuyau(q);
  const tous = POMPES.filter((p) => p.marque === marque && usages.includes(p.usage) && p.double === double && !HORS_RESEAU.has(p.gamme)).flatMap((pompe): PropositionPompe[] => {
    const dispo = hauteur(pompe, q) ?? 0;
    if (!pompe.consult && dispo < h) return [];
    if (pompe.consult && (dispo < h || q < debitMax(pompe) * 0.1)) return [];
    const part = q / debitMax(pompe);
    let score = (dispo / h - 1) * 0.9 + Math.abs(Math.log2(pompe.dn / tuyau)) * 0.5;
    // Point de fonctionnement dans la zone utile de la courbe.
    score += part < 0.3 ? (0.3 - part) * 3 : part > 0.85 ? (part - 0.85) * 4 : 0;
    if (/GIGA|DPL|^TP|^N[BK]/.test(pompe.gamme)) score += 0.8;
    if (pompe.consult) score += 6;
    if (!pompe.code) score += 0.25;
    if (pompe.fiab === 'estimee') score += 0.05;
    return [{ pompe, dispo, score }];
  }).sort((a, b) => a.score - b.score);
  const vues = new Set<string>();
  return tous.filter((x) => !vues.has(x.pompe.gamme) && vues.add(x.pompe.gamme)).filter((x, i) => i === 0 || x.pompe.consult || x.dispo <= h * 2.5).slice(0, max);
}

// ---------- Solution d'un réseau ----------

export type Solution = {
  /** HMT demandée au circulateur, perte de la vanne comprise si besoin. */
  hmt: number; perteVanne: number;
  vannes: Proposition[]; vanne?: Proposition;
  pompes: PropositionPompe[]; pompe?: PropositionPompe;
  equivalents: Equivalence[]; motif?: string;
  tuyau: number;
};

const besoinDe = (r: ReseauChauffage): Besoin => ({ ...BESOIN_DEFAUT.melange, q: r.q, kW: r.kW, te: r.te, ts: r.ts, tch: Math.max(80, r.te), dpMax: Math.round(Math.max(10, r.h * 9.81)) });

export function resoudre(r: ReseauChauffage): Solution {
  const pret = r.q > 0;
  const besoin = besoinDe(r);
  let vannes = r.melange && pret ? proposer('melange', besoin, PREF_DEFAUT.melange, 3) : [];
  const fixe = r.melange && pret ? VANNE_PAR_ID.get(r.vanneId) : undefined;
  let vanne = vannes.find((v) => v.vanne.id === r.vanneId) ?? vannes[0];
  if (fixe && vanne?.vanne.id !== fixe.id) { vanne = evaluer(fixe, 'melange', besoin, PREF_DEFAUT.melange); vannes = [vanne, ...vannes]; }
  // 1 m de colonne d'eau = 9,81 kPa.
  const perte = vanne ? vanne.dp / 9.81 : 0;
  const hmt = r.h > 0 ? r1(r.h + (r.horsVanne ? perte : 0)) : 0;
  let pompes = proposerPompes(r.marque, r.q, hmt, r.double);
  let pompe = pompes.find((p) => p.pompe.id === r.pompeId);
  const choisie = pompeDe(r.pompeId);
  // Un modèle choisi à la main reste proposé tant qu'il tient le point demandé.
  if (!pompe && choisie && choisie.marque === r.marque && choisie.double === r.double && hmt > 0) {
    const dispo = hauteur(choisie, r.q) ?? 0;
    if (dispo >= hmt * 0.97) { pompe = { pompe: choisie, dispo, score: 0 }; pompes = [pompe, ...pompes]; }
  }
  pompe ??= pompes[0];
  const eq = pompe ? equivalences(pompe.pompe, r.q, hmt, 3) : { liste: [] as Equivalence[], message: undefined };
  const equivalents = eq.liste.filter((e) => e.couverture >= 0.97);
  return { hmt, perteVanne: perte, vannes, vanne, pompes, pompe, equivalents, motif: equivalents.length ? undefined : eq.message, tuyau: pret ? dnTuyau(r.q) : 0 };
}

// ---------- Lien avec le projet ----------

export type EtatReseau = { pompe?: ChoixPompe; vanne?: ChoixRegul };
export const auProjet = (e: EtatChaufferie, id: string): EtatReseau => ({ pompe: e.pompes.find((p) => p.reseauId === id), vanne: e.regulation.find((x) => x.reseauId === id) });
export const complet = (r: ReseauChauffage, x: EtatReseau): boolean => Boolean(x.pompe && (x.vanne || !r.melange));

/** Réseau tel qu'il est au projet : un circulateur ou une vanne modifiés sur leur page sont repris ici. */
export function synchroniser(r: ReseauChauffage, e: EtatChaufferie): ReseauChauffage {
  const { pompe, vanne } = auProjet(e, r.id);
  let x = r;
  const v = vanne && VANNE_PAR_ID.get(vanne.ref);
  if (v && v.id !== resoudre(x).vanne?.vanne.id) x = { ...x, vanneId: v.id };
  const p = pompe && pompeDe(pompe.pompeId);
  if (!pompe || !p) return x;
  if (p.marque !== x.marque || p.double !== x.double) x = { ...x, marque: p.marque, double: p.double, pompeId: p.id };
  const s = resoudre(x);
  if (pompe.q !== x.q || pompe.h !== s.hmt) x = { ...x, q: pompe.q, kW: kwReseau(pompe.q, x.te, x.ts), h: pompe.h, horsVanne: false };
  if (p.id !== s.pompe?.pompe.id) x = { ...x, pompeId: p.id };
  return x;
}

/** Une place par module de chaudière pour chaque vanne 3 voies, dans la limite de la gamme. */
function circuits(e: EtatChaufferie, regulation: ChoixRegul[]): Modif {
  const ch = e.chaudiere;
  if (!ch) return {};
  const compte = (l: ChoixRegul[]): number => vannesReseau(l).reduce((n, x) => n + x.qty, 0);
  const avant = compte(e.regulation), apres = compte(regulation);
  const voulu = Math.min(maxV3vCircuits(ch.family), apres > avant || ch.v3vCircuits < apres ? Math.max(ch.v3vCircuits, apres) : ch.v3vCircuits <= avant ? Math.min(ch.v3vCircuits, apres) : ch.v3vCircuits);
  return voulu === ch.v3vCircuits ? {} : { chaudiere: { ...ch, v3vCircuits: voulu } };
}

/** Met au projet le circulateur, la vanne et son servomoteur ; remplace ceux déjà choisis pour ce réseau. */
export function appliquer(r: ReseauChauffage, e: EtatChaufferie): Modif {
  const s = resoudre(r);
  const deja = auProjet(e, r.id);
  const reseaux = e.reseaux.some((x) => x.id === r.id) ? e.reseaux.map((x) => (x.id === r.id ? r : x)) : [...e.reseaux, r];
  let pompes = e.pompes, regulation = e.regulation;
  if (s.pompe) {
    const p = s.pompe.pompe;
    const commun = { q: r.q, h: s.hmt, repere: r.nom, reseauId: r.id };
    const neuf: ChoixPompe = deja.pompe?.pompeId === p.id ? { ...deja.pompe, ...commun } : { ...choixPour(p, { id: deja.pompe?.id ?? `pmp-${nouvelId()}`, bride: deja.pompe?.bride, avecKit: deja.pompe?.avecKit ?? true }), ...commun };
    if (!neuf.bride) neuf.bride = 'collerette_11B1';
    pompes = deja.pompe ? pompes.map((x) => (x === deja.pompe ? neuf : x)) : [...pompes, neuf];
  } else pompes = pompes.filter((x) => x !== deja.pompe); // Aucun modèle ne tient ce point : rien de faux au listing.
  if (s.vanne) {
    const commun = { repere: r.nom, reseauId: r.id, besoin: besoinDe(r) };
    const garde = deja.vanne?.ref === s.vanne.vanne.id && (!deja.vanne.servo || SERVO_PAR_ID.has(deja.vanne.servo));
    const neuf: ChoixRegul = garde && deja.vanne ? { ...deja.vanne, ...commun } : { ...choixVanne(s.vanne, 'melange', besoinDe(r), deja.vanne ? { bride: deja.vanne.bride, matiere: deja.vanne.matiere, avecKit: deja.vanne.avecKit } : {}), id: deja.vanne?.id ?? nouvelId(), ...commun };
    regulation = deja.vanne ? regulation.map((x) => (x === deja.vanne ? neuf : x)) : [...regulation, neuf];
  } else if (deja.vanne && !r.melange) regulation = regulation.filter((x) => x !== deja.vanne);
  return { reseaux, pompes, regulation, ...circuits(e, regulation) };
}

/** Modification d'un réseau : suit au listing dès qu'il est au projet et que le point est complet. */
export function modifier(r: ReseauChauffage, e: EtatChaufferie): Modif {
  const { pompe, vanne } = auProjet(e, r.id);
  return (pompe || vanne) && r.q > 0 && r.h > 0 ? appliquer(r, e) : { reseaux: e.reseaux.map((x) => (x.id === r.id ? r : x)) };
}

export function retirer(id: string, e: EtatChaufferie): Modif {
  const regulation = e.regulation.filter((x) => x.reseauId !== id);
  return { reseaux: e.reseaux.filter((x) => x.id !== id), pompes: e.pompes.filter((x) => x.reseauId !== id), regulation, ...circuits(e, regulation) };
}

/** Nouveau réseau : puissance restante des chaudières, HMT à renseigner. */
export function nouveauReseau(type: TypeReseau, e: EtatChaufferie, liste: ReseauChauffage[], aVenir = 1): ReseauChauffage {
  const t = TYPES[type];
  const rad = type === 'radiateurs' ? e.radiateurs.find((x) => x.te && x.ts && x.te > x.ts) : undefined;
  const [te, ts] = [rad?.te ?? t.te, rad?.ts ?? t.ts];
  const total = e.chaudiere ? e.chaudiere.kW * e.chaudiere.qty : 0;
  const reste = total - liste.reduce((n, x) => n + x.kW, 0);
  const kW = total ? (reste > total * 0.02 ? reste / Math.max(1, aVenir) : 0) : 0;
  const rang = Math.max(0, ...liste.map((x) => Number(/^Réseau (\d+)$/.exec(x.nom)?.[1] ?? 0)), liste.length) + 1;
  const arr = kW >= 20 ? arrondi(kW, 1) : r1(kW);
  return { id: `res-${nouvelId()}`, nom: `Réseau ${rang}`, type, melange: t.melange, kW: arr, te, ts, q: debitReseau(arr, te, ts), h: 0, horsVanne: false, marque: liste[liste.length - 1]?.marque ?? 'Wilo', double: false, pompeId: '', vanneId: '' };
}

/** Vannes et circulateurs choisis sur leurs pages, pas encore rattachés à un réseau décrit ici. */
export const aReprendre = (e: EtatChaufferie): number => Math.max(...[vannesReseau(e.regulation), pompesChauffage(e.pompes)].map((l) => (l as { qty: number; reseauId?: string }[]).filter((x) => !x.reseauId).reduce((n, x) => n + x.qty, 0)));

export function reprendre(e: EtatChaufferie): Modif {
  const eclater = <T extends { id: string; qty: number }>(l: T[]): T[] => l.flatMap((x) => Array.from({ length: Math.max(1, x.qty) }, (_, i) => ({ ...x, qty: 1, id: i ? nouvelId() : x.id })));
  const vannes = eclater(vannesReseau(e.regulation).filter((x) => !x.reseauId));
  const pompes = eclater(pompesChauffage(e.pompes).filter((x) => !x.reseauId));
  const reseaux = [...e.reseaux];
  const total = Math.max(vannes.length, pompes.length);
  const libres = [...pompes];
  const assorties = vannes.map((v) => { const i = libres.findIndex((p) => p.repere && p.repere === v.repere); return i >= 0 ? libres.splice(i, 1)[0] : undefined; });
  for (let i = 0; i < total; i += 1) {
    const v: ChoixRegul | undefined = vannes[i];
    const p = assorties[i] ?? libres.shift();
    if (!v && !p) continue;
    const base = nouveauReseau(v ? 'radiateurs' : 'cta', e, reseaux);
    const b = v?.besoin ?? besoinReseau(e, i, total);
    const q = p?.q ?? b.q, { te, ts } = v ? b : base;
    const modele = p && pompeDe(p.pompeId);
    const nom = v?.repere || p?.repere || base.nom;
    const r: ReseauChauffage = { ...base, nom: reseaux.some((x) => x.nom === nom) ? base.nom : nom, te, ts, q, kW: kwReseau(q, te, ts), h: p?.h ?? 0, marque: modele?.marque ?? base.marque, double: modele?.double ?? false, pompeId: modele?.id ?? '', vanneId: v?.ref ?? '' };
    reseaux.push(r);
    if (v) Object.assign(v, { reseauId: r.id, repere: r.nom });
    if (p) Object.assign(p, { reseauId: r.id, repere: r.nom });
  }
  const gardeV = e.regulation.filter((x) => x.reseauId || !vannesReseau([x]).length);
  const gardeP = e.pompes.filter((x) => x.reseauId || !pompesChauffage([x]).length);
  return { reseaux, regulation: [...gardeV, ...vannes], pompes: [...gardeP, ...pompes] };
}
