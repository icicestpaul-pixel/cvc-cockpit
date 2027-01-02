import type { GeneratedLine, Product } from '../../core/types';
import { brideItem, brideRetenue, fixationPapillon, pBoulon, pBride, pJoint, pnEffectif, produitVanne, visPapillon } from '../vannes-equipements/regles';
import type { BrideType, Pn } from '../vannes-equipements/vannesEquipementsData';
import {
  APPAREIL_PAR_ID, FORCES, RACCORDS, SERVOS, SERVO_PAR_ID, VANNES, VANNE_PAR_ID, dpIntegre,
  type Appareil, type GroupeAppareil, type Servo, type Signal, type Tension, type Vanne,
} from './donnees';

export type Usage = 'melange' | 'modulante' | 'isolement' | 'terminal';
export type CategorieRegul = Usage | 'regulateurs' | 'sondes' | 'registres';

export const CATEGORIES: { id: CategorieRegul; label: string; detail: string }[] = [
  { id: 'melange', label: 'Réseau de chauffage', detail: 'Vanne 3 voies de mélange' },
  { id: 'modulante', label: 'Échangeur et CTA', detail: 'Vanne 2 voies modulante' },
  { id: 'isolement', label: 'Isolement motorisé', detail: 'Cascade, zones, tout ou rien' },
  { id: 'terminal', label: 'Émetteurs', detail: 'Vannes combinées PICV' },
  { id: 'regulateurs', label: 'Régulateurs', detail: 'RVL, Synco, thermostats' },
  { id: 'sondes', label: 'Sondes', detail: 'Température et pression' },
  { id: 'registres', label: 'Registres et moteurs', detail: 'Belimo, servomoteurs seuls' },
];

/** Gammes proposées par usage, dans l'ordre de préférence. */
export const GAMMES: Record<Usage, string[]> = {
  melange: ['VXG44', 'VXG41', 'VXF42', 'VXF32', 'VXF22', 'VXP45', 'VXP47', 'VMP45', 'VMP47', 'VBF21', 'VXF43', 'VXF53', 'VXF63', 'VXG41..01', 'MXG461', 'MXG461B', 'MXG461S / 462S', 'MXF461 / M3P'],
  modulante: ['VVG44', 'VVG41', 'VVF42', 'VVF32', 'VVF22', 'VVP45', 'VVP47', 'VVF43', 'VVF53', 'VVF63', 'MVF461H'],
  isolement: ['VAG60', 'VAI60', 'VFW41..U', 'D6..N motorisée', 'VFW41', 'VFL41', 'VVI46', 'VXI46', 'VBG60 L', 'VBI60 L', 'VBG60 T', 'VBI60 T'],
  terminal: ['VPI46', 'VPP46', 'VPD', 'VPE', 'VPU'],
};
export const LIBELLES_GAMMES: Record<string, string> = {
  VXG44: 'Filetée, 400 N', VXG41: 'Filetée, 800 N et plus', 'VXG41..01': 'Filetée DVGW', VXF42: 'Brides PN 16', VXF32: 'Brides PN 10', VXF22: 'Brides PN 6', VXF43: 'Brides PN 16, 220 °C', VXF53: 'Brides PN 25', VXF63: 'Brides PN 40',
  VXP45: 'Petits débits', VXP47: 'Petits débits', VMP45: 'Bipasse intégré', VMP47: 'Bipasse intégré', VBF21: 'À secteur, PN 6', MXG461: 'Magnétique', MXG461B: 'Magnétique bronze', 'MXG461S / 462S': 'Magnétique inox', 'MXF461 / M3P': 'Magnétique à brides',
  VVG44: 'Filetée, 400 N', VVG41: 'Filetée, 800 N et plus', VVF42: 'Brides PN 16', VVF32: 'Brides PN 10', VVF22: 'Brides PN 6', VVP45: 'Petits débits', VVP47: 'Petits débits', VVF43: 'Brides PN 16, 220 °C', VVF53: 'Brides PN 25', VVF63: 'Brides PN 40', MVF461H: 'Magnétique inox',
  VAG60: 'Sphère filetée', VAI60: 'Sphère taraudée', 'VFW41..U': 'Papillon', VFW41: 'Papillon PN 16', VFL41: 'Oreilles taraudées', 'D6..N motorisée': 'Papillon Belimo', VVI46: 'Zone, 2 voies', VXI46: 'Zone, 3 voies', 'VBG60 L': '3 voies en L', 'VBI60 L': '3 voies en L', 'VBG60 T': '3 voies en T', 'VBI60 T': '3 voies en T',
  VPI46: 'PICV taraudée', VPP46: 'PICV filetée', VPD: 'Radiateur, droite', VPE: 'Radiateur, équerre', VPU: 'Radiateur, inversée',
};
export const usageDe = (v: Vanne): Usage => (Object.keys(GAMMES) as Usage[]).find((u) => GAMMES[u].includes(v.gamme)) ?? 'melange';

