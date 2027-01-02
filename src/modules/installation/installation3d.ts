// Vue 3D de l'installation. La scène se déduit uniquement des lignes du pack.
// Unité : mètre. x vers la droite, y vers le haut, z du mur du fond vers le spectateur.
import * as T from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { Atelier } from '../pompes/outils3d';
import { construirePompe, surTuyauVertical } from '../pompes/pompe3d';
import { pompeDe } from '../pompes/regles';
import { SERVO_PAR_ID, VANNE_PAR_ID } from '../regulation/donnees';
import { construireVanne } from '../regulation/vannes3d';

export type LigneScene = { key: string; id: string; name: string; ref: string; qty: number; removed: boolean; obsolete: boolean; manual: boolean; module?: string };
/** Réseau de chauffage : vanne 3 voies, servomoteur et circulateur choisis (identifiants des modules, vide = à prévoir). */
export type ReseauScene = { nom: string; vanne: string; servo: string; pompe: string; direct?: boolean };
export type ReglagesScene = { kW: number; flue: string; reseaux?: ReseauScene[] };
type P3 = [number, number, number];
type Raccords = { dep: number; ret: number; fum: number; d: number };
type Fond =
  | ['tuyau', P3[], number, CouleurVoile]
  | ['vanne', P3, P3]
  | ['tableau' | 'palette', P3, P3];
type Piece = { cle: string; sig: string; ligne: string; nom: string; ref: string; pos: P3; fab: () => T.Group };
type Texte = { t: string; p: P3; ligne?: string; doux?: number };
type Objet = { ligne: string; nom: string; ref: string };
export type InfoScene = { caches: number; vide: boolean };
export type VueScene = 'ensemble' | 'face' | 'dessus';

// Cotes hors tout du catalogue, en mètres : [largeur, hauteur, profondeur], et raccords de la Varmax 2.
const VARMAX: [number, P3, Raccords][] = [
  [140, [0.706, 1.53, 1.172], { dep: 1.298, ret: 0.182, fum: 0.51, d: 0.15 }],
  [225, [0.706, 1.78, 1.194], { dep: 1.606, ret: 0.198, fum: 0.63, d: 0.15 }],
  [320, [0.8, 1.877, 1.32], { dep: 1.661, ret: 0.197, fum: 0.68, d: 0.18 }],
  [450, [0.9, 2.023, 1.369], { dep: 1.933, ret: 0.207, fum: 0.75, d: 0.2 }],
  [600, [1.153, 2.016, 1.588], { dep: 1.778, ret: 0.197, fum: 0.75, d: 0.2 }],
];
const varfree = (kW: number): P3 => (kW <= 70 ? [0.487, 0.764, 0.577] : [0.487, 0.895, 0.668]);
const RUBIS: Record<string, [number, number, number, number, number]> = {
  '0': [0.335, 0.99, 0.7, 0.112, 0.47], '1': [0.356, 1.235, 0.7, 0.145, 0.7], '4': [0.476, 1.34, 0.9, 0.255, 0.81], '22': [0.647, 1.36, 1.11, 0.214, 0.806],
  '2': [0.335, 0.99, 0.7, 0.112, 0.47], '6': [0.378, 1.235, 0.7, 0.145, 0.7], '8': [0.544, 1.34, 0.9, 0.255, 0.81], '24': [0.647, 1.36, 1.11, 0.214, 0.806],
};
const BALLON: Record<string, [number, number]> = {
  'Corhydro 500': [0.85, 1.95], 'Corhydro 750': [0.99, 1.935], 'Corhydro 900': [0.99, 2.215], 'Corhydro 1000': [0.99, 2.46], 'Corhydro 1000 TB': [1.2, 1.69],
  'Corhydro 1500': [1.2, 2.215], 'Corhydro 1500 TB': [1.45, 1.695], 'Corhydro 2000': [1.45, 2.13], 'Corhydro 2500': [1.45, 2.49], 'Corhydro 2500 TB': [1.7, 1.906],
  'Corhydro 3000': [1.45, 2.915], 'Corhydro 3000 TB': [1.7, 2.126],
  'Corsi 300': [0.75, 1.582], 'Corsi 500': [0.85, 1.873], 'Corsi 750': [1, 1.96], 'Corsi 1000': [1, 2.45], 'Cortek 300': [0.634, 1.776],
};
const MUR = 3.2;

const mat = (color: number, o: T.MeshStandardMaterialParameters = {}) => new T.MeshStandardMaterial({ color, roughness: 0.62, metalness: 0.08, ...o });
const M = {
  noir: mat(0x4a505a), noir2: mat(0x2b2f36), ecran: mat(0x0b1a2e, { roughness: 0.25, emissive: 0x1d5fb8, emissiveIntensity: 0.35 }), bleuSocle: mat(0x2450b8),
  gris: mat(0x8b939e), grisClair: mat(0xc9cfd7, { metalness: 0.35, roughness: 0.4 }), coque: mat(0x6d727b, { roughness: 0.95 }), blanc: mat(0xf5f7fa),
  rouge: mat(0xd6392f), bleu: mat(0x2f6fe0), jaune: mat(0xf0b91e), vert: mat(0x23a06b), orange: mat(0xee7d22), souple: mat(0x566173, { roughness: 1 }),
  isolant: mat(0xb9c0ca, { roughness: 1 }), fonte: mat(0x3a3330), carton: mat(0xc99a62, { roughness: 1 }), ruban: mat(0xe8d3b0), bois: mat(0xa77b4a, { roughness: 1 }),
  sol: mat(0xdde3ea, { roughness: 1 }), mur: mat(0xf4f6f9, { roughness: 1, transparent: true, opacity: 0.55, depthWrite: false, side: T.DoubleSide }),
};
// Tuyauteries et conduits à prévoir, hors pack : mêmes couleurs, en transparence.
const voile = (c: number) => mat(c, { transparent: true, opacity: 0.34, depthWrite: false });
const V = { rouge: voile(0xd6392f), bleu: voile(0x2f6fe0), jaune: voile(0xd9a000), vert: voile(0x23a06b), orange: voile(0xee7d22), fumee: voile(0x7c8592), air: voile(0xaab9cf) };
type CouleurVoile = keyof typeof V;
type Mat = T.MeshStandardMaterial;

const maille = (geo: T.BufferGeometry, m: Mat, x = 0, y = 0, z = 0) => {
  const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = !m.transparent; o.receiveShadow = !m.transparent; return o;
};
const boite = (w: number, h: number, d: number, m: Mat, x: number, y: number, z: number) => maille(new T.BoxGeometry(w, h, d), m, x, y, z);
const cyl = (r: number, h: number, m: Mat, x: number, y: number, z: number, axe: 'x' | 'y' | 'z' = 'y') => {
  const o = maille(new T.CylinderGeometry(r, r, h, 28), m, x, y, z);
  if (axe === 'x') o.rotation.z = Math.PI / 2; else if (axe === 'z') o.rotation.x = Math.PI / 2;
  return o;
};
// Tuyau par points successifs, avec un coude sphérique à chaque angle.
function tuyau(pts: P3[], r: number, m: Mat): T.Group {
  const g = new T.Group();
  const v = pts.map((p) => new T.Vector3(...p));
  for (let i = 1; i < v.length; i += 1) {
    const d = v[i].clone().sub(v[i - 1]); const l = d.length();
    if (l < 1e-4) continue;
    const c = cyl(r, l, m, 0, 0, 0); c.position.copy(v[i - 1]).addScaledVector(d, 0.5);
    c.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()); g.add(c);
    if (i < v.length - 1) g.add(maille(new T.SphereGeometry(r * 1.03, 20, 14), m, ...pts[i]));
  }
  return g;
}
const grp = (...x: (T.Object3D | (T.Object3D | null)[] | null)[]): T.Group => { const g = new T.Group(); for (const o of x.flat()) if (o) g.add(o); return g; };
// Circulateur posé sur un tuyau vertical.
const pompe = (x: number, y: number, z: number, e = 1) => grp(cyl(0.055 * e, 0.16 * e, M.fonte, x, y, z), cyl(0.06 * e, 0.13 * e, M.noir2, x, y, z + 0.09 * e, 'z'), cyl(0.045 * e, 0.012, M.vert, x, y, z + 0.16 * e, 'z'));

