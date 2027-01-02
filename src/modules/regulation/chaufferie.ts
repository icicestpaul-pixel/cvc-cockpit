import { maxV3vCircuits, type BoilerAnswers } from '../chaudieres-atlantic/rules';
import { pompeDe, type ChoixPompe } from '../pompes/regles';
import type { ChoixRadiateur } from '../radiateurs/regles';
import type { ReseauChauffage } from './reseaux';
import { SERVO_PAR_ID, VANNE_PAR_ID } from './donnees';
import {
  BESOIN_DEFAUT, PREF_DEFAUT, choixAppareil, choixVanne, debitDe, evaluer, fr, nouvelId, perteVanne, proposer,
  type Besoin, type ChoixRegul,
} from './regles';

/** Lien entre la régulation et le reste de la chaufferie : chaudières, circulateurs, radiateurs. */

export type EtatChaufferie = { chaudiere: BoilerAnswers | null; rubis: boolean; pompes: ChoixPompe[]; radiateurs: ChoixRadiateur[]; regulation: ChoixRegul[]; reseaux: ReseauChauffage[] };
export type Modif = { chaudiere?: BoilerAnswers; regulation?: ChoixRegul[]; pompes?: ChoixPompe[]; reseaux?: ReseauChauffage[] };
export type ActionChaufferie = { label: string; modif?: Modif; aller?: 'pompes' | 'regulation' | 'boiler' | 'reseaux' };
export type PointChaufferie = { id: string; niveau: 'action' | 'option' | 'ok'; titre: string; detail: string; actions: ActionChaufferie[] };
/** direct : réseau sans vanne 3 voies, c'est voulu. */
export type Reseau = { nom: string; choix?: ChoixRegul; pompe?: ChoixPompe; direct?: boolean };
export type Analyse = { reseaux: Reseau[]; points: PointChaufferie[] };

const s = (n: number): string => (n > 1 ? 's' : '');
const etendre = <T extends { qty: number }>(l: T[]): T[] => l.flatMap((x) => Array.from({ length: Math.min(12, Math.max(1, Math.round(x.qty))) }, () => x));
export const vannesReseau = (l: ChoixRegul[]): ChoixRegul[] => l.filter((x) => x.type === 'vanne' && x.reseau && VANNE_PAR_ID.get(x.ref)?.voies === 3);
const nomChaudiere = (c: BoilerAnswers): string => (c.family === 'varmax' ? 'Varmax 2' : 'Varfree Evo');
export const pompesChauffage = (l: ChoixPompe[]): ChoixPompe[] => l.filter((x) => pompeDe(x.pompeId)?.usage === 'chauffage');

const pompesLibres = (e: EtatChaufferie): ChoixPompe[] => pompesChauffage(e.pompes).filter((x) => !x.reseauId);

/** Besoin d'un réseau : débit du circulateur s'il est choisi, sinon part de la puissance des chaudières. */
export function besoinReseau(e: EtatChaufferie, rang: number, total: number): Besoin {
  const r = e.radiateurs.find((x) => x.te && x.ts && x.te > x.ts);
  const [te, ts] = [r?.te ?? 70, r?.ts ?? 50];
  const pompe = etendre(pompesLibres(e))[rang];
  const base = { ...BESOIN_DEFAUT.melange, te, ts, tch: Math.max(80, te) };
  if (pompe) return { ...base, q: pompe.q, kW: Math.round((pompe.q * (te - ts)) / 0.086) / 10, dpMax: Math.round(Math.max(10, pompe.h * 9.81)) };
  const w = e.radiateurs.length && e.radiateurs.every((x) => x.besoin) ? e.radiateurs.reduce((n, x) => n + (x.besoin ?? 0) * x.qty, 0) / 1000 : 0;
  const kW = (e.chaudiere ? e.chaudiere.kW * e.chaudiere.qty : w || 100) / Math.max(1, total);
  return { ...base, kW: Math.round(kW * 10) / 10, q: Math.round(debitDe(kW, te, ts) * 100) / 100 };
}