export type Besoin = {
  /** Débit de pointe, m³/h. */
  q: number;
  /** Puissance (kW) et régime d'eau : servent à calculer le débit et la température mélangée. */
  kW: number; te: number; ts: number;
  /** Température du départ chaudière. */
  tch: number;
  /** Perte de charge du circuit à débit variable, kPa : fixe l'autorité de la vanne. */
  dpVar: number;
  /** Pression différentielle maxi que le servomoteur doit vaincre, kPa. */
  dpMax: number;
};
export type Preference = { tension: Tension; signal: Signal; secu: boolean };

export type ChoixRegul = {
  id: string; type: 'vanne' | 'appareil'; ref: string; servo: string; qty: number; repere: string;
  usage: Usage; besoin: Besoin; avecKit: boolean; bride: BrideType; matiere: 'laiton' | 'fonte';
  /** Réseau de la chaufferie servi par ce choix. */
  reseau: boolean;
  /** Réseau de chauffage décrit dans la production de chaleur. */
  reseauId?: string;
};

export const BESOIN_DEFAUT: Record<Usage, Besoin> = {
  melange: { q: 4.3, kW: 100, te: 70, ts: 50, tch: 80, dpVar: 3, dpMax: 60 },
  modulante: { q: 4.3, kW: 100, te: 80, ts: 60, tch: 80, dpVar: 20, dpMax: 100 },
  isolement: { q: 7.7, kW: 180, te: 80, ts: 60, tch: 80, dpVar: 3, dpMax: 100 },
  terminal: { q: 0.35, kW: 4, te: 55, ts: 45, tch: 80, dpVar: 10, dpMax: 60 },
};
export const PREF_DEFAUT: Record<Usage, Preference> = {
  melange: { tension: '230', signal: '3pts', secu: false }, modulante: { tension: '24', signal: 'prop', secu: false },
  isolement: { tension: '230', signal: '2pts', secu: false }, terminal: { tension: '24', signal: 'prop', secu: false },
};

// ---------- Hydraulique ----------

export const debitDe = (kW: number, te: number, ts: number): number => (te > ts ? (kW * 0.86) / (te - ts) : 0);
export const puissanceDe = (q: number, te: number, ts: number): number => (q * (te - ts)) / 0.86;
/** Perte de charge d'une vanne ouverte, kPa. */
export const perteVanne = (v: Vanne, q: number): number => (v.kvs > 0 ? 100 * (q / v.kvs) ** 2 : v.dpmin ?? 0);
export const autorite = (v: Vanne, b: Besoin): number => { const p = perteVanne(v, b.q); return p / (p + Math.max(0.1, b.dpVar)); };
/** Kvs maxi pour une autorité d'au moins 0,5 et 3 kPa dans la vanne. */
export const kvMaxi = (b: Besoin): number => b.q / Math.sqrt(Math.max(3, b.dpVar) / 100);
const DIAMETRES = [10, 15, 20, 25, 32, 40, 50, 65, 80, 100, 125, 150, 200, 250, 300, 350, 400, 450, 500, 600];
const vitesse = (q: number, dn: number): number => q / 3600 / (Math.PI * (dn / 2000) ** 2);
/** Diamètre de tuyauterie conseillé : vitesse inférieure à 1,2 m/s (0,7 m/s jusqu'au DN 25). */
export const dnTuyau = (q: number): number => DIAMETRES.find((dn) => vitesse(q, dn) <= (dn <= 25 ? 0.7 : 1.2)) ?? 600;