/** Reflets des modèles détaillés (vannes, circulateurs), posés par la vue. */
let reflets: T.Texture | null = null;
/** Modèle détaillé (1 = 100 mm) monté sur un tuyau vertical. sens 1 : l'eau monte ; -1 : elle descend ; 0 : modèle déjà vertical. */
function monter(a: Atelier, sens: 1 | -1 | 0, echelle: number): T.Group {
  const g = new T.Group(), axe = new T.Group();
  a.racine.traverse((o) => {
    const m = (o as T.Mesh).material as T.MeshStandardMaterial | undefined;
    if (m?.isMeshStandardMaterial) { m.envMap = reflets; m.envMapIntensity = 0.55; }
  });
  a.eaux.forEach((m) => { m.visible = false; });
  a.ecrans.forEach((f) => f(0, 0, true));
  axe.rotation.z = (sens * Math.PI) / 2; axe.scale.setScalar(0.1 * echelle);
  axe.add(a.racine); axe.userData.jeter = () => a.dispose(); g.add(axe);
  return g;
}

const dessin = {
  varmax([w, h, d]: P3, c: Raccords) {
    return grp(
      [[-1, 0.08], [1, 0.08], [-1, d - 0.12], [1, d - 0.12]].map(([s, z]) => cyl(0.03, 0.06, M.noir2, s * (w / 2 - 0.06), 0.03, z)),
      boite(w, h - 0.02, d, M.noir, 0, 0.06 + h / 2, d / 2), boite(w * 0.985, 0.03, d * 0.985, M.noir2, 0, 0.06 + h, d / 2),
      boite(0.012, h * 0.94, 0.006, M.noir2, w * 0.06, 0.06 + h / 2, d + 0.002), boite(w * 0.3, 0.14, 0.012, M.noir2, -w * 0.24, h * 0.8, d + 0.004),
      boite(w * 0.24, 0.1, 0.014, M.ecran, -w * 0.24, h * 0.8, d + 0.007), boite(0.02, 0.1, 0.02, M.gris, w * 0.13, h * 0.58, d + 0.008),
      cyl(0.05, 0.1, M.gris, -w * 0.27, c.dep, -0.05, 'z'), cyl(0.05, 0.1, M.gris, w * 0.27, c.ret + 0.06, -0.05, 'z'), cyl(c.d / 2, 0.1, M.gris, 0, c.fum + 0.06, -0.05, 'z'),
    );
  },
  varfree([w, h, d]: P3) {
    return grp(
      boite(w, h, d, M.noir, 0, h / 2, d / 2), boite(w * 0.98, 0.05, d * 0.98, M.bleuSocle, 0, -0.02, d / 2),
      boite(w * 0.5, h * 0.2, 0.014, M.noir2, 0, h * 0.36, d + 0.004), boite(w * 0.24, h * 0.1, 0.016, M.ecran, 0, h * 0.37, d + 0.008),
      cyl(0.065, 0.08, M.gris, 0, h + 0.04, d * 0.3),
    );
  },
  rubis([w, h, d, ya, yb]: [number, number, number, number, number], at: { cp: number; cs: number }) {
    const hc = h * 0.74, dc = d * 0.52, zc = d - dc / 2 - 0.05;
    const n = 9;
    return grp(
      boite(0.05, 0.05, d, M.bleuSocle, -w / 2 + 0.03, 0.04, d / 2), boite(0.05, 0.05, d, M.bleuSocle, w / 2 - 0.03, 0.04, d / 2), boite(w, 0.05, 0.05, M.bleuSocle, 0, 0.04, 0.05), boite(w, 0.05, 0.05, M.bleuSocle, 0, 0.04, d - 0.05),
      Array.from({ length: n }, (_, i) => boite(w, hc / n - 0.012, dc, M.coque, 0, 0.07 + (i + 0.5) * (hc / n), zc)), boite(w * 0.94, hc, dc * 0.96, M.noir2, 0, 0.07 + hc / 2, zc),
      (() => { const k = grp(boite(w * 0.92, h * 0.27, 0.1, M.noir, 0, 0, 0), boite(w * 0.42, h * 0.07, 0.01, M.ecran, 0, h * 0.06, 0.055)); k.position.set(0, h * 0.875, zc); k.rotation.x = -0.42; return k; })(),
      // Échangeur et circulateurs à l'arrière : primaire à gauche, secondaire à droite.
      boite(w * 0.8, hc * 0.9, 0.05, M.grisClair, 0, 0.07 + hc * 0.47, zc - dc / 2 - 0.03),
      tuyau([[-w * 0.3, yb, zc - dc / 2], [-w * 0.3, yb, 0.16], [-w * 0.3, yb - 0.0, 0]], 0.025, M.gris), tuyau([[-w * 0.3, ya + 0.03, zc - dc / 2], [-w * 0.3, ya + 0.03, 0]], 0.025, M.gris),
      tuyau([[w * 0.3, yb, zc - dc / 2], [w * 0.3, yb, 0]], 0.025, M.gris), tuyau([[w * 0.3, ya + 0.03, zc - dc / 2], [w * 0.3, ya + 0.03, 0]], 0.025, M.gris),
      Array.from({ length: at.cp }, (_, i) => cyl(0.05, 0.11, M.rouge, -w * 0.3 - 0.0, yb, 0.08 + i * 0.13, 'z')), Array.from({ length: at.cs }, (_, i) => cyl(0.05, 0.11, M.vert, w * 0.3, ya + 0.03, 0.08 + i * 0.13, 'z')),
    );
  },
  ballon([dia, h]: [number, number], at: { o: string; j: string }) {
    const r = dia / 2, m = at.j === 'souple' ? M.souple : M.grisClair, bombe = r * 0.3;
    const dome = maille(new T.SphereGeometry(r, 40, 16, 0, Math.PI * 2, 0, Math.PI / 2), m, 0, h - bombe, 0); dome.scale.y = 0.3;
    const yo = at.o === 'trou' ? 0.78 : 0.5, ro = at.o === 'trou' ? 0.24 : 0.1;
    return grp([0, 1, 2].map((i) => cyl(0.035, 0.12, M.noir2, Math.cos(i * 2.09 + 0.5) * r * 0.7, 0.06, Math.sin(i * 2.09 + 0.5) * r * 0.7)),
      cyl(r, h - bombe - 0.1, m, 0, 0.1 + (h - bombe - 0.1) / 2, 0), dome,
      at.j === 'souple' ? null : [0.34, 0.68].map((k) => cyl(r * 1.006, 0.02, M.gris, 0, h * k, 0)),
      cyl(ro, 0.06, M.noir2, 0, yo, r + 0.01, 'z'), cyl(ro * 0.7, 0.08, M.gris, 0, yo, r + 0.012, 'z'));
  },
  bouteille(h: number, iso: boolean) {
    const r = iso ? 0.17 : 0.11, m = iso ? M.isolant : M.fonte;
    return grp(cyl(r, h, m, 0, h / 2, 0), maille(new T.SphereGeometry(r, 24, 12), m, 0, h, 0), maille(new T.SphereGeometry(r, 24, 12), m, 0, 0, 0), cyl(0.02, 0.12, M.gris, 0, h + r + 0.04, 0));
  },
  carton(i: number) { const w = 0.34 + (i % 3) * 0.06, h = 0.24 + (i % 2) * 0.06; return grp(boite(w, h, 0.34, M.carton, 0, h / 2, 0), boite(0.06, h + 0.004, 0.344, M.ruban, 0, h / 2, 0)); },
};