function vanneProposee(e: EtatChaufferie, rang: number, total: number): ChoixRegul {
  const besoin = besoinReseau(e, rang, total);
  const pompe = etendre(pompesLibres(e))[rang];
  return choixVanne(proposer('melange', besoin, PREF_DEFAUT.melange, 1)[0], 'melange', besoin, { id: nouvelId(), repere: pompe?.repere || `Réseau ${rang + 1}` });
}
const decrire = (x: ChoixRegul): string => {
  const v = VANNE_PAR_ID.get(x.ref);
  return v ? `${v.ref} avec ${SERVO_PAR_ID.get(x.servo)?.ref ?? 'commande intégrée'}, ${fr(x.besoin.q)} m³/h, ${fr(perteVanne(v, x.besoin.q))} kPa` : '';
};
const resume = (l: ChoixRegul[]): string => (l.length > 1 && l.every((x) => decrire(x) === decrire(l[0])) ? `${l.length} × ${decrire(l[0])} chacune` : l.map((x) => `${x.repere} : ${decrire(x)}`).join('. '));

export function analyser(e: EtatChaufferie): Analyse {
  const points: PointChaufferie[] = [];
  const ch = e.chaudiere;
  const vannes = etendre(vannesReseau(e.regulation));
  const declares = ch?.v3vCircuits ?? 0;
  // Réseaux décrits un par un, puis vannes et circulateurs choisis sur leurs pages, puis circuits déclarés encore vides.
  const lies: Reseau[] = e.reseaux.map((r) => ({ nom: r.nom, direct: !r.melange, choix: e.regulation.find((x) => x.reseauId === r.id), pompe: e.pompes.find((x) => x.reseauId === r.id) })).filter((r) => r.choix || r.pompe);
  const libres = vannes.filter((x) => !x.reseauId);
  const reste = etendre(pompesLibres(e));
  const autres = Math.max(0, declares - vannes.length) + libres.length;
  const prendrePompe = (repere: string): ChoixPompe | undefined => { const i = repere ? reste.findIndex((p) => p.repere && p.repere === repere) : -1; return i >= 0 ? reste.splice(i, 1)[0] : undefined; };
  const reseaux: Reseau[] = [...lies, ...Array.from({ length: autres }, (_, i): Reseau => ({ nom: libres[i]?.repere || `Réseau ${lies.length + i + 1}`, choix: libres[i], pompe: prendrePompe(libres[i]?.repere ?? '') }))];
  const total = reseaux.length;
  for (const r of reseaux) r.pompe ??= reste.shift();
  const nb = (test: (ref: string) => boolean): number => e.regulation.filter((x) => x.type === 'appareil' && test(x.ref)).reduce((n, x) => n + x.qty, 0);
  const rvl = nb((r) => r.startsWith('RVL48'));

  /** RVL480, sonde extérieure et sonde de départ, pour les circuits sans module de chaudière. */
  const regulateurs = (n: number): ChoixRegul[] => [choixAppareil('RVL480', n, 'Régulation réseau'), ...(nb((r) => r === 'QAC22') ? [] : [choixAppareil('QAC22', 1, 'Façade nord')]), choixAppareil('QAD22', n, 'Départ réseau')];

  if (ch && declares > vannes.length) {
    const n = declares - vannes.length;
    const ajout = Array.from({ length: n }, (_, i) => vanneProposee(e, libres.length + i, declares));
    points.push({
      id: 'manque', niveau: 'action', titre: `${n} vanne${s(n)} 3 voies motorisée${s(n)} à ajouter`,
      detail: `La ${nomChaudiere(ch)} est prévue avec ${declares} circuit${s(declares)} à vanne 3 voies, le listing ${vannes.length ? `n’en contient que ${vannes.length}` : 'n’en contient pas'}. Proposition : ${resume(ajout)}.`,
      actions: [{ label: n > 1 ? `Ajouter les ${n} vannes` : 'Ajouter la vanne', modif: { regulation: [...e.regulation, ...ajout] } }, { label: 'Définir réseau par réseau', aller: 'reseaux' }],
    });
  }
  if (ch && vannes.length > declares) {
    const max = maxV3vCircuits(ch.family);
    const cible = Math.min(max, vannes.length);
    if (cible > declares) points.push({
      id: 'declarer', niveau: 'action', titre: `Piloter ${cible} réseau${cible > 1 ? 'x' : ''} depuis la chaudière`,
      detail: `${vannes.length} vanne${s(vannes.length)} de réseau au listing, ${declares} circuit${s(declares)} déclaré${s(declares)} sur la ${nomChaudiere(ch)}. Un module ${ch.family === 'varmax' ? 'AVS 75' : 'AGU 2.550'} avec sa sonde de départ est nécessaire par circuit.`,
      actions: [{ label: `Ajouter ${cible - declares > 1 ? 'les modules' : 'le module'}`, modif: { chaudiere: { ...ch, v3vCircuits: cible } } }],
    });
    const hors = vannes.length - max - rvl;
    if (hors > 0) points.push({
      id: 'rvl', niveau: 'action', titre: `${hors} réseau${hors > 1 ? 'x' : ''} sans régulation`,
      detail: `La ${nomChaudiere(ch)} pilote ${max} circuits à vanne 3 voies au maximum. Au-delà, prévoir un régulateur RVL480 (C10469) et une sonde de départ QAD22 par réseau.`,
      actions: [{ label: 'Ajouter régulateur et sondes', modif: { regulation: [...e.regulation, ...regulateurs(hors)] } }],
    });
  }
  if (!ch && vannes.length > rvl && nb((r) => r.startsWith('RMH') || r.startsWith('RMK')) === 0) {
    const n = vannes.length - rvl;
    points.push({
      id: 'rvl', niveau: 'action', titre: `Régulateur à prévoir pour ${n} réseau${n > 1 ? 'x' : ''}`,
      detail: 'Aucune chaudière dans le projet pour piloter la vanne. Un régulateur RVL480 (C10469) avec sonde extérieure QAC22 (C10907) et sonde de départ QAD22 (C02487) règle la température selon la loi d’eau.',
      actions: [{ label: 'Ajouter régulateur et sondes', modif: { regulation: [...e.regulation, ...regulateurs(n)] } }],
    });
  }
  if (ch && e.radiateurs.length > 0 && total === 0) {
    const ajout = vanneProposee(e, 0, 1);
    points.push({
      id: 'radiateurs', niveau: 'option', titre: 'Réseau radiateurs sans vanne de mélange',
      detail: `Les radiateurs sont prévus en ${ajout.besoin.te}/${ajout.besoin.ts} °C. Une vanne 3 voies permet de régler ce réseau indépendamment de la chaudière. Proposition : ${resume([{ ...ajout, repere: 'Radiateurs' }])}.`,
      actions: [{ label: 'Ajouter vanne et module', modif: { chaudiere: { ...ch, v3vCircuits: 1 }, regulation: [...e.regulation, { ...ajout, repere: 'Radiateurs' }] } }],
    });
  }
  if (ch && total === 0) points.push({
    id: 'definir', niveau: 'option', titre: e.reseaux.length ? 'Réseaux en cours, pas encore au projet' : 'Ajouter les réseaux de chauffage',
    detail: 'Réseau par réseau : débit, HMT, circulateur Wilo ou Grundfos et vanne 3 voies.', actions: [{ label: e.reseaux.length ? 'Continuer' : 'Définir les réseaux', aller: 'reseaux' }],
  });
  // Commande compatible avec le module de la chaudière : 230 V, 3 points.
  const pilotees = ch ? vannesReseau(e.regulation).slice(0, maxV3vCircuits(ch.family)) : [];
  const mauvaises = pilotees.filter((x) => { const sv = SERVO_PAR_ID.get(x.servo); const v = VANNE_PAR_ID.get(x.ref); return v?.integre ? !(v.integre.tension !== '24' && v.integre.signaux.includes('3pts')) : !sv || sv.tension !== '230' || !sv.signaux.includes('3pts'); });
  if (ch && mauvaises.length) {
    const corrige = e.regulation.map((x) => {
      const v = VANNE_PAR_ID.get(x.ref);
      if (!mauvaises.includes(x) || !v || v.integre) return x;
      const c = evaluer(v, 'melange', x.besoin, PREF_DEFAUT.melange).servo;
      return c && c.servo.tension === '230' && c.servo.signaux.includes('3pts') ? { ...x, servo: c.servo.id } : x;
    });
    const change = corrige.some((x, i) => x !== e.regulation[i]);
    points.push({
      id: 'servo', niveau: 'action', titre: 'Servomoteur à accorder avec la chaudière',
      detail: `Le module ${ch.family === 'varmax' ? 'AVS 75' : 'AGU 2.550'} commande la vanne en 230 V, 3 points. À revoir : ${mauvaises.map((x) => `${x.repere || 'réseau'}, ${SERVO_PAR_ID.get(x.servo)?.ref ?? VANNE_PAR_ID.get(x.ref)?.integre?.ref ?? 'sans servomoteur'}`).join(' ; ')}.`,
      actions: change ? [{ label: 'Mettre un servomoteur 230 V, 3 points', modif: { regulation: corrige } }] : [{ label: 'Changer la vanne', aller: 'regulation' }],
    });
  }
  const sansVanne = lies.filter((r) => !r.direct && !r.choix);
  if (sansVanne.length) points.push({
    id: 'vanne', niveau: 'action', titre: `Vanne 3 voies manquante : ${sansVanne.map((r) => r.nom).join(', ')}`,
    detail: 'Ce réseau est prévu en mélange, mais sa vanne n’est plus au listing.', actions: [{ label: 'Compléter le réseau', aller: 'reseaux' }],
  });
  const sansPompe = reseaux.filter((r) => !r.pompe).length;
  if (sansPompe) points.push({
    id: 'pompe', niveau: 'action', titre: `${sansPompe} circulateur${s(sansPompe)} de réseau à choisir`,
    detail: `Indiquez le débit et la HMT de chaque réseau : un circulateur Wilo ou Grundfos est proposé. ${reseaux.filter((r) => !r.pompe).map((r) => (r.choix ? `${r.nom} : ${fr(r.choix.besoin.q)} m³/h` : r.nom)).join(' ; ')}.`,
    actions: [{ label: 'Choisir par réseau', aller: 'reseaux' }],
  });
  if (ch && ch.qty > 1 && ch.family === 'varmax' && !e.regulation.some((x) => x.type === 'vanne' && x.usage === 'isolement')) {
    const besoin: Besoin = { ...BESOIN_DEFAUT.isolement, kW: ch.kW, q: Math.round(debitDe(ch.kW, 80, 60) * 100) / 100 };
    const c = { ...choixVanne(proposer('isolement', besoin, PREF_DEFAUT.isolement, 1)[0], 'isolement', besoin, { id: nouvelId(), repere: 'Isolement chaudière' }), qty: ch.qty };
    points.push({
      id: 'cascade', niveau: 'option', titre: 'Isolement motorisé des chaudières en cascade',
      detail: `${ch.qty} chaudières : une vanne motorisée par chaudière évite la circulation dans celles à l’arrêt. À ne pas ajouter si le collecteur Atlantic avec vannes motorisées est commandé. Proposition : ${ch.qty} × ${VANNE_PAR_ID.get(c.ref)?.ref} avec ${SERVO_PAR_ID.get(c.servo)?.ref ?? 'commande intégrée'}.`,
      actions: [{ label: `Ajouter les ${ch.qty} vannes`, modif: { regulation: [...e.regulation, c] } }],
    });
  }
  if (e.rubis) points.push({ id: 'rubis', niveau: 'ok', titre: 'Rubis Evo : rien à ajouter', detail: 'La vanne 3 voies de mélange et sa régulation sont déjà comprises dans la production d’eau chaude.', actions: [] });
  const bons = reseaux.filter((r) => (r.choix || r.direct) && r.pompe).length;
  if (bons && bons === total && !points.some((p) => p.niveau === 'action')) points.unshift({ id: 'complet', niveau: 'ok', titre: `${total} réseau${total > 1 ? 'x complets' : ' complet'}`, detail: 'Circulateurs, vannes 3 voies, servomoteurs et régulation sont au listing.', actions: [] });
  return { reseaux, points };
}

export const alertesChaufferie = (e: EtatChaufferie): string[] => analyser(e).points.filter((p) => p.niveau === 'action').map((p) => `Chaufferie : ${p.titre.charAt(0).toLowerCase()}${p.titre.slice(1)}.`);

/** Réseaux pour la vue 3D de l'installation. */
export const reseauxScene = (a: Analyse): { nom: string; vanne: string; servo: string; pompe: string; direct?: boolean }[] => a.reseaux.map((r) => ({ nom: r.nom, vanne: r.choix?.ref ?? '', servo: r.choix?.servo ?? '', pompe: r.pompe?.pompeId ?? '', direct: r.direct && !r.choix }));