// ---------- Compatibilité vanne et servomoteur ----------

/** Imprimés seulement sur le tableau de la page 131. */
const PAGE_131 = new Set(['SKD60', 'SKB60', 'SKB82.50', 'SKB82.51']);

export type Combinaison = { servo: Servo; dps: number | null; dpmax: number | null; ok: boolean; motif: string };

/** Servomoteurs compatibles d'après les tableaux du catalogue, avec contrôle de la pression et de la température. */
export function servosPour(v: Vanne, b: Besoin): Combinaison[] {
  return v.moteurs.flatMap((m) => SERVOS.filter((s) => s.serie === m.serie && !(PAGE_131.has(s.ref) && v.page !== 131)).map((servo): Combinaison => {
    const deux = v.voies === 2 && !v.vmax;
    const motif = servo.serie === 'SAX' && b.tch > 130 ? 'Limité à 130 °C'
      : m.dpmax != null && Math.max(b.dpMax, perteVanne(v, b.q)) > m.dpmax ? `Limité à ${m.dpmax} kPa en service`
        : deux && m.dps != null && b.dpMax > m.dps ? `Ne ferme pas au-delà de ${m.dps} kPa` : '';
    return { servo, dps: m.dps, dpmax: m.dpmax, ok: !motif, motif };
  }));
}

/** Meilleur servomoteur : compatible, conforme aux préférences, effort le plus faible suffisant, 30 s de préférence. */
export function meilleurServo(v: Vanne, b: Besoin, p: Preference): Combinaison | undefined {
  const note = (c: Combinaison): number => (c.ok ? 0 : 1e6) + (c.servo.tension === p.tension ? 0 : 1e5) + (c.servo.signaux.includes(p.signal) ? 0 : 5e4)
    + (Boolean(c.servo.secu) === p.secu ? 0 : p.secu ? 2e4 : 200) + FORCES[c.servo.serie].f + (c.servo.course === 30 ? 0 : 5) + (/HF|HKN|T$/.test(c.servo.ref) ? 3 : 0) + (c.servo.serie === 'RTN' ? 4e4 : 0);
  return servosPour(v, b).sort((x, y) => note(x) - note(y))[0];
}
export const respecte = (c: Combinaison, p: Preference): boolean => c.ok && c.servo.tension === p.tension && c.servo.signaux.includes(p.signal) && (!p.secu || Boolean(c.servo.secu));
const integreRespecte = (v: Vanne, p: Preference): boolean => Boolean(v.integre) && v.integre!.tension.includes(p.tension) && v.integre!.signaux.includes(p.signal) && !p.secu;

export type Proposition = { vanne: Vanne; servo?: Combinaison; dp: number; autorite: number; score: number; conforme: boolean; alertes: string[] };

export function evaluer(v: Vanne, usage: Usage, b: Besoin, p: Preference, servoId?: string): Proposition {
  const dp = perteVanne(v, b.q);
  const a = autorite(v, b);
  const servo = v.integre ? undefined : (servoId ? servosPour(v, b).find((c) => c.servo.id === servoId) : undefined) ?? meilleurServo(v, b, p);
  const tuyau = dnTuyau(b.q);
  const alertes: string[] = [];
  let score = GAMMES[usage].indexOf(v.gamme) * 0.06;
  if (v.tmax > 0 && b.tch > v.tmax) { alertes.push(`Température maxi de la vanne : ${v.tmax} °C.`); score += 50; }
  if (usage === 'melange' || usage === 'modulante') {
    const r = v.kvs / kvMaxi(b);
    if (r > 1) { score += 2 + Math.log(r) * 6; if (r > 1.03) alertes.push(`Vanne trop grande : autorité ${a.toFixed(2).replace('.', ',')}, 0,5 conseillé.`); } else score += Math.log(1 / r) * 1.6;
    if (dp > 60) alertes.push(`Perte de charge élevée : ${Math.round(dp)} kPa.`);
    if (v.dn > tuyau) score += 0.5 * Math.log2(v.dn / tuyau);
  } else if (usage === 'isolement') {
    score += Math.abs(Math.log2(v.dn / tuyau)) * 4;
    if (v.kvs < b.q / Math.sqrt(0.2)) { alertes.push(`Perte de charge élevée : ${Math.round(dp)} kPa.`); score += 2; }
    if (v.voies === 3) score += 3;
  } else {
    const lh = b.q * 1000;
    if (lh > (v.vmax ?? 0)) { alertes.push(`Débit maxi ${v.vmax} l/h.`); score += 30 * (lh / (v.vmax || 1)); } else if (lh < (v.vmin ?? 0)) { alertes.push(`Débit mini ${v.vmin} l/h.`); score += 20; } else score += Math.log((v.vmax ?? 1) / lh);
    if (v.ref.endsWith('Q') === false && v.forme === 'picv') score += 0.03;
  }
  const integre = dpIntegre(v);
  if (integre != null && b.dpMax > integre) { alertes.push(`Limitée à ${integre} kPa.`); score += 20; }
  const conforme = v.integre ? integreRespecte(v, p) : Boolean(servo && respecte(servo, p));
  if (servo && !servo.ok) { alertes.push(`${servo.servo.ref} : ${servo.motif.toLowerCase()}.`); score += 20; }
  if (!conforme) score += 6;
  if (servo) score += Math.log10(FORCES[servo.servo.serie].f) * 0.05;
  return { vanne: v, servo, dp, autorite: a, score, conforme, alertes };
}