// Le modèle se lit dans le code du catalogue : rubis-si-612-p1s1, ballon-corhydro-1000-tb-bride-tolee.
function lireRubis(id: string): { m: string; cp: number; cs: number } | null {
  const m = /^rubis-s?i-(\d+)-p(\d)(?:s(\d))?$/.exec(id);
  return m ? { m: m[1], cp: Number(m[2]), cs: Number(m[3] ?? 0) } : null;
}
function lireBallon(id: string): { m: string; o: string; j: string } | null {
  const m = /^ballon-([a-z]+)-(\d+)(-tb)?(?:-(bride|trou)-(souple|tolee))?$/.exec(id);
  return m ? { m: `${m[1][0].toUpperCase()}${m[1].slice(1)} ${m[2]}${m[3] ? ' TB' : ''}`, o: m[4] ?? 'bride', j: m[5] ?? 'integree' } : null;
}
const serieRubis = (m: string): string => (m.length === 4 ? m.slice(0, 2) : m[0]);

// Place chaque ligne du pack. Rend les pièces à dessiner, les étiquettes et la taille du local.
export function implanter(lignes: LigneScene[], a: ReglagesScene) {
  const pieces: Piece[] = [], fond: Fond[] = [], textes: Texte[] = [];
  const actives = lignes.filter((l) => !l.removed && l.qty > 0);
  const nb = (l?: LigneScene): number => (l ? Math.min(8, Math.max(1, Math.round(l.qty))) : 0);
  const vus = new Set<string>();
  const prendre = (test: (id: string) => boolean): LigneScene | undefined => { const l = actives.find((x) => !x.manual && !x.obsolete && !vus.has(x.key) && test(x.id)); if (l) vus.add(l.key); return l; };
  // cle : identité de l'objet, sert à savoir s'il est nouveau ou déjà en place.
  const poser = (l: LigneScene, i: number, pos: P3, fab: () => T.Group, nom?: string): unknown => pieces.push({ cle: `${l.key}#${i}`, sig: `${l.key}|${nom || ''}`, ligne: l.key, nom: l.name, ref: l.ref, pos, fab });
  const texte = (t: string, x: number, y: number, z: number, l?: LigneScene): unknown => textes.push({ t, p: [x, y, z], ligne: l?.key });

  const ch = prendre((id) => /^(vm|vf)-\d/.test(id));
  const vm = ch ? ch.id.startsWith('vm') : false;
  const kW = ch ? Number(ch.id.split('-')[1]) : a.kW;
  const pack = prendre((id) => id.startsWith('vf-pack')), solo = prendre((id) => id.startsWith('vf-solo')), iso = prendre((id) => id.startsWith('vf-iso'));
  const fum = prendre((id) => /^(vm-kit|vm-c53|vf-adap|vf-b23p|vf-c)/.test(id));
  const nPack = pack ? (({ DUO: 2, TRIO: 3, QUATRO: 4 } as Record<string, number>)[pack.id.split('-')[2]] ?? 0) : 0;
  const nCh = nb(ch);
  const murales = !vm && (nCh || nPack || solo || fum);
  const gabarit = VARMAX.find(([k]) => kW <= k) ?? VARMAX[VARMAX.length - 1];
  const cote = vm ? gabarit[1] : varfree(kW), rac = gabarit[2];
  const pas = vm ? cote[0] + 0.5 : pack ? 0.51 : cote[0] + 0.3;
  const places = Math.max(nCh, nPack, nb(fum), solo ? 1 : 0);
  let x = 1.25;
  const X = Array.from({ length: places }, (_, i) => x + cote[0] / 2 + i * pas);
  const zc = vm ? 0.9 : pack ? 0.3 : 0.04, y0 = vm ? 0 : 1.2;
  for (let i = 0; i < nCh; i += 1) if (ch) poser(ch, i, [X[i], y0, zc], () => (vm ? dessin.varmax(cote, rac) : dessin.varfree(cote)));
  if (nCh) texte(`${vm ? 'Varmax 2' : 'Varfree Evo'} ${kW} kW${nCh > 1 ? ` × ${nCh}` : ''}`, (X[0] + X[nCh - 1]) / 2, y0 + cote[1] + 0.12, zc + cote[2], ch);
  x = places ? X[places - 1] + cote[0] / 2 : x;
  const finCh = x;

  // Fumées : le kit est plein, le conduit à ajouter est transparent.
  const typeF = a.flue, nF = nb(fum);
  const filtre = fum && typeF === 'B23P';
  for (let i = 0; i < Math.max(nCh, nF); i += 1) {
    const r = vm ? rac.d / 2 : cote[1] < 0.8 ? 0.05 : 0.065;
    const bas: P3[] = vm ? [[X[i], rac.fum + 0.06, zc - 0.1], [X[i], rac.fum + 0.06, 0.24]] : [[X[i], y0 + cote[1] + 0.08, zc + cote[2] * 0.3]];
    const [, yb, zb] = bas[bas.length - 1];
    const yk = vm ? yb : yb + 0.35;
    const haut = typeF === 'C13' ? (vm ? cote[1] + 0.75 : yb + 0.4) : MUR;
    const plein = i < nF;
    if (plein && fum) {
      poser(fum, i, [X[i], 0, 0], () => {
        const g = new T.Group(); const P = (pts: P3[], m: Mat = M.blanc, rr = r): unknown => g.add(tuyau(pts.map(([, y, z]): P3 => [0, y, z]), rr, m));
        if (!vm) P([[0, yb, zb], [0, yk, zb]], M.blanc, r * 1.25);
        else P([[0, yb, 0.5], [0, yb, 0.24]], M.blanc, r * 1.08);
        if (typeF === 'C13') { P([[0, haut, zb], [0, haut, -0.3]], M.blanc, r * 1.25); g.add(cyl(r * 1.6, 0.14, M.noir2, 0, haut, -0.36, 'z')); }
        if (typeF === 'C33') { P([[0, MUR - 0.15, zb], [0, MUR + 0.3, zb]], M.noir2, r * 1.3); g.add(cyl(r * 1.9, 0.14, M.noir2, 0, MUR + 0.4, zb), cyl(r * 2.1, 0.03, M.noir2, 0, MUR + 0.5, zb)); }
        if (typeF === 'C53') {
          P([[0, MUR - 0.15, zb], [0, MUR + 0.25, zb]], M.noir2, r * 1.15); g.add(cyl(r * 1.7, 0.08, M.noir2, 0, MUR + 0.3, zb));
          const ya = vm ? cote[1] - 0.14 : yb + 0.2, za = vm ? zc : zb; const dx = vm ? -cote[0] * 0.08 : 0.15;
          if (!vm) g.add(tuyau([[0.15, yb - 0.05, zb], [0.15, ya, zb]], r, M.grisClair));
          g.add(tuyau([[dx, ya, za], [dx, ya, -0.25]], r, M.grisClair), cyl(r * 1.5, 0.06, M.gris, dx, ya, -0.28, 'z'));
        }
        if (filtre) g.add(boite(0.2, 0.2, 0.16, M.blanc, vm ? 0 : 0.15, yb + 0.1, zb + 0.02));
        return g;
      }, `${typeF}${i}${kW}`);
    }
    if (i < nCh) {
      const pts: P3[] = vm ? [...bas, [X[i], haut, zb]] : [[X[i], yb, zb], [X[i], haut, zb]];
      if (vm && typeF === 'C13') pts.push([X[i], haut, 0]);
      fond.push(['tuyau', pts, r, 'fumee']);
    }
  }

  // Hydraulique : points de départ du réseau vers la droite.
  let dep: P3 | null = null, ret: P3 | null = null;
  const e = 0.045;
  if (vm && nCh) {
    const yd = cote[1] + 0.34, yr = cote[1] + 0.18, z = 0.6, dx = cote[0] * 0.27;
    for (let i = 0; i < nCh; i += 1) {
      fond.push(['tuyau', [[X[i] - dx, rac.dep, zc - 0.1], [X[i] - dx, rac.dep, z], [X[i] - dx, yd, z]], e, 'rouge'], ['tuyau', [[X[i] + dx, rac.ret + 0.06, zc - 0.1], [X[i] + dx, rac.ret + 0.06, z + 0.02], [X[i] + dx, yr, z + 0.02]], e, 'bleu']);
    }
    dep = [X[0] - dx, yd, z]; ret = [X[0] + dx, yr, z + 0.02];
  } else if (murales) {
    const z = pack ? 0.42 : 0.3, yd = pack ? 0.86 : 0.8, yr = pack ? 0.5 : 0.35;
    const n = pack ? nPack : places, xb = (pack ? X[n - 1] : X[0]) + (pack ? 0.62 : 0.55);
    if (pack) {
      const epais = iso ? 0.085 : 0.05, mc = iso ? M.isolant : M.fonte;
      poser(pack, 0, [0, 0, 0], () => {
        const g = new T.Group(), g0 = X[0] - 0.27, g1 = X[n - 1] + 0.27;
        for (const xx of [g0, g1]) g.add(boite(0.05, 2.15, 0.05, M.gris, xx, 1.075, 0.26), boite(0.05, 0.04, 0.5, M.gris, xx, 0.02, 0.3));
        for (const yy of [1.25, 2.1]) g.add(boite(g1 - g0, 0.05, 0.03, M.gris, (g0 + g1) / 2, yy, 0.27));
        for (const yy of [yd, yr]) { g.add(tuyau([[g0 + 0.05, yy, z], [xb, yy, z]], epais, mc)); g.add(cyl(epais + 0.02, 0.06, M.rouge, g0 + 0.05, yy, z, 'x'), cyl(epais + 0.02, 0.05, M.rouge, xb - 0.2, yy, z, 'x')); }
        for (let i = 0; i < n; i += 1) g.add(tuyau([[X[i] - 0.1, 1.18, z], [X[i] - 0.1, yd, z]], 0.024, M.fonte), tuyau([[X[i] + 0.1, 1.18, z + 0.1], [X[i] + 0.1, yr, z + 0.1], [X[i] + 0.1, yr, z]], 0.024, M.fonte), pompe(X[i] + 0.1, 1.02, z + 0.1));
        const b = dessin.bouteille(0.85, !!iso); b.position.set(xb, 0.28, z); g.add(b); return g;
      }, `${n}${iso ? 'i' : ''}`);
      if (iso) poser(iso, 0, [0, 0, 0], () => grp([yd, yr].map((yy) => tuyau([[X[0] - 0.15, yy, z], [xb - 0.25, yy, z]], 0.095, M.isolant))), `${n}`);
      texte(`Pack ${pack.id.split('-')[2]}${iso ? ' isolé' : ''}`, xb, 1.45, z, pack);
    } else if (solo) {
      poser(solo, 0, [0, 0, 0], () => grp(
        tuyau([[X[0] - 0.1, 1.18, z], [X[0] - 0.1, yd, z], [xb, yd, z]], 0.024, M.fonte), tuyau([[X[0] + 0.1, 1.18, z + 0.12], [X[0] + 0.1, yr, z + 0.12], [xb, yr, z + 0.12], [xb, yr, z]], 0.024, M.fonte), pompe(X[0] + 0.1, 0.85, z + 0.12, 1.1),
        (() => { const b = dessin.bouteille(0.75, true); b.position.set(xb, 0.2, z); b.scale.set(0.8, 1, 0.8); return b; })()));
      texte('Kit hydraulique', xb, 1.2, z, solo);
    } else {
      for (let i = 0; i < nCh; i += 1) fond.push(['tuyau', [[X[i] - 0.1, 1.18, z], [X[i] - 0.1, yd, z]], 0.025, 'rouge'], ['tuyau', [[X[i] + 0.1, 1.18, z + 0.1], [X[i] + 0.1, yr, z + 0.1]], 0.025, 'bleu']);
    }
    const db = pack || solo ? 0.1 : 0;
    dep = pack || solo ? [xb + db, yd, z] : [X[0] - 0.1, yd, z];
    ret = pack || solo ? [xb + db, yr, z] : [X[0] + 0.1, yr, z + 0.1];
    x = Math.max(x, pack || solo ? xb + 0.2 : x);
  }

  // Lignes des modules régulation et circulateurs : représentées par les modèles montés sur les réseaux.
  const reseaux = a.reseaux ?? [];
  const ligneDe = (id: string): LigneScene | undefined => (id ? actives.find((l) => l.id === id) : undefined);
  const supprimee = (id: string): boolean => !ligneDe(id);
  for (const l of actives) if (l.module) vus.add(l.key);
  if (reseaux.length && !(dep && ret) && !actives.some((l) => /^rubis-s?i-/.test(l.id))) {
    x = 0.55; dep = [x, 1.95, 0.5]; ret = [x, 1.77, 0.5];
    textes.push({ t: 'Depuis la chaufferie', p: [x, 2.05, 0.5], doux: 1 });
  }

  // Circuits à vanne 3 voies : départs à prévoir, le module est au tableau.
  const v3 = prendre((id) => /avs75|agu2550/.test(id));
  const n3 = v3 ? Math.min(12, Math.round(v3.qty)) : 0;
  const montes = dep && ret ? reseaux.slice(0, 8) : [];
  let finReseaux = 0;
  if (dep && ret && montes.length) {
    const D: P3 = dep, R: P3 = ret, z = D[2];
    // Collecteur haut : les réseaux descendent ; collecteur bas : ils montent.
    const sens: 1 | -1 = D[1] > 1.45 ? -1 : 1, bout = sens > 0 ? 2.75 : 0;
    x += 0.25;
    montes.forEach((r, i) => {
      const v = VANNE_PAR_ID.get(r.vanne), p = pompeDe(r.pompe);
      const idV = `reg-van:${r.vanne}`, lv = v && !supprimee(idV) ? ligneDe(idV) : undefined;
      const lp = p ? actives.find((l) => l.module === 'pompes' && l.id === `pompe:${r.pompe}`) : undefined;
      // Petits diamètres agrandis : la vanne et son servomoteur restent lisibles dans le local.
      const k = !v ? 1 : v.dn <= 32 ? 2.2 : v.dn <= 50 ? 1.9 : v.dn <= 80 ? 1.35 : 1, rv = v ? Math.max(0.02, (v.dn / 2000) * k + 0.003) : 0.025;
      const demi = !v ? 0.14 : 0.1 * k * (v.racc === 'bride' ? 1.97 + v.dn * 0.013 : 1.17 + v.dn * 0.011);
      const kp = 1.25, demiP = p && lp ? 0.1 * kp * ((p.entraxe || 220) / 200 + 1.25) : 0.1;
      const ecart = r.direct ? 0.34 : demi + 0.05, moteur = v ? 0.34 * k : 0.12;
      const xx = x + (sens > 0 ? moteur : ecart), xr = xx + sens * ecart;
      const yv = D[1] + sens * (demi + 0.08), fait = (y: number): number => y + sens * demi, yp = fait(yv) + sens * (demiP + 0.04);
      x += Math.max(ecart + moteur + 0.16, 0.55);
      finReseaux = Math.max(xx, xr);
      fond.push(['tuyau', [[xx, D[1], z], [xx, yv - sens * demi * (lv ? 0.97 : 0), z]], rv, 'rouge'], ['tuyau', [[xx, lv || r.direct ? fait(yv) : yv, z], [xx, yp - sens * demiP * (lp ? 0.97 : 0), z]], rv, 'orange'], ['tuyau', [[xx, yp + sens * demiP * (lp ? 0.97 : 0), z], [xx, bout, z]], rv, 'orange'],
        ['tuyau', [[xr, R[1], R[2]], [xr, bout, R[2]]], rv, 'bleu']);
      if (!r.direct) fond.push(['tuyau', [[xx + sens * (lv ? demi * 0.97 : 0), yv, z], [xr, yv, R[2]]], rv, 'bleu']);
      if (lv && v) poser(lv, i, [xx, yv, z], () => { const at = construireVanne(v, SERVO_PAR_ID.get(r.servo)); at.ouvrir?.(0.6); return monter(at, sens, k); }, `${v.id}|${r.servo}|${sens}`);
      else if (r.direct) fond.push(['tuyau', [[xx, yv, z], [xx, fait(yv), z]], rv, 'rouge']);
      else fond.push(['vanne', [xx, yv, z], [xr, yv, R[2]]]);
      if (lp && p) poser(lp, i, [xx, yp, z], () => monter(construirePompe(p), surTuyauVertical(p) ? 0 : sens, kp), `${p.id}|${sens}`);
      else fond.push(['vanne', [xx, yp, z], [xx, yp, z]]);
      textes.push({ t: lv || r.direct ? r.nom : `${r.nom}, vanne à prévoir`, p: [r.direct ? xx + 0.16 : (xx + xr) / 2, sens > 0 ? bout + 0.08 : 0.2, z + 0.2], ligne: (lv ?? lp)?.key });
    });
    x = Math.max(x, finReseaux + 0.1);
  }
  if (dep && ret && n3 && !montes.length) {
    x += 0.25;
    for (let i = 0; i < n3; i += 1) {
      const xx = x + i * 0.3, h1 = vm ? MUR : 2.4;
      fond.push(['tuyau', [[xx, dep[1], dep[2]], [xx, h1, dep[2]]], 0.025, 'rouge'], ['tuyau', [[xx + 0.11, ret[1], ret[2]], [xx + 0.11, h1, ret[2]]], 0.025, 'bleu'], ['vanne', [xx, dep[1] + (vm ? 0.22 : 0.5), dep[2]], [xx + 0.11, dep[1] + (vm ? 0.22 : 0.5), ret[2]]]);
    }
    x += (n3 - 1) * 0.3 + 0.2;
    textes.push({ t: n3 > 1 ? `${n3} circuits à prévoir` : '1 circuit à prévoir', p: [x - (n3 * 0.3) / 2, vm ? MUR + 0.05 : 2.45, dep[2]], doux: 1 });
  }

  // Rubis Evo et ballons.
  const rb = prendre((id) => /^rubis-s?i-/.test(id)), bl = prendre((id) => id.startsWith('ballon-'));
  const nR = nb(rb), nB = nb(bl);
  const atR = rb ? lireRubis(rb.id) : null, atB = bl ? lireBallon(bl.id) : null;
  const cr = (atR && RUBIS[serieRubis(atR.m)]) || RUBIS['0'], zr = 0.9;
  const XR: number[] = []; let chaud: P3 | null = null, froid: P3 | null = null;
  if (rb && atR) {
    const seul = !dep || !ret;
    x += seul ? 0.3 : 0.55;
    for (let i = 0; i < nR; i += 1) { XR.push(x + cr[0] / 2); x += cr[0] + 0.45; }
    x -= 0.45;
    if (seul) {
      dep = [XR[0] - 0.95, 1.9, 0.5]; ret = [XR[0] - 0.95, 1.72, 0.5];
      textes.push({ t: 'Vers chaufferie', p: [dep[0], 2, 0.5], doux: 1 });
    }
    const D = dep as P3, R = ret as P3;
    XR.forEach((xr, i) => {
      poser(rb, i, [xr, 0, zr], () => dessin.rubis(cr, atR));
      fond.push(['tuyau', [[xr - cr[0] * 0.3, D[1], D[2]], [xr - cr[0] * 0.3, cr[4], D[2]], [xr - cr[0] * 0.3, cr[4], zr]], 0.028, 'rouge'], ['tuyau', [[xr - cr[0] * 0.3 - 0.07, R[1], R[2]], [xr - cr[0] * 0.3 - 0.07, cr[3] + 0.03, R[2]], [xr - cr[0] * 0.3, cr[3] + 0.03, zr]], 0.028, 'bleu']);
    });
    texte(`Rubis Evo ${atR.m}${nR > 1 ? ` × ${nR}` : ''}`, (XR[0] + XR[nR - 1]) / 2, cr[1] + 0.12, zr + cr[2] * 0.6, rb);
    const hc: P3 = [XR[0] + cr[0] * 0.3, 1.5, 0.16], hf: P3 = [XR[0] + cr[0] * 0.3 + 0.08, 1.32, 0.16];
    chaud = hc; froid = hf;
    XR.forEach((xr) => fond.push(['tuyau', [[xr + cr[0] * 0.3, cr[4], zr], [xr + cr[0] * 0.3, cr[4], 0.16], [xr + cr[0] * 0.3, hc[1], 0.16]], 0.025, 'orange'], ['tuyau', [[xr + cr[0] * 0.3, cr[3] + 0.03, zr], [xr + cr[0] * 0.3 + 0.08, cr[3] + 0.03, 0.16], [xr + cr[0] * 0.3 + 0.08, hf[1], 0.16]], 0.025, 'vert']));
  }
  const XB: number[] = []; let cb: [number, number] = [0.85, 1.95], zb = 0;
  if (bl && atB) {
    cb = BALLON[atB.m] ?? cb; const c = cb; zb = 0.35 + cb[0] / 2;
    x += rb || places ? 0.5 : 0.2;
    for (let i = 0; i < nB; i += 1) { XB.push(x + cb[0] / 2); x += cb[0] + 0.35; }
    x -= 0.35;
    XB.forEach((xb, i) => {
      poser(bl, i, [xb, 0, zb], () => dessin.ballon(c, atB));
      if (chaud && froid) fond.push(['tuyau', [[xb, chaud[1], 0.16], [xb, chaud[1], 0.37]], 0.025, 'orange'], ['tuyau', [[xb + 0.1, froid[1], 0.16], [xb + 0.1, 0.35, 0.16], [xb + 0.1, 0.35, 0.37]], 0.025, 'vert']);
    });
    texte(`${atB.m}${nB > 1 ? ` × ${nB}` : ''}`, (XB[0] + XB[nB - 1]) / 2, cb[1] + 0.12, zb, bl);
  }
  if (chaud && froid) {
    const xs = x + 0.3;
    fond.push(['tuyau', [chaud, [xs, chaud[1], 0.16], [xs, 2.5, 0.16]], 0.028, 'orange'], ['tuyau', [froid, [xs + 0.12, froid[1], 0.16], [xs + 0.12, 2.5, 0.16]], 0.028, 'vert']);
    textes.push({ t: 'Réseau ECS', p: [xs + 0.06, 2.6, 0.16], doux: 1 });
    x = xs + 0.15;
  }
  // Collecteur de chauffage, jusqu'au dernier appareil qu'il alimente.
  if (dep && ret && (nCh || rb || finReseaux)) {
    const fin = Math.max(XR.length ? XR[nR - 1] - cr[0] * 0.3 : 0, finCh + 0.45, finReseaux, n3 && !montes.length ? finCh + 0.25 + n3 * 0.3 : 0, dep[0] + 0.5);
    fond.push(['tuyau', [dep, [fin, dep[1], dep[2]]], e, 'rouge'], ['tuyau', [ret, [fin, ret[1], ret[2]]], e, 'bleu']);
    if (!rb) x = Math.max(x, fin);
  }

  // Gaz.
  const reg = prendre((id) => id === 'reg-kit-reg300');
  if (nCh) {
    const yg = 2.85, zg = 0.06;
    fond.push(['tuyau', [[0.15, yg, zg], [X[nCh - 1] - cote[0] * 0.38, yg, zg]], 0.028, 'jaune']);
    for (let i = 0; i < nCh; i += 1) { const xg = X[i] - cote[0] * 0.38; fond.push(['tuyau', vm ? [[xg, yg, zg], [xg, cote[1] * 0.72, zg], [xg, cote[1] * 0.72, zc]] : [[xg, yg, zg], [xg, 1.1, zg], [xg, 1.1, zc + 0.15], [xg, 1.18, zc + 0.15]], 0.02, 'jaune']); }
  }
  if (reg) poser(reg, 0, [0.75, 2.85, 0.06], () => grp(cyl(0.05, 0.2, M.jaune, 0, 0, 0, 'x'), cyl(0.09, 0.07, M.jaune, 0, 0.09, 0), cyl(0.03, 0.1, M.gris, 0, 0.16, 0)));

  // Régulation : un boîtier par module sur le tableau, et les sondes à leur place.
  const mods: [LigneScene, number, 'bleu' | 'vert' | 'orange'][] = [];
  const parModule: [LigneScene | undefined, 'bleu' | 'vert' | 'orange'][] = [[prendre((id) => id === 'reg-oci345'), 'bleu'], [v3, 'vert'], [prendre((id) => id === 'reg-navipass'), 'orange']];
  for (const [l, m] of parModule) for (let i = 0; l && i < Math.min(12, Math.round(l.qty)); i += 1) mods.push([l, i, m]);
  if (mods.length) {
    const col = 5, rangs = Math.ceil(mods.length / col);
    fond.push(['tableau', [0.5, 1.62, 0.02], [0.78, rangs * 0.17 + 0.1, 0.04]]);
    mods.slice(0, 25).forEach(([l, i, m], k) => poser(l, i, [0.5 - 0.28 + (k % col) * 0.14, 1.62 + ((rangs - 1) / 2 - Math.floor(k / col)) * 0.17, 0.07], () => grp(boite(0.11, 0.13, 0.07, M.blanc, 0, 0, 0), boite(0.11, 0.035, 0.074, M[m], 0, 0.048, 0))));
    textes.push({ t: 'Modules de régulation', p: [0.5, 1.62 + rangs * 0.085 + 0.14, 0.06], doux: 1 });
  }
  const ext = prendre((id) => id === 'reg-qac34');
  if (ext) { poser(ext, 0, [-0.12, 2.2, 0.55], () => grp(boite(0.07, 0.14, 0.1, M.blanc, -0.035, 0, 0), boite(0.005, 0.03, 0.06, M.bleu, -0.073, 0.03, 0))); texte('Sonde extérieure', -0.16, 2.36, 0.55, ext); }
  const collier = (l: LigneScene | undefined, p: P3, m: Mat = M.vert): unknown => l && poser(l, 0, p, () => grp(cyl(0.062, 0.05, m, 0, 0, 0, 'x'), boite(0.06, 0.05, 0.06, M.blanc, 0, 0.075, 0)));
  const casc = prendre((id) => id === 'reg-qad36'), ecs = prendre((id) => id === 'reg-qaz36');
  const sonde = (l: LigneScene, p: P3, i = 0): unknown => poser(l, i, p, () => grp(cyl(0.022, 0.12, M.gris, 0, 0, 0.04, 'z'), boite(0.07, 0.07, 0.06, M.blanc, 0, 0, 0.11)));
  const surPipe: P3 = dep || [1, 1.5, 0.3];
  collier(casc, [Math.max(surPipe[0] + 0.25, finCh + 0.12), surPipe[1], surPipe[2]]);
  if (ecs) { if (bl) sonde(ecs, [XB[0] - cb[0] * 0.3, cb[1] * 0.62, zb + cb[0] * 0.4]); else collier(ecs, [Math.max(surPipe[0] + 0.4, finCh + 0.28), surPipe[1], surPipe[2]], M.orange); }
  const ke = prendre((id) => id === 'rubis-kit-eco'), ks = prendre((id) => id === 'rubis-kit-surveillance'), kb = prendre((id) => id === 'rubis-kit-bouclage');
  if (ke) { const p = bl ? [XB[0], zb + cb[0] / 2 - 0.02] : [rb ? XR[0] : 1, 1.7]; poser(ke, 0, [p[0] + (bl ? 0.28 * cb[0] : 0), 0, bl ? zb + cb[0] * 0.42 : p[1]], () => grp([0.28, 0.58].map((k) => boite(0.07, 0.07, 0.07, M.vert, 0, (bl ? cb[1] : 1) * k, 0.02)))); }
  if (ks) { if (rb) sonde(ks, [XR[0] - cr[0] * 0.3, cr[4] + 0.06, zr - 0.15]); else sonde(ks, [1, 1, 0.3]); }
  if (kb) collier(kb, chaud ? [x - 0.28, (froid as P3)[1], 0.16] : [1.3, 1, 0.3]);

  // Condensats.
  const neu = prendre((id) => id.startsWith('reg-neutra'));
  if (neu) {
    const g = neu.id.endsWith('210') ? [0.72, 0.3, 0.44] : [0.46, 0.24, 0.34];
    poser(neu, 0, [0.55, 0, 0.55], () => grp(boite(g[0], g[1], g[2], M.grisClair, 0, g[1] / 2, 0), boite(g[0] * 1.03, 0.035, g[2] * 1.03, M.bleuSocle, 0, g[1], 0), cyl(0.05, 0.03, M.noir2, g[0] * 0.25, g[1] + 0.03, 0)));
    texte(neu.id.endsWith('210') ? 'Neutra N 210' : 'Neutra N 70', 0.55, g[1] + 0.16, 0.6, neu);
    if (nCh) fond.push(['tuyau', [[0.55 + g[0] / 2, 0.14, 0.55], [X[nCh - 1], 0.14, 0.55], [X[nCh - 1], vm ? 0.14 : 1.1, 0.55]], 0.016, 'fumee']);
  }

  // Tout le reste (ajouts du tarif, lignes libres) : un carton par ligne.
  const reste = actives.filter((l) => !vus.has(l.key));
  const zp = 2.75, montrer = reste.slice(0, 12);
  if (montrer.length) {
    const cols = Math.min(4, montrer.length);
    fond.push(['palette', [1.25 + ((cols - 1) * 0.52) / 2 + 0.25, 0.06, zp], [cols * 0.52 + 0.06, 0.12, 0.5]]);
    montrer.forEach((l, i) => poser(l, 0, [1.5 + (i % 4) * 0.52, 0.12 + Math.floor(i / 4) * 0.31, zp], () => dessin.carton(i), `c${i}`));
    texte('Autres éléments du pack', 1.5 + ((cols - 1) * 0.52) / 2, 0.12 + Math.ceil(montrer.length / 4) * 0.31 + 0.12, zp);
  }
  return { pieces, fond, textes, large: Math.max(4.6, x + 0.5, montrer.length ? 3.9 : 0), prof: montrer.length ? 3.3 : Math.max(2.9, zc + cote[2] + 0.75), caches: reste.length - montrer.length, vide: actives.length === 0 };
}

