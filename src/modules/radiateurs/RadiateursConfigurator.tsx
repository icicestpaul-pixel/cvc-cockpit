import { useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import {
  FORMES, MARQUES, NIVEAUX, OFFRE, RADIATEUR_DEFAUT, ROBINETTERIE, SUPPORTS,
  coefPuissance, compatDe, fabricantDe, fixationActive, fixationsRadiateur, kit, kitFixation, kitOptions, normaliser, optionsRadiateur, puissanceTotale, raccordementsTaille,
  tetesDe,
  type CatalogueRadiateurs, type ChoixRadiateur, type DiametreRob, type Fabricant, type FixationRadiateur, type Forme, type Marque,
  type Modele, type ModeRobinet, type Raccordement, type SupportRadiateur, type Taille,
} from './regles';
import { MarqueLogo } from '../../MarqueLogo';
import { COLLECTIONS_BRUGMAN, ORDRE_BRUGMAN, estVertical, type CollectionBrugman } from './brugman';
import RadiateurVue3D from './RadiateurVue3D';
import type { Params3D, VueCamera } from './radiateur3d';
import './radiateurs.css';

type Props = {
  fab: Fabricant;
  /** Radiateur à ouvrir tout de suite, venu de la liste d'une autre marque. */
  initial?: ChoixRadiateur;
  onMarque: () => void;
  /** Modifier ou reprendre un radiateur d'une autre marque. */
  onAutreMarque: (r: ChoixRadiateur, fab: Fabricant) => void;
  cat: CatalogueRadiateurs;
  liste: ChoixRadiateur[];
  /** codes : références touchées, dont la quantité revient au calcul automatique. */
  onChange: (liste: ChoixRadiateur[], codes: string[]) => void;
  onHome: () => void;
  onDemande: () => void;
  onDevis: () => void;
};

type Entree = { k: Taille; m: Modele };
type UI = {
  mode: 'W' | 'PIECE';
  w: string; surf: string; plaf: string; iso: string;
  gamme: 'ALL' | 'reggane' | 'lamella' | CollectionBrugman;
  /** Modèle Brugman retenu dans la collection, vide pour tous. */
  sous: string;
  /** Raccordement Brugman choisi à la main, vide pour celui du modèle. */
  racc: Raccordement | '';
  manuel: boolean;
  lmax: string; hmax: string; pmax: string; ent: string;
  cotes: boolean;
  vue: { v: VueCamera; n: number };
};
const UI_DEPART: UI = {
  mode: 'W', w: '', surf: '20', plaf: '2.5', iso: '40',
  gamme: 'ALL', sous: '', racc: '', manuel: false,
  lmax: '', hmax: '', pmax: '', ent: '',
  cotes: true, vue: { v: 'FACE', n: 0 },
};

const fr = (n: number, d = 0): string => (Number.isFinite(n) ? n.toLocaleString('fr-FR', { maximumFractionDigits: d }) : '—');
const num = (s: string): number => parseFloat(String(s).replace(',', '.')) || 0;
const EP_PANNEAU: Record<string, number> = { '10': 61, '11': 61, '21': 80, '22': 105, '32': 105, '33': 166 };
const PANNEAUX: Record<string, number> = { '10': 1, '11': 1, '20': 2, '21': 2, '22': 2, '30': 3, '32': 3, '33': 3 };
const AILETTES: Record<string, number> = { '10': 0, '20': 0, '30': 0, '11': 1, '21': 1, '22': 2, '33': 3 };
const moyenne = (t: string | undefined): number => { const v = (t ?? '').split(' à ').map(num); return v.reduce((a, b) => a + b, 0) / v.length; };
/** Brouillon de départ : un Compact 4 type 22 avec ses consoles. */
const DEPART_BRUGMAN: ChoixRadiateur = { ...RADIATEUR_DEFAUT, modele: 'Brugman Compact 4', code: 'brug-c4-22-600-1000', fixation: 'R_BRUG' };
/** Nom court d'un raccordement Brugman. */
const nomRaccordement = (c: Raccordement, m: Modele): string =>
  c === 'E' ? (m.fiche?.sortie === 'droite' ? 'En bas à droite, 3/4"' : 'En bas au centre, 3/4"')
    : c === 'L' ? (estVertical(m) ? 'Extrémités, 1/2"' : 'Latéral, 1/2"')
      : c === 'C' ? 'En bas au centre, 1/2"' : 'En bas au centre, 3/4"';
const REGIMES: [number, number][] = [[75, 65], [70, 50], [55, 45], [45, 35]];
const MARQUES_UI: [Marque, string][] = [['G', 'Giacomini'], ['D', 'Danfoss'], ['O', 'Oventrop'], ['C', 'Comap']];
const DIA: DiametreRob[] = ['3/8', '1/2', '3/4'];
const RALS: [string, string][] = [['', 'Blanc RAL 9016 (standard)'], ['RAL 7016', 'RAL 7016 anthracite'], ['RAL 9005', 'RAL 9005 noir'], ['AUTRE', 'Autre RAL']];
const REGIME_DE: Record<string, ChoixRadiateur['regime']> = { '75/65': '75', '55/45': '55', '45/35': '45' };

const genreDe = (m: Modele): 'panneau' | 'lamella' => (m.gamme === 'lamella' ? 'lamella' : 'panneau');
const epDe = (m: Modele, k: Taille): number =>
  k.profondeur || (genreDe(m) === 'lamella' ? Number(/ép\. (65|95|120) mm/.exec(m.nom)?.[1]) || 95 : EP_PANNEAU[k.type] ?? 100);
const elementsDe = (k: Taille): number => k.elements || Math.max(6, Math.round((k.l - 4) / 30));
const entraxeDe = (m: Modele, k: Taille): number => (estVertical(m) ? 50 : genreDe(m) === 'panneau' ? k.h - 54 : Math.max(100, k.h - 97));
const panneauxDe = (k: Taille): number => PANNEAUX[k.type] ?? 1;
const penteDe = (k: Taille): number => k.n || 1.3;
const puissanceA = (k: Taille, dt: number): number => (k.p75 ? k.p75 * Math.pow(dt / 50, penteDe(k)) : 0);

/** ΔT arithmétique, ou logarithmique quand (Ts-ti)/(Te-ti) < 0,7 (règle p. 442 du catalogue). */
function deltaT(te: number, ts: number, ti: number): { dt: number; log: boolean } | null {
  if (!(te > ts) || !(ts > ti)) return null;
  const r = (ts - ti) / (te - ti);
  return r < 0.7 ? { dt: (te - ts) / Math.log(1 / r), log: true } : { dt: (te + ts) / 2 - ti, log: false };
}

type Prop = {
  code: string; m: Modele; k: Taille; genre: 'panneau' | 'lamella';
  p: number; ep: number; elements: number;
  marge: number; note: number; court?: boolean; fin?: boolean;
};

type Index = {
  /** Tailles Brugman par nom de modèle. */
  brug: Map<string, Entree[]>;
  regTypes: string[];
  regH: (type: string) => number[];
  regL: (type: string, h: number) => Entree[];
  regTrouver: (type: string, h: number, l: number) => Entree | undefined;
  lamEps: number[];
  lamH: (ep: number) => number[];
  lamEl: (ep: number, h: number) => Entree[];
  lamTrouver: (ep: number, h: number, elements: number) => Entree | undefined;
};

function construireIndex(cat: CatalogueRadiateurs): Index {
  const reg: Entree[] = [];
  const lam: Entree[] = [];
  const brug = new Map<string, Entree[]>();
  for (const { k, m } of cat.tailles.values()) {
    if (m.fab === 'Brugman') { const t = brug.get(m.nom); if (t) t.push({ k, m }); else brug.set(m.nom, [{ k, m }]); } else if (m.gamme === 'reggane') reg.push({ k, m });
    else if (m.gamme === 'lamella') lam.push({ k, m });
  }
  const tri = (a: Entree, b: Entree): number => a.k.h - b.k.h || a.k.l - b.k.l;
  reg.sort(tri);
  lam.sort((a, b) => epDe(a.m, a.k) - epDe(b.m, b.k) || a.k.h - b.k.h || elementsDe(a.k) - elementsDe(b.k));
  const uniq = (v: number[]): number[] => [...new Set(v)].sort((a, b) => a - b);
  const regTypes = uniq(reg.map((e) => Number(e.k.type)).filter((n) => Number.isFinite(n))).map(String);
  return {
    brug,
    regTypes,
    regH: (type) => uniq(reg.filter((e) => e.k.type === type).map((e) => e.k.h)),
    regL: (type, h) => reg.filter((e) => e.k.type === type && e.k.h === h).sort((a, b) => a.k.l - b.k.l),
    regTrouver: (type, h, l) => reg.find((e) => e.k.type === type && e.k.h === h && e.k.l === l),
    lamEps: uniq(lam.map((e) => epDe(e.m, e.k))),
    lamH: (ep) => uniq(lam.filter((e) => epDe(e.m, e.k) === ep).map((e) => e.k.h)),
    lamEl: (ep, h) => lam.filter((e) => epDe(e.m, e.k) === ep && e.k.h === h).sort((a, b) => elementsDe(a.k) - elementsDe(b.k)),
    lamTrouver: (ep, h, elements) => lam.find((e) => epDe(e.m, e.k) === ep && e.k.h === h && elementsDe(e.k) === elements),
  };
}

const classeBouton = (on: boolean): string => `radx-pill ${on ? 'radx-pill-on' : ''}`;

function Carte({ titre, children, droite }: { titre: string; children: ReactNode; droite?: ReactNode }): JSX.Element {
  return (
    <section className="radx-card">
      <div className="radx-card-head">
        <span className="radx-card-titre">{titre}</span>
        {droite}
      </div>
      {children}
    </section>
  );
}

function roleDe(code: string, codeRad: string): string {
  if (code === codeRad) return 'Radiateur';
  const role = ROBINETTERIE[code]?.role;
  switch (role) {
    case 'tete': return 'Tête thermostatique';
    case 'corps': return 'Robinet départ';
    case 'kit':
    case 'kit+': return 'Ensemble robinetterie';
    case 'module': return 'Module thermostatique';
    case 'retour': return 'Robinet retour';
    case 'raccord': return 'Raccord de tube';
    case 'bouchon': return 'Bouchon';
    default: return 'Accessoire';
  }
}

export default function RadiateursConfigurator({ fab, initial, onMarque, onAutreMarque, cat, liste, onChange, onHome, onDemande, onDevis }: Props): JSX.Element {
  const brugman = fab === 'Brugman';
  const [brouillon, setBrouillon] = useState<ChoixRadiateur>(() => normaliser(initial ?? (brugman ? DEPART_BRUGMAN : RADIATEUR_DEFAUT), cat));
  const [ui, setUi] = useState<UI>({ ...UI_DEPART, manuel: Boolean(initial), racc: initial?.c ?? '' });
  const [erreur3D, setErreur3D] = useState<string | null>(null);
  const index = useMemo(() => construireIndex(cat), [cat]);

  const r0 = normaliser(brouillon, cat);
  const te = r0.te ?? 75, ts = r0.ts ?? 65, ti = r0.ti ?? 20;
  const T = deltaT(te, ts, ti);
  const dt = T ? T.dt : 50;
  const total = ui.mode === 'W' ? num(ui.w) : Math.round((num(ui.surf) * num(ui.plaf) * num(ui.iso)) / 10) * 10;
  const qty = Math.max(1, Math.round(r0.qty || 1));
  const un = total / qty;
  const lim = { L: num(ui.lmax), H: num(ui.hmax), ep: num(ui.pmax), ent: num(ui.ent) };

  const propositions = useMemo<Prop[]>(() => {
    if (!total || !T) return [];
    const best = new Map<string, Prop>();
    const parHauteur = new Map<string, Prop>();
    for (const { k, m } of cat.tailles.values()) {
      if (fabricantDe(m) !== fab) continue;
      const genre = genreDe(m);
      if (genre !== 'panneau' && genre !== 'lamella') continue;
      if (brugman && ((ui.gamme !== 'ALL' && m.gamme !== ui.gamme) || (ui.sous && m.nom !== ui.sous))) continue;
      if (ui.gamme === 'reggane' && genre !== 'panneau') continue;
      if (ui.gamme === 'lamella' && genre !== 'lamella') continue;
      if (!brugman && genre === 'panneau' && m.gamme !== 'reggane') continue;
      const p50 = k.p75;
      const p = puissanceA(k, dt) * coefPuissance(r0, m);
      if (!p50 || p < un) continue;
      const ep = epDe(m, k), ent = entraxeDe(m, k);
      const reelH = genre === 'lamella' ? k.h - 3 : k.h;
      if ((lim.L && k.l > lim.L) || (lim.H && reelH > lim.H) || (lim.ep && ep > lim.ep)) continue;
      if (lim.ent && (estVertical(m) || Math.abs(ent - lim.ent) > 5)) continue;
      const marge = (p / un - 1) * 100;
      const note = marge + (k.kg ?? 15) * 0.25;
      const clef = brugman ? (ui.sous ? k.type : m.nom) : genre === 'panneau' ? `R${k.type}` : `L${ep}`;
      const prop: Prop = {
        code: k.code, m, k, genre, p, ep, elements: elementsDe(k), marge, note,
      };
      const b = best.get(clef);
      if (!b || note < b.note) best.set(clef, prop);
      const ch = `${clef}-${k.h}`;
      const bh = parHauteur.get(ch);
      if (!bh || note < bh.note) parHauteur.set(ch, prop);
    }
    const parCollection = new Map<string, number>();
    const res = [...best.values()].sort((a, b) => a.note - b.note).filter((x) => {
      // Toutes collections : deux modèles au plus par collection Brugman, pour comparer sans noyer.
      if (!brugman || ui.gamme !== 'ALL') return true;
      const n = (parCollection.get(x.m.gamme) ?? 0) + 1;
      parCollection.set(x.m.gamme, n);
      return n <= 2;
    });
    if (res.length < 4) {
      for (const x of [...parHauteur.values()].sort((a, b) => a.note - b.note)) {
        if (res.length >= 4) break;
        if (!res.some((y) => y.code === x.code)) res.push(x);
      }
    }
    if (res.length) {
      const minEp = res.reduce((a, b) => (b.ep < a.ep ? b : a));
      const minL = res.reduce((a, b) => (b.k.l < a.k.l ? b : a));
      if (minEp !== minL) {
        minEp.fin = true;
        minL.court = true;
      }
    }
    return res.sort((a, b) => a.note - b.note);
  }, [cat, fab, ui.gamme, ui.sous, r0.opts?.haut, total, un, dt, T, lim.L, lim.H, lim.ep, lim.ent]);

  // Sélection automatique tant que l'utilisateur n'a pas choisi un modèle à la main.
  const conseil = !ui.manuel && propositions.length ? propositions[0] : null;
  const base: ChoixRadiateur = {
    ...r0,
    ...(conseil ? { code: conseil.code, modele: conseil.m.nom } : {}),
    // Brugman : raccordement d'origine du modèle tant que l'utilisateur n'en a pas choisi un autre.
    c: brugman ? ui.racc : r0.c,
  };
  const r = normaliser(base, cat);
  const entree = cat.tailles.get(r.code);
  if (!entree) {
    return (
      <div className="radx">
        <div className="radx-barre"><button type="button" className="radx-btn radx-btn-gris" onClick={onMarque}>← Marques</button></div>
        <div className="radx-card"><p className="radx-discret">Radiateurs {fab} absents de la base.</p></div>
      </div>
    );
  }
  const { k, m } = entree;
  const genre = genreDe(m);
  const ep = epDe(m, k), ent = entraxeDe(m, k);
  const elements = elementsDe(k);
  const coef = coefPuissance(r, m);
  const vertical = estVertical(m);
  const p = (T ? puissanceA(k, dt) : puissanceA(k, 50)) * coef;
  const p50 = k.p75 * coef;
  const couvre = T ? p >= un : true;
  const enCours = r.id !== '' && liste.some((e) => e.id === r.id);
  const nomProduit = (code: string): string => cat.produits.get(code)?.designation ?? code;
  const refProduit = (code: string): string => cat.produits.get(code)?.reference ?? '';
  const maj = (patch: Partial<ChoixRadiateur>): void => setBrouillon(normaliser({ ...r, ...patch }, cat));

  // ---- Besoin ----
  const setBesoin = (patch: Partial<UI>): void => setUi((u) => ({ ...u, ...patch }));
  const regime = (a2: number, b2: number): void => {
    maj({ te: a2, ts: b2, ti, regime: REGIME_DE[`${a2}/${b2}`] ?? '75' });
  };
  const setTemp = (patch: { te?: number; ts?: number; ti?: number }): void => {
    const nte = patch.te ?? te, nts = patch.ts ?? ts, nti = patch.ti ?? ti;
    maj({ te: nte, ts: nts, ti: nti, regime: REGIME_DE[`${nte}/${nts}`] ?? '75' });
  };
  const stepQty = (d: number): void => maj({ qty: Math.max(1, Math.min(999, qty + d)) });

  // ---- Ajuster le modèle ----
  const choisirAuto = (e: Entree | undefined, manuel = true): void => {
    if (!e) return;
    setUi((u) => ({ ...u, manuel }));
    setBrouillon(normaliser({ ...r, code: e.k.code, modele: e.m.nom, c: brugman ? ui.racc : r.c }, cat));
  };
  const couvrante = (listeE: Entree[]): Entree | undefined => {
    if (!listeE.length) return undefined;
    if (!total || !T) return listeE.reduce((a, b) => (Math.abs(b.k.l - k.l) < Math.abs(a.k.l - k.l) ? b : a));
    return listeE.find((e) => puissanceA(e.k, dt) * coefPuissance(r0, e.m) >= un) ?? listeE[listeE.length - 1];
  };
  const ajusterReg = (type: string, h: number, l?: number): void => {
    const ls = index.regL(type, h);
    if (!ls.length) return;
    choisirAuto(l !== undefined ? ls.find((e) => e.k.l === l) ?? ls[0] : couvrante(ls));
  };
  const ajusterLam = (epC: number, h: number, el?: number): void => {
    const ls = index.lamEl(epC, h);
    if (!ls.length) return;
    choisirAuto(el !== undefined ? ls.find((e) => elementsDe(e.k) === el) ?? ls[0] : couvrante(ls));
  };
  // Brugman : même modèle, type et hauteur les plus proches, longueur qui couvre le besoin.
  const proche = (v: number[], x: number): number => v.reduce((a, b) => (Math.abs(b - x) < Math.abs(a - x) ? b : a), v[0]);
  const ajusterBrug = (nom: string, type: string, h: number): void => {
    const du = index.brug.get(nom) ?? [];
    if (!du.length) return;
    const ty = du.some((e) => e.k.type === type) ? type : du.some((e) => e.k.type === '22') ? '22' : du[du.length - 1].k.type;
    const ht = proche([...new Set(du.filter((e) => e.k.type === ty).map((e) => e.k.h))], h);
    choisirAuto(couvrante(du.filter((e) => e.k.type === ty && e.k.h === ht)));
  };
  const choisirCollection = (g: UI['gamme']): void => {
    if (g !== 'ALL' && m.gamme !== g) {
      const nom = ORDRE_BRUGMAN.map((x) => `Brugman ${x}`).find((x) => index.brug.get(x)?.[0].m.gamme === g);
      if (nom) ajusterBrug(nom, k.type, k.h);
    }
    setUi((u) => ({ ...u, gamme: g, sous: '', manuel: false }));
  };
  const choisirSous = (nom: string): void => {
    if (nom && nom !== m.nom) ajusterBrug(nom, k.type, k.h);
    setUi((u) => ({ ...u, sous: nom, manuel: false }));
  };
  const basculerGamme = (g: 'reggane' | 'lamella'): void => {
    if (g === genre) return;
    if (g === 'reggane') {
      const type = index.regTypes.includes(k.type) ? k.type : '22';
      const hs = index.regH(type);
      const hh = hs.reduce((a, b) => (Math.abs(b - k.h) < Math.abs(a - k.h) ? b : a), hs[0] ?? 600);
      ajusterReg(type, hh);
    } else {
      const eps = index.lamEps;
      const epC = eps.reduce((a, b) => (Math.abs(b - 95) < Math.abs(a - 95) ? b : a), eps[0] ?? 95);
      const hs = index.lamH(epC);
      const hh = hs.reduce((a, b) => (Math.abs(b - k.h) < Math.abs(a - k.h) ? b : a), hs[0] ?? 600);
      ajusterLam(epC, hh);
    }
  };

  // ---- Fixation ----
  const fixes = fixationsRadiateur(r, cat);
  const support = r.support ?? 'MUR';
  const fixesDispo = fixes.filter((f) => f.supports.includes(support));
  const fixActive = fixationActive(r, cat);

  // ---- Robinetterie ----
  const robMode: ModeRobinet = r.robMode ?? 'NON';
  const dia: DiametreRob = r.dia ?? '1/2';
  const marque = r.marque;
  const o = marque && r.c ? OFFRE[r.c]?.[marque] : undefined;
  const corpsDispo = o ? o[r.forme] ?? o.e ?? [] : [];
  const corpsChoisi = corpsDispo.includes(r.corps) ? r.corps : (corpsDispo[0] ?? '');
  const tetes = tetesDe({ ...r, corps: corpsChoisi });
  const verdict = marque && r.c ? compatDe(r.c, marque, fab) : undefined;
  const changerMarque = (b: Marque): void => maj({ marque: b, corps: '', tete: '', robMode: robMode === 'NON' ? 'TH' : robMode });
  const changerModeRob = (mode: ModeRobinet): void => {
    if (mode === 'NON') maj({ robMode: 'NON' });
    else maj({ robMode: mode, marque: marque || 'G', corps: '', tete: mode === 'MAN' ? '-' : '' });
  };
  const changerForme = (f: Forme): void => maj({ forme: f, corps: '', tete: '' });

  // ---- Options ----
  const optsDispo = optionsRadiateur(r, cat);
  const ral = r.ral ?? '';
  const opter = (cle: string, v: boolean): void => maj({ opts: { ...(r.opts ?? {}), [cle]: v } });

  // ---- Pack (aperçu pour un radiateur, quantités modifiables) ----
  type LignePack = { role: string; code: string; label: string; qty: number; auto: number };
  const packMods = r.pack ?? {};
  const autoPack = new Map<string, LignePack>();
  const ajouterPack = (role: string, code: string, n: number, lot: number): void => {
    const q = Math.ceil(n / lot) * qty;
    const e = autoPack.get(code);
    if (e) e.auto += q;
    else autoPack.set(code, { role, code, label: nomProduit(code), qty: q, auto: q });
  };
  for (const x of kit(r, cat)) ajouterPack(roleDe(x.code, r.code), x.code, x.n, x.lot);
  for (const x of kitFixation(r, cat)) ajouterPack('Fixation', x.code, x.n, x.lot);
  for (const x of kitOptions(r, cat)) ajouterPack(x.code === 'fini-6903121' ? 'Adaptation' : 'Option', x.code, x.n, x.lot);
  const lignesPack: LignePack[] = [];
  const lignesRetirees: LignePack[] = [];
  for (const l of autoPack.values()) {
    const mod = packMods[l.code];
    l.qty = mod !== undefined ? Math.max(0, Math.round(mod)) : l.auto;
    if (l.qty > 0) lignesPack.push(l);
    else lignesRetirees.push(l);
  }
  const nbPieces = lignesPack.reduce((a, b) => a + b.qty, 0);
  const setQtyPack = (code: string, q: number): void => maj({ pack: { ...packMods, [code]: Math.max(0, Math.round(q)) } });
  const remettrePack = (code: string): void => {
    const p = { ...packMods };
    delete p[code];
    maj({ pack: Object.keys(p).length ? p : undefined });
  };

  const valider = (): void => {
    const e: ChoixRadiateur = { ...r, id: enCours ? r.id : `r${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}` };
    const ancien = liste.find((x) => x.id === r.id);
    const pieces = (z: ChoixRadiateur): string[] => [
      ...kit(z, cat), ...kitFixation(z, cat), ...kitOptions(z, cat),
    ].map((x) => x.code);
    const codes = [...pieces(e), ...(ancien ? pieces(ancien) : [])];
    onChange(enCours ? liste.map((x) => (x.id === r.id ? e : x)) : [...liste, e], codes);
    setUi((u) => ({ ...u, manuel: false }));
    setBrouillon(normaliser({ ...r, id: '', piece: '', opts: {}, pack: undefined }, cat));
  };

  // ---- 3D ----
  const raccords = raccordementsTaille(m, k);
  const params3D: Params3D = {
    genre,
    L: k.l,
    H: k.h,
    ep,
    panneaux: panneauxDe(k),
    elements,
    ral,
    rob: { mode: robMode, dia, forme: r.forme },
    support,
    fixId: fixActive ? fixActive.id : null,
    nFix: fixActive && fixActive.pieces.length ? fixActive.pieces[0][1] : undefined,
    cotes: ui.cotes,
    detail: m.fiche ? {
      facade: m.fiche.facade, habillage: m.fiche.habillage, ailettes: AILETTES[k.type] ?? 1, vertical,
      ecart: moyenne(k.saillie) - ep, axe: moyenne(k.axe),
      sortie: r.c === 'L' ? (vertical ? 'COINS' : 'LAT') : 'BAS',
      centre: m.fiche.sortie === 'centre', haut: vertical && Boolean(r.opts?.haut),
      insert: r.c === 'E', teteBas: r.c === 'C',
    } : undefined,
  };

  const changerVue = (v: VueCamera): void => setUi((u) => ({ ...u, vue: { v, n: u.vue.n + 1 } }));
  const titre3D = `${qty > 1 ? `${qty}× ` : ''}${brugman ? '' : 'Finimetal '}${m.nom}`;
  const marge = total ? Math.round((p / un - 1) * 100) : null;
  const debit = T && te > ts ? p / (1.163 * (te - ts)) : 0;
  const ralTxt = r.ralTxt ?? '';
  const coul = ral === 'AUTRE' ? (ralTxt.trim() ? `RAL ${ralTxt.trim()}` : '') : ral;
  const hauteLam = index.lamH(ep);
  const elList = index.lamEl(ep, k.h);
  const iEl = elList.findIndex((e) => e.k.code === r.code);
  const typeActuel = k.type;
  const hReg = index.regH(typeActuel);
  const lReg = index.regL(typeActuel, k.h);
  const barre = (t: string, d: number): JSX.Element => {
    const w = p50 * Math.pow(d / 50, penteDe(k));
    const on = Math.abs(d - dt) < 0.05;
    return (
      <div className="radx-barre-ligne" key={t}>
        <span className={`radx-mono radx-barre-lab ${on ? 'radx-orange' : ''}`}>{t}</span>
        <span className="radx-barre-fond"><span className="radx-barre-remplir" style={{ width: `${Math.min(100, (w / p50) * 100)}%`, background: on ? '#c2410c' : '#fed7aa' }} /></span>
        <span className="radx-mono radx-barre-val">{fr(Math.round(w))} W</span>
      </div>
    );
  };

  return (
    <div className="radx">
      {/* Barre de marque et de gamme */}
      <div className="radx-barre">
        <button type="button" className="radx-btn radx-btn-gris" onClick={onMarque}>← Changer de marque</button>
        <div className="radx-marque">
          <span className="radx-marque-lab">Marque</span>
          <MarqueLogo marque={fab} className="radx-marque-logo" />
        </div>
        {brugman ? (
          <div className="radx-gammes radx-gammes-4">
            {([['ALL', 'Toutes', 'Le configurateur compare'], ...COLLECTIONS_BRUGMAN] as [UI['gamme'], string, string][]).map(([v, t, s]) => (
              <button key={v} type="button" aria-pressed={ui.gamme === v} className={`radx-gamme ${ui.gamme === v ? 'radx-gamme-on' : ''}`} onClick={() => choisirCollection(v)}>
                <span className="radx-gamme-t">{t}</span>
                <span className="radx-gamme-s">{s}</span>
              </button>
            ))}
          </div>
        ) : (
        <div className="radx-gammes">
          {([
            ['ALL', 'Toutes les gammes', 'Le configurateur choisit'],
            ['reggane', 'Reggane 3010 Compact', 'Panneau acier • 10 bar'],
            ['lamella', 'Lamella', 'Plissé, à l’élément • 4 bar'],
          ] as ['ALL' | 'reggane' | 'lamella', string, string][]).map(([v, t, s]) => (
            <button key={v} type="button" aria-pressed={ui.gamme === v} className={`radx-gamme ${ui.gamme === v ? 'radx-gamme-on' : ''}`} onClick={() => { if (v !== 'ALL' && v !== genre) basculerGamme(v); setUi((u) => ({ ...u, gamme: v, manuel: false })); }}>
              <span className="radx-gamme-t">{t}</span>
              <span className="radx-gamme-s">{s}</span>
            </button>
          ))}
        </div>
        )}
        {brugman && ui.gamme !== 'ALL' && (
          <div className="radx-modeles">
            <span className="radx-lab radx-lab-0">Modèle</span>
            <button type="button" aria-pressed={!ui.sous} className={classeBouton(!ui.sous)} onClick={() => choisirSous('')}>Tous les modèles</button>
            {ORDRE_BRUGMAN.map((x) => `Brugman ${x}`).filter((x) => index.brug.get(x)?.[0].m.gamme === ui.gamme).map((x) => (
              <button key={x} type="button" aria-pressed={ui.sous === x} className={classeBouton(ui.sous === x)} title={index.brug.get(x)?.[0].m.fiche?.resume} onClick={() => choisirSous(x)}>{x.replace('Brugman ', '')}</button>
            ))}
          </div>
        )}
      </div>

      <div className="radx-grille">
        {/* ---------------- Colonne gauche : étapes 1 à 6 ---------------- */}
        <div className="radx-col">
          <Carte titre="1. Votre besoin" droite={<span className="radx-badge radx-badge-noir radx-mono">{total ? (qty > 1 ? `${qty} × ${fr(un)} W` : `${fr(total)} W`) : 'À saisir'}</span>}>
            <div className="radx-deux">
              <button type="button" aria-pressed={ui.mode === 'W'} className={`${classeBouton(ui.mode === 'W')} radx-large`} onClick={() => setBesoin({ mode: 'W' })}>Je connais la puissance</button>
              <button type="button" aria-pressed={ui.mode === 'PIECE'} className={`${classeBouton(ui.mode === 'PIECE')} radx-large`} onClick={() => setBesoin({ mode: 'PIECE' })}>Estimer selon la pièce</button>
            </div>
            {ui.mode === 'W' ? (
              <label className="radx-champ">
                <span>Puissance à fournir (W)</span>
                <input type="number" min={0} step={50} value={ui.w} onChange={(e) => setBesoin({ w: e.target.value })} className="radx-input radx-input-gros radx-mono" placeholder="ex : 1200" />
              </label>
            ) : (
              <>
                <div className="radx-trois">
                  <label className="radx-champ"><span>Surface (m²)</span><input type="number" min={1} value={ui.surf} onChange={(e) => setBesoin({ surf: e.target.value })} className="radx-input radx-mono" /></label>
                  <label className="radx-champ"><span>Plafond (m)</span><input type="number" min={1} step={0.1} value={ui.plaf} onChange={(e) => setBesoin({ plaf: e.target.value })} className="radx-input radx-mono" /></label>
                  <label className="radx-champ"><span>Isolation</span>
                    <select value={ui.iso} onChange={(e) => setBesoin({ iso: e.target.value })} className="radx-input">
                      <option value="30">Bonne</option><option value="40">Moyenne</option><option value="55">Faible</option>
                    </select>
                  </label>
                </div>
                <p className="radx-alerte radx-alerte-jaune">Estimation : {fr(num(ui.surf) * num(ui.plaf), 1)} m³ × {num(ui.iso)} W/m³ = {fr(total)} W. Repère rapide, ne remplace pas un calcul de déperditions.</p>
              </>
            )}
            <div>
              <span className="radx-lab">Régime d’eau (départ / retour)</span>
              <div className="radx-quatre">
                {REGIMES.map(([a2, b2]) => (
                  <button key={a2} type="button" aria-pressed={te === a2 && ts === b2} className={`${classeBouton(te === a2 && ts === b2)} radx-mono`} onClick={() => regime(a2, b2)}>{a2}/{b2}</button>
                ))}
              </div>
              <div className="radx-trois radx-mt">
                <label className="radx-champ"><span>Départ °C</span><input type="number" value={te} onChange={(e) => setTemp({ te: num(e.target.value) })} className="radx-input radx-mono" /></label>
                <label className="radx-champ"><span>Retour °C</span><input type="number" value={ts} onChange={(e) => setTemp({ ts: num(e.target.value) })} className="radx-input radx-mono" /></label>
                <label className="radx-champ"><span>Pièce °C</span><input type="number" value={ti} onChange={(e) => setTemp({ ti: num(e.target.value) })} className="radx-input radx-mono" /></label>
              </div>
            </div>
            <div className="radx-rangee radx-rangee-cadre">
              <span className="radx-lab radx-lab-0">Répartir sur combien de radiateurs ?</span>
              <div className="radx-compteur">
                <button type="button" aria-label="Retirer un radiateur" className="radx-pas" onClick={() => stepQty(-1)}>−</button>
                <input type="number" min={1} value={qty} onChange={(e) => maj({ qty: Math.max(1, Math.round(num(e.target.value) || 1)) })} className="radx-qty radx-mono" />
                <button type="button" aria-label="Ajouter un radiateur" className="radx-pas radx-pas-noir" onClick={() => stepQty(1)}>+</button>
              </div>
            </div>
          </Carte>

          <Carte titre="2. Place disponible" droite={<span className="radx-discret">Facultatif</span>}>
            <div className="radx-trois">
              <label className="radx-champ"><span>Longueur maxi (mm)</span><input type="number" value={ui.lmax} onChange={(e) => setBesoin({ lmax: e.target.value })} placeholder="ex : 1200" className="radx-input radx-mono" /></label>
              <label className="radx-champ"><span>Hauteur maxi (mm)</span><input type="number" value={ui.hmax} onChange={(e) => setBesoin({ hmax: e.target.value })} placeholder="ex : 600" className="radx-input radx-mono" /></label>
              <label className="radx-champ"><span>Épaisseur maxi (mm)</span><input type="number" value={ui.pmax} onChange={(e) => setBesoin({ pmax: e.target.value })} placeholder="ex : 110" className="radx-input radx-mono" /></label>
            </div>
            <label className="radx-champ">
              <span>Remplacement : entraxe vertical existant (mm)</span>
              <input type="number" value={ui.ent} onChange={(e) => setBesoin({ ent: e.target.value })} placeholder="ex : 546, à laisser vide en neuf" className="radx-input radx-mono" />
            </label>
            <p className="radx-discret">Ne garde que les modèles qui tombent sur vos tuyaux (tolérance ± 5 mm).</p>
          </Carte>

          <Carte
            titre="3. Ajuster le modèle"
            droite={<button type="button" className={`radx-auto ${ui.manuel ? 'radx-auto-main' : 'radx-auto-ok'}`} onClick={() => setUi((u) => ({ ...u, manuel: false }))}>{ui.manuel ? 'Revenir au conseil' : 'Conseil automatique'}</button>}
          >
            {brugman ? (() => {
              const du = index.brug.get(m.nom) ?? [];
              const types = [...new Set(du.map((e) => e.k.type))];
              const hauteurs = [...new Set(du.filter((e) => e.k.type === k.type).map((e) => e.k.h))].sort((a, b) => a - b);
              const longueurs = du.filter((e) => e.k.type === k.type && e.k.h === k.h);
              return (
                <>
                  <label className="radx-champ">
                    <span>Modèle</span>
                    <select value={m.nom} onChange={(e) => ajusterBrug(e.target.value, k.type, k.h)} className="radx-input">
                      {COLLECTIONS_BRUGMAN.map(([c, t]) => (
                        <optgroup key={c} label={t}>
                          {ORDRE_BRUGMAN.map((x) => `Brugman ${x}`).filter((x) => index.brug.get(x)?.[0].m.gamme === c).map((x) => (
                            <option key={x} value={x}>{x.replace('Brugman ', '')} : {index.brug.get(x)?.[0].m.fiche?.resume}</option>
                          ))}
                        </optgroup>
                      ))}
                    </select>
                  </label>
                  <div>
                    <span className="radx-lab">Type (panneaux / ailettes)</span>
                    <div className="radx-pills">
                      {types.map((ty) => <button key={ty} type="button" aria-pressed={k.type === ty} className={`${classeBouton(k.type === ty)} radx-mono`} onClick={() => ajusterBrug(m.nom, ty, k.h)}>{ty}</button>)}
                    </div>
                  </div>
                  <div>
                    <span className="radx-lab">Hauteur (mm)</span>
                    <div className="radx-pills">
                      {hauteurs.map((h) => <button key={h} type="button" aria-pressed={k.h === h} className={`${classeBouton(k.h === h)} radx-mono`} onClick={() => ajusterBrug(m.nom, k.type, h)}>{h}</button>)}
                    </div>
                  </div>
                  <div>
                    <span className="radx-lab">{vertical ? 'Largeur (mm)' : 'Longueur (mm)'}</span>
                    <div className="radx-pills">
                      {longueurs.map((e) => <button key={e.k.code} type="button" aria-pressed={r.code === e.k.code} className={`${classeBouton(r.code === e.k.code)} radx-mono`} onClick={() => choisirAuto(e)}>{e.k.l}</button>)}
                    </div>
                  </div>
                </>
              );
            })() : (<>
            <div className="radx-deux">
              <button type="button" aria-pressed={genre === 'panneau'} className={`${classeBouton(genre === 'panneau')} radx-large`} onClick={() => basculerGamme('reggane')}>Reggane Compact</button>
              <button type="button" aria-pressed={genre === 'lamella'} className={`${classeBouton(genre === 'lamella')} radx-large`} onClick={() => basculerGamme('lamella')}>Lamella</button>
            </div>
            {genre === 'panneau' ? (
              <>
                <div>
                  <span className="radx-lab">{index.regTypes.length > 1 ? 'Type (panneaux / ailettes)' : 'Type'}</span>
                  <div className="radx-pills">
                    {index.regTypes.map((ty) => (
                      <button key={ty} type="button" aria-pressed={typeActuel === ty} className={`${classeBouton(typeActuel === ty)} radx-mono`} onClick={() => { const hs = index.regH(ty); const hh = hs.includes(k.h) ? k.h : hs.reduce((a, b) => (Math.abs(b - k.h) < Math.abs(a - k.h) ? b : a), hs[0] ?? 600); ajusterReg(ty, hh); }}>{ty}K</button>
                    ))}
                  </div>
                </div>
                <div>
                  <span className="radx-lab">Hauteur (mm)</span>
                  <div className="radx-pills">
                    {hReg.map((h) => (
                      <button key={h} type="button" aria-pressed={k.h === h} className={`${classeBouton(k.h === h)} radx-mono`} onClick={() => ajusterReg(typeActuel, h)}>{h}</button>
                    ))}
                  </div>
                </div>
                <div>
                  <span className="radx-lab">Longueur (mm)</span>
                  <div className="radx-pills">
                    {lReg.map((e) => (
                      <button key={e.k.code} type="button" aria-pressed={r.code === e.k.code} className={`${classeBouton(r.code === e.k.code)} radx-mono`} onClick={() => choisirAuto(e)}>{e.k.l}</button>
                    ))}
                  </div>
                </div>
              </>
            ) : (
              <>
                <div>
                  <span className="radx-lab">Épaisseur (mm)</span>
                  <div className="radx-pills">
                    {index.lamEps.map((ec) => (
                      <button key={ec} type="button" aria-pressed={ep === ec} className={`${classeBouton(ep === ec)} radx-mono`} onClick={() => { const hs = index.lamH(ec); const hh = hs.includes(k.h) ? k.h : hs.reduce((a, b) => (Math.abs(b - k.h) < Math.abs(a - k.h) ? b : a), hs[0] ?? 600); ajusterLam(ec, hh); }}>{ec}</button>
                    ))}
                  </div>
                </div>
                <div>
                  <span className="radx-lab">Hauteur (mm)</span>
                  <div className="radx-pills">
                    {hauteLam.map((h) => (
                      <button key={h} type="button" aria-pressed={k.h === h} className={`${classeBouton(k.h === h)} radx-mono`} onClick={() => ajusterLam(ep, h)}>{h}</button>
                    ))}
                  </div>
                </div>
                <div>
                  <span className="radx-lab">Nombre d’éléments : {elements} (longueur {k.l} mm)</span>
                  <div className="radx-rangee">
                    <button type="button" aria-label="Retirer un élément" className="radx-pas radx-pas-gris" disabled={iEl <= 0} onClick={() => choisirAuto(elList[Math.max(0, iEl - 1)])}>−</button>
                    <input type="range" aria-label="Nombre d’éléments" min={0} max={Math.max(0, elList.length - 1)} value={iEl < 0 ? 0 : iEl} onChange={(e) => choisirAuto(elList[Number(e.target.value)])} className="radx-slider" />
                    <button type="button" aria-label="Ajouter un élément" className="radx-pas radx-pas-noir" disabled={iEl >= elList.length - 1} onClick={() => choisirAuto(elList[Math.min(elList.length - 1, iEl + 1)])}>+</button>
                  </div>
                </div>
              </>
            )}
            </>)}
            {total > 0 && T && !couvre && <p className="radx-alerte radx-alerte-rouge">Ce modèle fournit {fr(Math.round(p))} W : il manque {fr(Math.round(un - p))} W.</p>}
            {lim.L > 0 && k.l > lim.L && <p className="radx-alerte radx-alerte-jaune">Ce modèle ne respecte pas la longueur maxi saisie à l’étape 2.</p>}
            {lim.H > 0 && (genre === 'lamella' ? k.h - 3 : k.h) > lim.H && <p className="radx-alerte radx-alerte-jaune">Ce modèle ne respecte pas la hauteur maxi saisie à l’étape 2.</p>}
            {lim.ep > 0 && ep > lim.ep && <p className="radx-alerte radx-alerte-jaune">Ce modèle ne respecte pas l’épaisseur maxi saisie à l’étape 2.</p>}
            {lim.ent > 0 && (vertical || Math.abs(ent - lim.ent) > 5) && <p className="radx-alerte radx-alerte-jaune">Ce modèle ne tombe pas sur l’entraxe existant saisi à l’étape 2.</p>}
          </Carte>

          <Carte
            titre="4. Fixation"
            droite={(() => {
              const etat = fixActive ? (fixActive.inclus ? ['Incluse, rien à ajouter', 'radx-badge-vert'] : ['Ajoutée au pack', 'radx-badge-bleu']) : ['Sans fixation', 'radx-badge-gris'];
              return <span className={`radx-badge ${etat[1]}`}>{etat[0]}</span>;
            })()}
          >
            <div>
              <span className="radx-lab">Où se pose le radiateur ?</span>
              <div className="radx-quatre">
                {SUPPORTS.filter(([id]) => !brugman || id === 'MUR').map(([id, l]) => (
                  <button key={id} type="button" aria-pressed={support === id} className={`${classeBouton(support === id)} radx-petit`} onClick={() => maj({ support: id as SupportRadiateur, fixation: 'AUCUNE' })}>{l}</button>
                ))}
              </div>
            </div>
            <div className="radx-liste-col">
              {fixesDispo.map((f: FixationRadiateur) => {
                const on = Boolean(fixActive && fixActive.id === f.id);
                return (
                  <button key={f.id} type="button" disabled={!f.ok} aria-pressed={on} className={`radx-choix ${on ? 'radx-choix-on' : ''} ${f.ok ? '' : 'radx-choix-off'}`} onClick={() => maj({ fixation: f.id })}>
                    <span className="radx-choix-haut">
                      <span className="radx-choix-titre">{f.titre}</span>
                      <span className={`radx-badge ${f.inclus ? 'radx-badge-vert' : f.aValider ? 'radx-badge-jaune' : f.ok ? 'radx-badge-bleu' : 'radx-badge-gris'}`}>{f.inclus ? 'Incluse' : f.aValider ? 'Qté à valider' : f.ok ? 'À commander' : 'Incompatible'}</span>
                    </span>
                    <span className="radx-choix-texte">{f.ok ? f.texte : f.raison}</span>
                  </button>
                );
              })}
              <button type="button" aria-pressed={r.fixation === 'AUCUNE'} className={`radx-choix ${r.fixation === 'AUCUNE' ? 'radx-choix-on' : ''}`} onClick={() => maj({ fixation: 'AUCUNE' })}>
                <span className="radx-choix-haut">
                  <span className="radx-choix-titre">Sans fixation</span>
                  <span className="radx-badge radx-badge-gris">Facultatif</span>
                </span>
                <span className="radx-choix-texte">Aucune fixation n’est ajoutée au pack : déjà en place ou prévue à part.</span>
              </button>
            </div>
          </Carte>

          <Carte
            titre="5. Robinetterie"
            droite={<span className={`radx-badge ${robMode === 'NON' ? 'radx-badge-gris' : 'radx-badge-bleu'}`}>{robMode === 'NON' ? 'Aucune' : `${MARQUES[marque as Marque] ?? marque}${r.c === 'E' || r.c === 'M' ? '' : ` ${dia}"`}`}</span>}
          >
            {brugman && (
              <div>
                <span className="radx-lab">Raccordement</span>
                <div className="radx-pills">
                  {raccords.map((c) => (
                    <button key={c} type="button" disabled={Boolean(vertical && r.opts?.haut) && c !== 'L'} aria-pressed={r.c === c} className={classeBouton(r.c === c)} onClick={() => { setUi((u) => ({ ...u, racc: c })); maj({ c, corps: '', tete: '' }); }}>{nomRaccordement(c, m)}</button>
                  ))}
                </div>
                {r.c === 'E' && <p className="radx-discret">Insert thermostatique M30 x 1,5 intégré au radiateur : il reste la tête et le robinet d’arrêt entraxe 50.</p>}
                {r.c === 'L' && raccords[0] === 'E' && <p className="radx-alerte radx-alerte-jaune">Sorties basses 3/4" à boucher : deux bouchons à prévoir, sans code dans le manuel.</p>}
                {r.c === 'M' && <p className="radx-alerte radx-alerte-jaune">Cette sortie n’a pas d’insert : isolement seulement. Pour une tête thermostatique, prenez les extrémités en 1/2".</p>}
              </div>
            )}
            <div>
              <span className="radx-lab">Commande du radiateur</span>
              <div className="radx-trois">
                {([['TH', 'Thermostatique'], ['MAN', 'Manuelle'], ['NON', 'Sans robinetterie']] as [ModeRobinet, string][]).map(([id, l]) => (
                  <button key={id} type="button" aria-pressed={robMode === id} className={classeBouton(robMode === id)} onClick={() => changerModeRob(id)}>{l}</button>
                ))}
              </div>
            </div>
            {robMode !== 'NON' && raccords.length > 0 && (
              <>
                <div>
                  <span className="radx-lab">Marque</span>
                  <div className="radx-pills">
                    {[...MARQUES_UI, ...(marque === 'F' ? ([['F', 'Finimetal']] as [Marque, string][]) : [])].map(([id, l]) => (
                      <button key={id} type="button" aria-pressed={marque === id} className={`${classeBouton(marque === id)} radx-pill-logo`} onClick={() => changerMarque(id)}><MarqueLogo marque={l} />{l}</button>
                    ))}
                  </div>
                </div>
                <div className="radx-deux-grille">
                  {r.c !== 'E' && r.c !== 'M' && <div>
                    <span className="radx-lab">Diamètre</span>
                    <div className="radx-trois">
                      {DIA.map((d) => (
                        <button key={d} type="button" aria-pressed={dia === d} className={`${classeBouton(dia === d)} radx-mono`} onClick={() => maj({ dia: d })}>{d}"</button>
                      ))}
                    </div>
                  </div>}
                  <div>
                    <span className="radx-lab">Forme</span>
                    <div className="radx-trois">
                      {(Object.keys(FORMES) as Forme[]).filter((f) => o?.[f]?.length).map((f) => (
                        <button key={f} type="button" aria-pressed={r.forme === f} className={classeBouton(r.forme === f)} onClick={() => changerForme(f)}>{FORMES[f]}</button>
                      ))}
                    </div>
                  </div>
                </div>
                {r.c !== 'E' && r.c !== 'M' && <p className={`radx-alerte ${dia === '1/2' ? 'radx-alerte-verte' : 'radx-alerte-jaune'}`}>
                  {dia === '1/2'
                    ? '1/2" se visse directement dans le radiateur (orifices 15/21).'
                    : dia === '3/8'
                      ? 'Les orifices du radiateur sont en 1/2" : 2 réductions 15/21 - 12/17 par radiateur sont ajoutées au pack.'
                      : 'Les orifices du radiateur sont en 1/2" : le manchon réduit 3/4"-1/2" n’est pas référencé dans le catalogue, à prévoir à part.'}
                </p>}
                {corpsDispo.length > 0 && (
                  <label className="radx-champ">
                    <span>{r.c === 'E' || r.c === 'M' ? 'Robinet d’arrêt entraxe 50' : 'Corps ou ensemble'}</span>
                    <select value={corpsChoisi} onChange={(e) => maj({ corps: e.target.value, tete: '' })} className="radx-input">
                      {corpsDispo.map((c) => <option key={c} value={c}>{nomProduit(c)}{refProduit(c) ? ` (${refProduit(c)})` : ''}</option>)}
                    </select>
                  </label>
                )}
                {robMode === 'TH' && tetes.length > 0 && (
                  <div>
                    <span className="radx-lab">Tête compatible</span>
                    <div className="radx-liste-col">
                      {tetes.map((code) => {
                        const on = (r.tete || tetes[0]) === code;
                        return (
                          <button key={code} type="button" aria-pressed={on} className={`radx-choix radx-choix-ligne ${on ? 'radx-choix-on' : ''}`} onClick={() => maj({ tete: code })}>
                            <span className="radx-choix-info">
                              <span className="radx-choix-titre">{nomProduit(code)}</span>
                              <span className="radx-choix-texte">{MARQUES[marque as Marque] ?? marque} • {NIVEAUX[verdict?.[0] ?? 'dim']}</span>
                            </span>
                            <span className="radx-mono radx-code">{refProduit(code) || code}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
                {robMode === 'TH' && tetes.length === 0 && r.c !== 'M' && <p className="radx-discret">Tête comprise dans l’ensemble ou robinet manuel, sans tête Thermostatique.</p>}
                {robMode === 'MAN' && r.c !== 'M' && <p className="radx-alerte radx-alerte-grise">{r.c === 'E' ? 'Insert' : 'Corps'} thermostatique sans tête (volant manuel à prévoir) : une tête pourra le remplacer plus tard sans vidanger.</p>}
                {verdict && <p className="radx-discret"><span className={`radx-niveau radx-niveau-${verdict[0]}`}>{NIVEAUX[verdict[0]]}</span> {verdict[1]}</p>}
                {robMode === 'TH' && <p className="radx-discret">Pas de tête thermostatique dans la pièce du thermostat d’ambiance : choisissez Manuelle pour ce radiateur.</p>}
              </>
            )}
            {robMode !== 'NON' && raccords.length === 0 && <p className="radx-discret">Modèle électrique : pas de robinetterie.</p>}
          </Carte>

          <Carte titre="6. Couleur & options">
            <div className="radx-deux-grille">
              <label className="radx-champ">
                <span>Couleur</span>
                <select value={ral} onChange={(e) => maj({ ral: e.target.value })} className="radx-input">
                  {RALS.filter(([v]) => !v || !m.fiche?.blancSeul).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                </select>
              </label>
              {ral === 'AUTRE' && (
                <label className="radx-champ">
                  <span>Référence RAL</span>
                  <input type="text" placeholder="ex : 5010" value={ralTxt} onChange={(e) => maj({ ralTxt: e.target.value })} className="radx-input radx-mono" />
                </label>
              )}
            </div>
            {m.fiche?.blancSeul && <p className="radx-discret">Le manuel Brugman ne prévoit que le blanc RAL 9016 pour ce modèle.</p>}
            {optsDispo.length > 0 ? (
              <div className="radx-liste-col">
                {optsDispo.map((op) => (
                  <label key={op.k} className="radx-option">
                    <input type="checkbox" checked={Boolean(r.opts?.[op.k])} onChange={(e) => opter(op.k, e.target.checked)} />
                    <span>{op.t}</span>
                  </label>
                ))}
              </div>
            ) : (
              <p className="radx-discret">Aucune option disponible pour ce modèle.</p>
            )}
          </Carte>
        </div>

        {/* ---------------- Colonne droite : propositions, 3D, fiche, pack ---------------- */}
        <div className="radx-col">
          <section className="radx-card radx-card-orange">
            <div className="radx-card-head">
              <h3 className="radx-titre-fort">Modèles proposés</h3>
              <span className="radx-mono radx-discret">{T ? `ΔT ${fr(dt, 1)} °C${T.log ? ' (logarithmique)' : ''}` : ''}</span>
            </div>
            {!T ? (
              <p className="radx-alerte radx-alerte-rouge">Températures incohérentes : il faut départ &gt; retour &gt; température de la pièce.</p>
            ) : !total ? (
              <p className="radx-alerte radx-alerte-grise">Saisissez une puissance pour obtenir des propositions, ou choisissez directement un modèle à l’étape 3.</p>
            ) : !propositions.length ? (
              <div className="radx-alerte radx-alerte-jaune">
                Aucun modèle ne couvre {fr(un)} W dans ces dimensions. Essayez d’augmenter le nombre de radiateurs ou d’élargir la place disponible.
              </div>
            ) : (
              <div className="radx-props">
                {propositions.map((x, i) => {
                  const on = r.code === x.code;
                  return (
                    <button key={x.code} type="button" aria-pressed={on} className={`radx-prop ${on ? 'radx-prop-on' : ''}`} onClick={() => choisirAuto(cat.tailles.get(x.code) ? { k: x.k, m: x.m } : undefined)}>
                      <span className="radx-prop-vignette">{brugman ? x.k.type : x.genre === 'panneau' ? `${x.k.type}K` : `L${x.ep}`}</span>
                      <span className="radx-prop-corps">
                        <span className="radx-tags">
                          {i === 0 && <span className="radx-tag radx-tag-vert">Conseillé</span>}
                          {x.fin && <span className="radx-tag radx-tag-bleu">Le plus fin</span>}
                          {x.court && <span className="radx-tag radx-tag-violet">Le plus court</span>}
                        </span>
                        <span className="radx-prop-nom">{brugman ? `${x.m.nom.replace('Brugman ', '')} type ${x.k.type}` : x.genre === 'panneau' ? `Reggane ${x.k.type}K` : `Lamella ${x.ep} — ${x.elements} él.`}</span>
                        <span className="radx-mono radx-prop-dim">H{x.k.h} × L{x.k.l} × ép. {fr(x.ep, 1)}</span>
                        <span className="radx-prop-p">{fr(Math.round(x.p))} W <span className="radx-discret">(+{fr(x.marge)} %)</span></span>
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </section>

          {/* Panneau 3D sombre */}
          <section className="radx-scene">
            <div className="radx-scene-bar">
              <div className="radx-scene-titre">
                <span>{titre3D}</span>
                <span className="radx-scene-code radx-mono">{refProduit(k.code) || k.ref} • {fr(Math.round(p))} W</span>
              </div>
              <div className="radx-scene-btns">
                <button type="button" className="radx-scene-btn" onClick={() => changerVue('FACE')}>Face</button>
                <button type="button" className="radx-scene-btn" onClick={() => changerVue('PROFIL')}>Profil</button>
                <button type="button" className="radx-scene-btn radx-scene-btn-jaune" onClick={() => changerVue('ROB')}>Robinets</button>
                <button type="button" className="radx-scene-btn radx-scene-btn-bleu" onClick={() => changerVue('DOS')}>Dos &amp; fixations</button>
                <button type="button" className={`radx-scene-btn radx-scene-btn-cotes ${ui.cotes ? 'radx-scene-btn-cotes-on' : ''}`} onClick={() => setUi((u) => ({ ...u, cotes: !u.cotes }))}>Cotes : {ui.cotes ? 'ON' : 'OFF'}</button>
              </div>
            </div>
            {erreur3D ? (
              <div className="radx-scene-erreur">Vue 3D indisponible : {erreur3D}</div>
            ) : (
              <RadiateurVue3D params={params3D} vue={ui.vue} onErreur={setErreur3D} />
            )}
            <div className="radx-scene-pied">
              <span>Glissez pour pivoter • Molette pour zoomer • Dimensions à l’échelle, rendu de principe</span>
              <span className="radx-scene-conn radx-mono">{brugman && r.c ? nomRaccordement(r.c, m) : '4 × Ø 15/21'} • entraxe {brugman && r.c !== 'L' ? 50 : vertical ? k.l - 54 : ent} mm</span>
            </div>
          </section>

          {/* Fiche technique */}
          <section className="radx-card">
            <div className="radx-fiche-haut">
              <div>
                <div className="radx-fiche-nom">{brugman ? '' : 'Finimetal '}{m.nom}</div>
                <div className="radx-discret">
                  {brugman ? 'Désignation : ' : 'Code Finimetal : '}<span className="radx-mono radx-orange">{k.ref || k.code}</span>
                  {genre === 'lamella' ? ` • ${elements} éléments` : ''}
                  {brugman ? ` • manuel Brugman 2025, p. ${k.page}, sans code article` : ''}
                </div>
              </div>
              {marge !== null && (
                <span className={`radx-marge ${marge < 0 ? 'radx-marge-ko' : 'radx-marge-ok'}`}>{marge < 0 ? 'Insuffisant' : 'Marge'} {marge > 0 ? '+' : ''}{marge} %</span>
              )}
            </div>
            <div className="radx-tuiles">
              <div className="radx-tuile"><span>Puissance unitaire</span><strong>{fr(Math.round(p))} W</strong></div>
              <div className="radx-tuile"><span>Débit d’eau</span><strong>{fr(Math.round(debit))} L/h</strong></div>
              <div className="radx-tuile"><span>Pression maxi</span><strong>{genre === 'lamella' ? '4 bar' : '10 bar'}</strong></div>
              <div className="radx-tuile"><span>Température maxi</span><strong>110 °C</strong></div>
              <div className="radx-tuile"><span>H × L × épaisseur</span><strong>{k.h} × {k.l} × {fr(ep, 1)} mm</strong></div>
              <div className="radx-tuile"><span>{vertical ? 'Entraxe des extrémités' : 'Entraxe vertical'}</span><strong>{vertical ? k.l - 54 : ent} mm</strong></div>
              <div className="radx-tuile"><span>Poids à vide</span><strong>{k.kg ? `${fr(k.kg * qty, 1)} kg` : 'Absent du catalogue'}</strong></div>
              {brugman ? (
                <>
                  <div className="radx-tuile"><span>Contenance en eau</span><strong>{fr((k.litres ?? 0) * qty, 1)} L</strong></div>
                  <div className="radx-tuile"><span>Du mur à la façade</span><strong>{k.saillie} mm</strong></div>
                  <div className="radx-tuile"><span>Du mur à l’axe des raccords</span><strong>{k.axe} mm</strong></div>
                  {k.prereglage !== undefined && r.c === 'E' && te === 75 && ts === 65 && ti === 20 && (
                    <div className="radx-tuile"><span>Préréglage de l’insert (100 mbar)</span><strong>{k.prereglage || 'Hors plage'}</strong></div>
                  )}
                </>
              ) : (
                <div className="radx-tuile"><span>Espace au-dessus</span><strong>≥ {Math.ceil(ep * 1.1)} mm</strong></div>
              )}
            </div>
            {coef < 1 && <p className="radx-alerte radx-alerte-jaune">Raccordement par le haut : puissances affichées avec la baisse maximale de 15 % annoncée par Brugman.</p>}
            {p50 > 0 && (
              <div className="radx-barres">
                <span className="radx-lab">Puissance selon le régime d’eau</span>
                {barre('75/65/20', 50)}
                {barre('55/45/20', 30)}
                {barre('45/35/20', 20)}
                {T && ![50, 30, 20].some((d) => Math.abs(d - dt) < 0.05) ? barre(`${te}/${ts}/${ti}`, dt) : null}
              </div>
            )}
          </section>

          {/* Pack */}
          <section className="radx-card">
            <div className="radx-pack-haut">
              <div>
                <div className="radx-pack-titre">
                  <h3>Pack Radiateur, Fixations &amp; Robinetterie</h3>
                  <span className="radx-pack-pill">{lignesPack.length} réf. • {nbPieces} pcs</span>
                </div>
                <p className="radx-discret">
                  {brugman ? 'Le pack suit le manuel Brugman : ce qui est livré avec le radiateur n’est pas ajouté.' : genre === 'lamella' ? 'Radiateur livré avec bouchon purgeur et bouchon plein, sans fixation.' : 'Radiateur livré avec grille, joues, bouchons et consoles.'}
                </p>
              </div>
              <div className="radx-pack-actions">
                <input type="text" aria-label="Repère" placeholder="Repère (ex : Salon, Ch. 12)" value={r.piece} onChange={(e) => maj({ piece: e.target.value })} className="radx-input radx-repere" />
                <button type="button" className="radx-btn radx-btn-vert" disabled={!lignesPack.length} onClick={valider}>
                  {enCours ? 'Enregistrer la modification' : `+ Ajouter le pack (${lignesPack.length} réf. • ${nbPieces} pcs)`}
                </button>
                {enCours && <button type="button" className="radx-btn radx-btn-gris" onClick={() => { setUi((u) => ({ ...u, manuel: false })); setBrouillon(normaliser({ ...r, id: '', piece: '', opts: {}, pack: undefined }, cat)); }}>Annuler</button>}
              </div>
            </div>
            <div className="radx-cartes">
              {lignesPack.map((l) => (
                <div key={l.code} className="radx-ligne">
                  <span className="radx-ligne-vignette">{l.role === 'Radiateur' ? (brugman ? k.type : genre === 'panneau' ? `${k.type}K` : 'Lam') : l.role.slice(0, 3)}</span>
                  <span className="radx-ligne-corps">
                    <span className="radx-ligne-role">{l.role}</span>
                    <span className="radx-ligne-label">{l.label}</span>
                    <span className="radx-ligne-bas">
                      <span className="radx-mono radx-ligne-code">{refProduit(l.code) || l.code}</span>
                      <span className="radx-ligne-qty">× {l.qty}</span>
                    </span>
                    <span className="radx-ligne-actions">
                      <button type="button" aria-label={`Retirer un exemplaire : ${l.label}`} className="radx-pas radx-pas-mini radx-pas-gris" disabled={l.qty <= 1} onClick={() => setQtyPack(l.code, l.qty - 1)}>−</button>
                      <button type="button" aria-label={`Ajouter un exemplaire : ${l.label}`} className="radx-pas radx-pas-mini radx-pas-noir" onClick={() => setQtyPack(l.code, l.qty + 1)}>+</button>
                      <button type="button" className="radx-btn radx-btn-mini radx-btn-danger" onClick={() => setQtyPack(l.code, 0)}>Retirer du pack</button>
                    </span>
                  </span>
                </div>
              ))}
            </div>
            {lignesRetirees.length > 0 && (
              <div className="radx-pack-retires">
                <span className="radx-lab">Éléments retirés du pack</span>
                {lignesRetirees.map((l) => (
                  <div key={l.code} className="radx-ligne radx-ligne-retiree">
                    <span className="radx-ligne-corps">
                      <span className="radx-ligne-role">{l.role}</span>
                      <span className="radx-ligne-label">{l.label}</span>
                      <span className="radx-mono radx-ligne-code">{refProduit(l.code) || l.code}</span>
                    </span>
                    <button type="button" className="radx-btn radx-btn-mini" onClick={() => remettrePack(l.code)}>Remettre</button>
                  </div>
                ))}
              </div>
            )}
            <p className="radx-discret">Quantités modifiables : elles s’appliquent au pack et à la liste de matériel. Retirer un élément le sort du pack ; « Remettre » rétablit la quantité conseillée.</p>
            <p className="radx-discret">Couleur : {ral === '' ? 'Blanc RAL 9016 (standard)' : coul ? `${coul} (supplément couleur à confirmer)` : 'RAL à préciser'}.</p>
          </section>

          {liste.length > 0 && (
            <section className="radx-card">
              <div className="radx-card-head">
                <h3 className="radx-titre-fort">Radiateurs du projet : {liste.reduce((n, e) => n + normaliser(e, cat).qty, 0)}</h3>
                <span className="radx-discret radx-mono">{fr(puissanceTotale(liste, cat))} W en 75/65/20</span>
              </div>
              <div className="radx-liste-col">
                {liste.map((e) => {
                  const x = normaliser(e, cat);
                  const te2 = cat.tailles.get(x.code);
                  return (
                    <div key={e.id} className="radx-projet">
                      <div className="radx-choix-info">
                        <span className="radx-choix-titre">{x.piece || 'Sans pièce'}{x.qty > 1 ? ` x ${x.qty}` : ''}</span>
                        <span className="radx-choix-texte">{te2 ? `${fabricantDe(te2.m) === 'Finimetal' ? 'Finimetal ' : ''}${te2.m.nom}${te2.k.type ? ` type ${te2.k.type}` : ''} H${te2.k.h} × L${te2.k.l} mm` : x.code}{x.ral ? `, ${x.ral === 'AUTRE' ? `RAL ${x.ralTxt || '?'}` : x.ral}` : ''}{x.marque ? `, robinetterie ${MARQUES[x.marque]}` : ''}</span>
                      </div>
                      <div className="radx-projet-actions">
                        <button type="button" className="radx-btn radx-btn-mini" onClick={() => { const f2 = te2 ? fabricantDe(te2.m) : fab; if (f2 !== fab) { onAutreMarque(x, f2); return; } setBrouillon(x); setUi((u) => ({ ...u, manuel: true, racc: x.c })); }}>Modifier</button>
                        <button type="button" className="radx-btn radx-btn-mini" onClick={() => { const neuf = normaliser({ ...x, id: '', piece: '', opts: {}, pack: undefined }, cat); const f2 = te2 ? fabricantDe(te2.m) : fab; if (f2 !== fab) { onAutreMarque(neuf, f2); return; } setBrouillon(neuf); setUi((u) => ({ ...u, manuel: true, racc: neuf.c })); }}>Reprendre</button>
                        <button type="button" className="radx-btn radx-btn-mini radx-btn-danger" onClick={() => onChange(liste.filter((z) => z.id !== e.id), [])}>Retirer</button>
                      </div>
                    </div>
                  );
                })}
              </div>
              <div className="radx-pied-actions">
                <button type="button" className="radx-btn radx-btn-gris" onClick={onDemande}>Préparer la demande de prix</button>
                <button type="button" className="radx-btn radx-btn-noir" onClick={onDevis}>Voir le listing</button>
              </div>
            </section>
          )}
          {liste.length === 0 && (
            <div className="radx-pied-actions">
              <button type="button" className="radx-btn radx-btn-gris" onClick={onHome}>← Retour à l’accueil</button>
              <button type="button" className="radx-btn radx-btn-gris" onClick={onDemande} disabled>Demande de prix</button>
              <button type="button" className="radx-btn radx-btn-noir" onClick={onDevis}>Voir le listing</button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