/** Couples vanne et servomoteur classés pour le besoin. */
export function proposer(usage: Usage, b: Besoin, p: Preference, max = 4): Proposition[] {
  const tous = VANNES.filter((v) => GAMMES[usage].includes(v.gamme) && !(usage === 'melange' && v.montage === 'repartition')).map((v) => evaluer(v, usage, b, p)).sort((x, y) => x.score - y.score);
  // Une seule proposition par gamme : des solutions vraiment différentes.
  const vues = new Set<string>();
  return tous.filter((x) => !vues.has(x.vanne.gamme) && vues.add(x.vanne.gamme)).slice(0, max);
}

/** Température de départ après mélange, pour une ouverture de 0 à 1. */
export const temperatureMelange = (ouverture: number, tch: number, retour: number): number => retour + (tch - retour) * ouverture;
/** Ouverture qui donne la température de départ voulue. */
export const ouverturePour = (b: Besoin): number => (b.tch > b.ts ? Math.max(0, Math.min(1, (b.te - b.ts) / (b.tch - b.ts))) : 1);

// ---------- Produits ----------

const DOC = 'Catalogue Chauffage Collectif 2026-2027';
const CATALOGUE = new Map<string, Product>();
const memo = (id: string, creer: () => Omit<Product, 'id' | 'kind' | 'unit' | 'category'>): Product => {
  let p = CATALOGUE.get(id);
  if (!p) CATALOGUE.set(id, (p = { id, kind: 'regulation', category: 'regulation-siemens', unit: 'U', ...creer() }));
  return p;
};
const SANS_CODE = 'Aucun code article Cosmac imprimé au catalogue : la référence du fabricant est affichée.';
export const fr = (n: number, d = 1): string => n.toLocaleString('fr-FR', { maximumFractionDigits: d });

export const libelleRacc = (v: Vanne): string => (v.racc === 'bride' ? 'à brides' : v.racc === 'papillon' ? 'entre brides' : v.racc === 'papillonLug' ? 'oreilles taraudées' : `${v.filetage}"`);
export const libelleVanne = (v: Vanne): string => {
  const t = v.forme === 'picv' ? 'Vanne combinée PICV' : v.forme === 'radiateur' ? 'Vanne de radiateur PICV' : v.forme.startsWith('papillon') || v.forme === 'belimo' ? 'Vanne papillon' : `Vanne ${v.voies} voies${v.forme.startsWith('mag') ? ' magnétique' : v.forme.startsWith('sphere') ? ' à sphère' : ''}`;
  return `${t} ${v.ref} DN ${v.dn}`;
};
export const caracteristiques = (v: Vanne): string => [
  libelleRacc(v), v.forme === 'belimo' ? 'PN 6/10/16' : v.gamme === 'VFW41..U' ? 'PN 6/10/16' : `PN ${v.pn}`, v.kvs ? `kvs ${fr(v.kvs, 2)} m³/h` : `${fr(v.vmin ?? 0)} à ${fr(v.vmax ?? 0)} l/h`, v.tmax ? `${v.tmin} à ${v.tmax} °C` : '',
  v.montage === 'melange' ? 'mélange uniquement' : v.montage === 'repartition' ? 'répartition uniquement' : '', v.integre ? `commande comprise : ${v.integre.commande}` : '',
].filter(Boolean).join(' • ');