export type VueInstallation = ReturnType<typeof creerVue>;

export function creerVue(hote: HTMLElement, { choisir }: { choisir: (o: Objet | null) => void }) {
  const renderer = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: false });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap;
  renderer.domElement.setAttribute('aria-label', 'Vue 3D de l’installation'); renderer.domElement.setAttribute('role', 'img');
  const couche = document.createElement('div'); couche.className = 'inst-etiquettes';
  hote.append(renderer.domElement, couche);
  const scene = new T.Scene(); scene.background = new T.Color(0xe7edf5);
  const cam = new T.PerspectiveCamera(30, 1, 0.1, 80);
  const ctl = new OrbitControls(cam, renderer.domElement);
  Object.assign(ctl, { enableDamping: true, dampingFactor: 0.12, maxPolarAngle: Math.PI / 2 - 0.03, minDistance: 1.2, maxDistance: 30 });
  { const pm = new T.PMREMGenerator(renderer), piece = new RoomEnvironment(); reflets = pm.fromScene(piece, 0.03).texture; piece.dispose(); pm.dispose(); }
  scene.add(new T.HemisphereLight(0xffffff, 0xb9c3d0, 2));
  const soleil = new T.DirectionalLight(0xffffff, 2.1); soleil.castShadow = true; soleil.shadow.mapSize.set(2048, 2048); soleil.shadow.bias = -0.0004; soleil.shadow.normalBias = 0.02; scene.add(soleil, soleil.target);
  const local = new T.Group(), reseau = new T.Group(), objets = new T.Group(), cadres = new T.Group(); scene.add(local, reseau, objets, cadres);

  const enPlace = new Map<string, { g: T.Group; sig: string; pos: P3 }>(); let plan: ReturnType<typeof implanter> = implanter([], { kW: 0, flue: 'B23' }), pret = false, touche = false, sel = '', voirTextes = true, premier = true, mort = false;
  const calme = matchMedia('(prefers-reduced-motion: reduce)');
  type Anim = { t0: number; ms: number; f: (u: number) => void; fin?: () => void };
  const anims = new Set<Anim>(); let demande = 0;
  const jeter = (g: T.Object3D): void => { g.traverse((o) => { (o as Partial<T.Mesh>).geometry?.dispose(); (o.userData.jeter as (() => void) | undefined)?.(); }); g.removeFromParent(); };
  const vider = (g: T.Object3D): void => { [...g.children].forEach(jeter); };
  const redessiner = (): void => { if (!demande && !mort) demande = requestAnimationFrame(image); };
  const animer = (ms: number, f: (u: number) => void, fin?: () => void): void => { if (calme.matches) { f(1); fin?.(); redessiner(); return; } anims.add({ t0: performance.now(), ms, f, fin }); redessiner(); };
  function image(t: number): void {
    demande = 0;
    for (const k of [...anims]) { const u = Math.min(1, Math.max(0, (t - k.t0) / k.ms)); k.f(1 - (1 - u) ** 3); if (u >= 1) { anims.delete(k); k.fin?.(); } }
    const bouge = ctl.update();
    renderer.render(scene, cam); placerTextes();
    if (anims.size || bouge) redessiner();
  }
  ctl.addEventListener('start', () => { touche = true; }); ctl.addEventListener('change', redessiner);

  const spans: { el: HTMLSpanElement; p: P3; larg?: number }[] = [];
  function placerTextes(): void {
    const w = hote.clientWidth, h = hote.clientHeight, v = new T.Vector3(); const pris: [number, number, number][] = [];
    for (const s of spans) {
      v.set(...s.p).project(cam);
      let x = ((v.x + 1) / 2) * w, y = ((1 - v.y) / 2) * h;
      const lw = s.larg ||= s.el.offsetWidth; const dehors = v.z > 1 || x < 0 || x > w || y < 12 || y > h;
      x = Math.min(w - lw / 2 - 4, Math.max(lw / 2 + 4, x));
      const gene = pris.some(([a, b, c]) => Math.abs(a - x) < (c + lw) / 2 + 4 && Math.abs(b - y) < 22);
      const cache = dehors || gene || !voirTextes; s.el.style.visibility = cache ? 'hidden' : 'visible';
      if (!cache) { pris.push([x, y, lw]); s.el.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px) translate(-50%, -100%)`; }
    }
  }
  function ecrireTextes() {
    couche.replaceChildren(); spans.length = 0;
    for (const t of [...plan.textes].sort((a, b) => (a.doux || 0) - (b.doux || 0))) {
      const el = document.createElement('span'); el.textContent = t.t; if (t.doux) el.className = 'doux'; if (t.ligne && t.ligne === sel) el.className = 'on';
      couche.append(el); spans.push({ el, p: t.p });
    }
  }
  const DIR: Record<VueScene, P3> = { ensemble: [-0.3, 0.3, 1], face: [0, 0.06, 1], dessus: [0, 1, 0.02] };
  function cadrer(vue: VueScene = 'ensemble', doux = true): void {
    const { large, prof } = plan; const but = new T.Vector3(large / 2 - 0.05, vue === 'dessus' ? 0 : 1.42, vue === 'dessus' ? prof / 2 : prof * 0.35);
    const dir = new T.Vector3(...DIR[vue]).normalize(); const coins: T.Vector3[] = [];
    for (const x of [-0.25, large]) for (const y of [0, 3.3]) for (const z of [0, prof]) if (!(y > 1 && z > 0) || vue === 'dessus') coins.push(new T.Vector3(x, y, z));
    const c = cam.clone(); let a = 1, b = 60;
    for (let i = 0; i < 24; i += 1) { const m = (a + b) / 2; c.position.copy(but).addScaledVector(dir, m); c.lookAt(but); c.updateMatrixWorld(); const ok = coins.every((p) => { const q = p.clone().project(c); return q.z < 1 && Math.abs(q.x) < 0.97 && Math.abs(q.y) < 0.95; }); if (ok) b = m; else a = m; }
    const pos = but.clone().addScaledVector(dir, b), p0 = cam.position.clone(), t0 = ctl.target.clone(); touche = false;
    const f = (u: number): void => { cam.position.lerpVectors(p0, pos, u); ctl.target.lerpVectors(t0, but, u); };
    if (doux) animer(450, f); else { f(1); redessiner(); }
  }
  const cadre = (g: T.Object3D, couleur: number): T.BoxHelper => { const b = new T.BoxHelper(g, couleur); (b.material as T.Material).depthTest = false; b.renderOrder = 9; return b; };
  function encadrer(ligne: string, couleur: number): void {
    for (const g of objets.children) if (g.userData.ligne === ligne && !g.userData.part) cadres.add(cadre(g, couleur));
  }
  const marquer = (): void => { [...cadres.children].filter((b) => !b.userData.duree).forEach(jeter); if (sel) encadrer(sel, 0x1f5fe0); ecrireTextes(); redessiner(); };

  function dresserLocal() {
    vider(local); const { large, prof } = plan;
    const sol = boite(large + 0.12, 0.1, prof + 0.12, M.sol, large / 2 - 0.06, -0.05, prof / 2 - 0.06); sol.castShadow = false;
    const fondM = boite(large + 0.12, MUR, 0.12, M.mur, large / 2 - 0.06, MUR / 2, -0.06), cote = boite(0.12, MUR, 1.5, M.mur, -0.06, MUR / 2, 0.75);
    // Les murs se dessinent avant les tuyaux transparents, sinon ils les voilent.
    fondM.renderOrder = cote.renderOrder = -1;
    const pts: number[] = []; for (let x = 0; x <= large + 1e-6; x += 0.5) pts.push(x, 0.002, 0, x, 0.002, prof); for (let z = 0; z <= prof + 1e-6; z += 0.5) pts.push(0, 0.002, z, large, 0.002, z);
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(pts, 3));
    local.add(sol, fondM, cote, new T.LineSegments(geo, new T.LineBasicMaterial({ color: 0xc4ceda })));
    soleil.position.set(large * 0.1 - 1.5, 7, prof + 4.5); soleil.target.position.set(large / 2, 0.8, 0.8);
    const k = Math.max(large, 4) * 0.62 + 1; Object.assign(soleil.shadow.camera, { left: -k, right: k, top: k, bottom: -k, near: 0.5, far: 30 }); soleil.shadow.camera.updateProjectionMatrix();
  }
  function maj(lignes: LigneScene[], a: ReglagesScene): InfoScene {
    const avant = pret ? plan : null; pret = true; plan = implanter(lignes, a);
    [...cadres.children].filter((b) => b.userData.duree).forEach(jeter);
    const taille = !avant || Math.abs(avant.large - plan.large) > 0.01 || Math.abs(avant.prof - plan.prof) > 0.01;
    if (taille) dresserLocal();
    vider(reseau);
    for (const f of plan.fond) {
      if (f[0] === 'tuyau') reseau.add(tuyau(f[1], f[2], V[f[3]]));
      else if (f[0] === 'vanne') reseau.add(maille(new T.OctahedronGeometry(0.075), V.rouge, ...f[1]), cyl(0.05, 0.1, V.bleu, ...f[2]));
      else reseau.add(boite(...f[2], f[0] === 'tableau' ? M.gris : M.bois, ...f[1]));
    }
    const gardes = new Set<string>();
    for (const k of plan.pieces) {
      gardes.add(k.cle); const vieux = enPlace.get(k.cle); const geoSig = `${k.sig}|${plan.pieces.length && k.pos.every((v) => v === 0) ? JSON.stringify(a) + plan.large : ''}|${a.flue}${a.kW}`;
      if (vieux && vieux.sig === geoSig) {
        if (vieux.pos.join() !== k.pos.join()) { const p0 = vieux.g.position.clone(), p1 = new T.Vector3(...k.pos); vieux.pos = k.pos; animer(400, (u) => { vieux.g.position.lerpVectors(p0, p1, u); }, marquer); }
        continue;
      }
      if (vieux) jeter(vieux.g);
      const g = k.fab(); g.userData = { ligne: k.ligne, nom: k.nom, ref: k.ref }; g.position.set(...k.pos); objets.add(g);
      enPlace.set(k.cle, { g, sig: geoSig, pos: k.pos });
      if (!vieux && !premier) animer(520, (u) => { g.scale.setScalar(0.55 + 0.45 * u); g.position.y = (enPlace.get(k.cle)?.pos[1] ?? k.pos[1]) + (1 - u) * 0.5; }, () => {
        if (g.userData.part || !g.parent) return; const b = cadre(g, 0x12a150); b.userData.duree = 1; cadres.add(b); redessiner(); setTimeout(() => { jeter(b); redessiner(); }, 2000);
      });
    }
    for (const [cle, o] of enPlace) if (!gardes.has(cle)) { enPlace.delete(cle); o.g.userData.part = true; animer(220, (u) => o.g.scale.setScalar(Math.max(0.01, 1 - u)), () => jeter(o.g)); }
    marquer();
    if (premier) { mesurer(); cadrer('ensemble', false); } else if (taille && !touche) cadrer();
    premier = false; return { caches: plan.caches, vide: plan.vide };
  }

  // Un clic sans glissement désigne l'objet.
  const rayon = new T.Raycaster(); let bas: [number, number] | null = null;
  const viser = (ev: PointerEvent): Objet | undefined => {
    const r = renderer.domElement.getBoundingClientRect();
    rayon.setFromCamera(new T.Vector2(((ev.clientX - r.left) / r.width) * 2 - 1, 1 - ((ev.clientY - r.top) / r.height) * 2), cam);
    let o: T.Object3D | null | undefined = rayon.intersectObjects(objets.children, true)[0]?.object; while (o && o.parent !== objets) o = o.parent; return o?.userData as Objet | undefined;
  };
  renderer.domElement.addEventListener('pointerdown', (ev) => { bas = [ev.clientX, ev.clientY]; });
  renderer.domElement.addEventListener('pointerup', (ev) => { if (bas && Math.hypot(ev.clientX - bas[0], ev.clientY - bas[1]) < 5) choisir(viser(ev) || null); bas = null; });
  renderer.domElement.addEventListener('pointermove', (ev) => { if (!ev.buttons && ev.pointerType === 'mouse') { const u = viser(ev); renderer.domElement.style.cursor = u ? 'pointer' : 'grab'; renderer.domElement.title = u ? `${u.nom}${u.ref ? ` (${u.ref})` : ''}` : ''; } });

  function mesurer() {
    const w = Math.max(1, hote.clientWidth), h = Math.max(1, hote.clientHeight);
    renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
  }
  const ro = new ResizeObserver(() => { if (!hote.clientWidth || !pret) return; mesurer(); if (!touche) cadrer('ensemble', false); redessiner(); }); ro.observe(hote);
  return {
    maj, cadrer,
    selectionner(l: string) { sel = l; if (pret) marquer(); },
    textes(v: boolean) { voirTextes = v; redessiner(); },
    image(): Promise<Blob | null> { const etait = cadres.visible; cadres.visible = false; renderer.render(scene, cam); const c = document.createElement('canvas'); c.width = renderer.domElement.width; c.height = renderer.domElement.height; c.getContext('2d')?.drawImage(renderer.domElement, 0, 0); cadres.visible = etait; redessiner(); return new Promise((ok) => c.toBlob(ok, 'image/png')); },
    /** Objets en place, pour les contrôles automatiques. */
    etat: () => ({ objets: objets.children.filter((g) => !g.userData.part).map((g) => ({ ligne: g.userData.ligne, b: new T.Box3().setFromObject(g) })), appels: renderer.info.render.calls }),
    detruire() { mort = true; cancelAnimationFrame(demande); ro.disconnect(); ctl.dispose(); vider(local); vider(reseau); vider(objets); vider(cadres); soleil.shadow.map?.dispose(); renderer.dispose(); hote.replaceChildren(); },
  };
}