const produitVanneRegul = (v: Vanne): Product => memo(`reg-van:${v.id}`, () => ({
  manufacturer: v.marque, designation: libelleVanne(v), reference: v.ref, characteristics: caracteristiques(v), status: 'to_confirm', source: { doc: DOC, ref: `p. ${v.page}`, note: [v.note, SANS_CODE].filter(Boolean).join(' ') },
}));
export const detailServo = (s: Servo): string => [s.alim, s.commande, FORCES[s.serie].label, s.course ? `${fr(s.course)} s` : '', s.secu ? `fermeture d’urgence ${s.secu} s` : ''].filter(Boolean).join(' • ');
const produitServo = (s: Servo): Product => memo(`reg-servo:${s.ref}`, () => ({
  manufacturer: 'Siemens', designation: `${s.serie === 'RTN' ? 'Tête thermostatique' : 'Servomoteur'} ${s.ref}`, reference: s.ref, characteristics: detailServo(s), status: 'to_confirm', source: { doc: DOC, ref: `p. ${s.page}`, note: [s.note, SANS_CODE].filter(Boolean).join(' ') },
}));
const produitAppareil = (x: Appareil): Product => memo(`reg-app:${x.id}`, () => ({
  manufacturer: x.marque, designation: x.nom.includes(x.ref) || x.code ? x.nom : `${x.nom} ${x.ref}`, reference: x.code || x.ref, characteristics: `${x.code ? `Réf. fournisseur ${x.ref} • ` : ''}${x.detail}`,
  status: x.code && !x.aPreciser ? 'confirmed' : 'to_confirm', source: { doc: DOC, ref: `p. ${x.page}`, note: [x.note, x.code ? '' : SANS_CODE].filter(Boolean).join(' ') || undefined },
}));
const accessoire = (ref: string, nom: string, detail: string, page: number, note = SANS_CODE, marque = 'Siemens'): Product => memo(`reg-acc:${ref}`, () => ({
  manufacturer: marque, designation: nom, reference: ref.startsWith('!') ? 'À compléter' : ref, characteristics: detail, status: 'to_confirm', source: { doc: DOC, ref: `p. ${page}`, note },
}));

function recreer(id: string): Product | undefined {
  const v = id.startsWith('reg-van:') ? VANNE_PAR_ID.get(id.slice(8)) : undefined;
  if (v) return produitVanneRegul(v);
  const s = id.startsWith('reg-servo:') ? SERVOS.find((x) => x.ref === id.slice(10)) : undefined;
  if (s) return produitServo(s);
  const a = id.startsWith('reg-app:') ? APPAREIL_PAR_ID.get(id.slice(8)) : undefined;
  return a && produitAppareil(a);
}
export const produitRegul = (id: string): Product | undefined => CATALOGUE.get(id) ?? recreer(id) ?? produitVanne(id);

// ---------- Matériel d'un choix ----------

export type LigneRegul = { produit: Product; qte: number; note?: string; role: 'vanne' | 'servo' | 'kit' | 'appareil' };

/** Contre-brides, joints ACS rose et boulons : le perçage dépend du PN de la vanne. */
function kitBrides(v: Vanne, x: ChoixRegul): LigneRegul[] {
  const n = v.voies;
  const { dn } = v;
  const papillon = v.racc !== 'bride';
  const pn: Pn = pnEffectif(dn, papillon || v.pn >= 16 ? 'PN16' : 'PN10');
  const { type, substitut } = brideRetenue(x.bride, dn, pn);
  const item = brideItem(type, dn, pn);
  // PN 6 : perçage différent. PN 25 et 40 : seules les brides PN 10/40 du catalogue conviennent (DN 15 à 40).
  const convient = Boolean(item) && v.pn !== 6 && (v.pn <= 16 || item!.pn.endsWith('/40'));
  if (!convient) {
    const ref = `!bride-pn${v.pn}-dn${dn}`;
    return [
      { role: 'kit', qte: n, produit: accessoire(ref, `Contre-bride PN ${v.pn} DN ${dn}`, `Perçage PN ${v.pn}`, v.page, `Aucune bride PN ${v.pn} DN ${dn} au catalogue Cosmac : à demander au fournisseur.`, 'À définir'), note: `Perçage PN ${v.pn}, absent du catalogue` },
      ...(papillon ? [] : [{ role: 'kit' as const, qte: n, produit: accessoire(`!joint-pn${v.pn}-dn${dn}`, `Joint fibre ACS rose PN ${v.pn} DN ${dn}`, 'Un par bride', v.page, `Joint au diamètre PN ${v.pn} à demander au fournisseur.`, 'À définir'), note: 'Un par bride' }]),
      { role: 'kit', qte: 1, produit: accessoire(`!boulons-pn${v.pn}-dn${dn}`, `Boulonnerie PN ${v.pn} DN ${dn}`, `Pour ${n} brides`, v.page, `À définir avec les brides PN ${v.pn}.`, 'À définir'), note: `Lot pour ${n} brides` },
    ];
  }
  const out: LigneRegul[] = [{ role: 'kit', qte: n, produit: pBride(type, dn, pn), note: substitut ? 'Modèle demandé indisponible dans ce diamètre' : 'Une par raccordement' }];
  if (v.racc === 'papillon') {
    const f = fixationPapillon(type, dn, pn);
    if (f) { out.push({ role: 'kit', qte: f.nb, produit: f.tirant, note: 'Vanne papillon : aucun joint' }); if (f.ecrou) out.push({ role: 'kit', qte: f.nb * 2, produit: f.ecrou, note: '2 écrous par tirant' }); }
  } else if (v.racc === 'papillonLug') {
    const f = visPapillon(type, dn, pn);
    if (f) out.push({ role: 'kit', qte: f.nb * 2, produit: f.produit, note: 'Vanne papillon : aucun joint' });
  } else {
    out.push({ role: 'kit', qte: n, produit: pJoint(dn), note: 'Joint fibre ACS rose, un par bride' });
    const b = pBoulon(dn, pn);
    if (b) out.push({ role: 'kit', qte: (item?.trous ?? b.trous) * n, produit: b.produit, note: `${item?.trous ?? b.trous} boulons par bride` });
  }
  return out;
}

function kitRaccords(v: Vanne, matiere: 'laiton' | 'fonte'): LigneRegul[] {
  const r = RACCORDS[v.filetage];
  const choisi = r?.[matiere] ?? r?.laiton;
  if (!choisi) return [];
  const mat = r?.[matiere] ? matiere : 'laiton';
  // VMP : 4 raccords, deux lots de 2.
  const quatre = v.gamme.startsWith('VMP');
  const ref = v.voies === 3 && !quatre ? choisi[1] : choisi[0];
  return [{ role: 'kit', qte: quatre ? 2 : 1, produit: accessoire(ref, `Raccords à vis ${v.filetage}B, lot de ${v.voies === 3 && !quatre ? 3 : 2}`, `${mat === 'laiton' ? 'Laiton' : 'Fonte'} • côté tube ${choisi[2]}`, 131), note: quatre ? '4 raccords' : 'Un raccord par orifice' }];
}

export function materiel(x: ChoixRegul): LigneRegul[] {
  if (x.type === 'appareil') {
    const a = APPAREIL_PAR_ID.get(x.ref);
    return a ? [{ role: 'appareil', qte: 1, produit: produitAppareil(a) }] : [];
  }
  const v = VANNE_PAR_ID.get(x.ref);
  if (!v) return [];
  const out: LigneRegul[] = [{ role: 'vanne', qte: 1, produit: produitVanneRegul(v) }];
  const s = SERVO_PAR_ID.get(x.servo);
  if (s && !v.integre) out.push({ role: 'servo', qte: 1, produit: produitServo(s), note: `Pour ${v.ref}` });
  if (v.gamme === 'VBF21') {
    const k = v.dn <= 50 ? 'ASK32N' : 'ASK31N';
    out.push({ role: 'kit', qte: 1, produit: accessoire(k, `Kit de montage ${k}`, 'Servomoteur SAL.. sur vanne à secteur VBF21', 134), note: 'Obligatoire entre la vanne et le servomoteur' });
  }
  if (x.avecKit) out.push(...(v.racc === 'G' ? kitRaccords(v, x.matiere) : v.racc === 'Rp' || v.racc === 'radiateur' ? [] : kitBrides(v, x)));
  return out;
}

export function genererRegul(liste: ChoixRegul[]): GeneratedLine[] {
  const agg = new Map<string, GeneratedLine>();
  for (const x of liste) {
    const q = Math.max(1, Math.floor(x.qty) || 1);
    for (const l of materiel(x)) {
      const note = [x.repere, l.note].filter(Boolean).join(' : ');
      const deja = agg.get(l.produit.id);
      if (!deja) agg.set(l.produit.id, { productId: l.produit.id, qty: l.qte * q, note });
      else { deja.qty += l.qte * q; if (note && !(deja.note ?? '').split(' ; ').includes(note)) deja.note = [deja.note, note].filter(Boolean).join(' ; '); }
    }
  }
  return [...agg.values()];
}

export const nouvelId = (): string => `reg-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
export function choixVanne(p: Proposition, usage: Usage, besoin: Besoin, base: Partial<ChoixRegul> = {}): ChoixRegul {
  return {
    id: '', type: 'vanne', ref: p.vanne.id, servo: p.servo?.servo.id ?? '', qty: 1, repere: '', usage, besoin, avecKit: true, bride: 'collerette_11B1', matiere: 'laiton', reseau: usage === 'melange', ...base,
  };
}
export const choixAppareil = (ref: string, qty = 1, repere = ''): ChoixRegul => ({
  id: nouvelId(), type: 'appareil', ref, servo: '', qty, repere, usage: 'melange', besoin: BESOIN_DEFAUT.melange, avecKit: false, bride: 'collerette_11B1', matiere: 'laiton', reseau: false,
});

/** Sélection enregistrée : retire les références disparues et complète les champs manquants. */
export function lireRegul(x: unknown): ChoixRegul[] {
  if (!Array.isArray(x)) return [];
  return (x as Partial<ChoixRegul>[]).flatMap((c) => {
    if (!c || typeof c.ref !== 'string') return [];
    if (c.type === 'appareil') return APPAREIL_PAR_ID.has(c.ref) ? [{ ...choixAppareil(c.ref), ...c } as ChoixRegul] : [];
    const v = VANNE_PAR_ID.get(c.ref);
    if (!v) return [];
    const usage = c.usage ?? usageDe(v);
    const besoin = { ...BESOIN_DEFAUT[usage], ...c.besoin };
    return [{ ...choixVanne(evaluer(v, usage, besoin, PREF_DEFAUT[usage]), usage, besoin), ...c, besoin, usage, servo: typeof c.servo === 'string' && (c.servo === '' || SERVO_PAR_ID.has(c.servo)) ? c.servo : '' } as ChoixRegul];
  });
}
export const configLabelRegul = (l: ChoixRegul[]): string => `${l.length} choix de régulation`;

export function alertesRegul(liste: ChoixRegul[]): string[] {
  const out = new Set<string>();
  let sansCode = 0;
  for (const x of liste) {
    sansCode += materiel(x).filter((l) => l.produit.status === 'to_confirm').length;
    const v = x.type === 'vanne' ? VANNE_PAR_ID.get(x.ref) : undefined;
    if (!v) continue;
    const nom = `${x.repere ? `${x.repere}, ` : ''}${v.ref}`;
    for (const a of evaluer(v, x.usage, x.besoin, PREF_DEFAUT[x.usage], x.servo || undefined).alertes) out.add(`${nom} : ${a}`);
    if (!x.servo && !v.integre) out.add(`${nom} : aucun servomoteur choisi.`);
  }
  if (sansCode) out.add(`${sansCode} ligne(s) « Régulation » sans code Cosmac au catalogue : la référence du fabricant est affichée.`);
  return [...out];
}
export type { GroupeAppareil };
