import * as THREE from 'three';
import type { Atelier, V3 } from '../pompes/outils3d';
import type { SerieServo } from './donnees';
import { prisme } from './fonte3d';

/** Servomoteurs, d'après les photos du catalogue (p. 122 et 127 à 138). Origine : tête de la vanne, axe de tige Y. */

const BLANC = 0xcfd2d0;
const GRIS = 0xc3c7c9;
const ANTHRACITE = 0x3a3f43;
const NOIR = 0x1c1e21;
const BLEU = 0x3f74bd;
const BLEU_GRIS = 0x8ea7b6;
const ALU = 0xb7bdc1;
const OR = 0xd9b25a;
const ORANGE = 0xe8681a;

type Dessin = { h: number; /** Partie mobile : reçoit l'ouverture. */ bouger?: (o: number) => void };

const fils = (a: Atelier, g: THREE.Object3D, p: V3, dir: [number, number], c = 0x2a2d30, l = 1.15): void => {
  const [dx, dz] = dir;
  a.tube(g, [p, [p[0] + dx * 0.35, p[1], p[2] + dz * 0.35], [p[0] + dx * 0.75 * l, p[1] - 0.18, p[2] + dz * 0.75 * l], [p[0] + dx * l, p[1] - 0.75, p[2] + dz * l * 1.05]], 0.042, a.mat(c, 'caoutchouc', false), 30);
};
const presseEtoupe = (a: Atelier, g: THREE.Object3D, p: V3, rot: V3, c = NOIR): void => {
  const o = new THREE.Group();
  o.position.set(...p);
  o.rotation.set(...rot);
  g.add(o);
  a.mesh(o, new THREE.CylinderGeometry(0.1, 0.1, 0.08, 6), a.mat(c, 'plastique', false), [0, 0.04, 0]);
  a.tour(o, [[0.085, 0.08], [0.085, 0.16], [0.055, 0.22], [0.045, 0.22]], a.mat(c, 'plastique', false));
};
/** Étrier à deux jambes nervurées, de la vanne au moteur. */
function etrier(a: Atelier, g: THREE.Object3D, h: number, bas: number, haut: number, couleur: number, pied: number, crans: number): void {
  const m = a.mat(couleur, 'metal', false);
  for (const s of [-1, 1]) {
    a.tube(g, [[s * bas, 0.16, 0], [s * (bas + 0.03), h * 0.35, 0], [s * haut, h, 0]], 0.066, m, 14);
    for (const z of [-0.07, 0.07]) a.tube(g, [[s * bas, 0.16, z], [s * (bas + 0.03), h * 0.35, z], [s * haut, h, z]], 0.04, m, 14);
    for (let i = 0; i < crans; i += 1) {
      const t = (i + 0.7) / crans;
      a.boite(g, [0.1, 0.022, 0.2], 0.008, m, [s * (bas + (haut - bas) * t ** 1.3 + 0.045), 0.2 + (h - 0.25) * t, 0]);
    }
  }
  const p = a.mat(pied, pied === BLEU ? 'peinture' : 'metal', false);
  a.tour(g, [[bas * 0.52, 0], [bas * 0.95, 0], [bas * 1.06, 0.05], [bas * 1.06, 0.2], [bas * 0.9, 0.27], [bas * 0.52, 0.27], [bas * 0.52, 0]], p);
  a.boite(g, [bas * 0.9, 0.2, 0.22], 0.04, p, [0, 0.13, bas * 0.95]);
  a.mesh(g, new THREE.CylinderGeometry(0.05, 0.05, 0.1, 6), a.mat(0xd9dde0, 'metal', false), [0, 0.13, bas * 0.95 + 0.14], [Math.PI / 2, 0, 0]);
}
/** Accouplement mobile entre tige de vanne et tige de moteur, avec index de course. */
function accouplement(a: Atelier, g: THREE.Object3D, y: number, h: number, course: number, r: number): (o: number) => void {
  const m = new THREE.Group();
  g.add(m);
  a.cyl(m, r, 0.2, a.mat(OR, 'laiton', false), [0, y, 0]);
  a.mesh(m, new THREE.CylinderGeometry(r * 1.35, r * 1.35, 0.08, 6), a.mat(0xd9dde0, 'metal', false), [0, y - 0.13, 0]);
  a.cyl(m, r * 0.5, h, a.mat(0xe2e5e7, 'metal', false), [0, y + h / 2, 0]);
  a.boite(m, [0.3, 0.03, 0.05], 0.01, a.mat(0xd3202e, 'peinture', false), [0.17, y, 0.02]);
  return (o) => { m.position.y = o * course; };
}

/** Coque des séries SAS, SAX, SAV et SAL : capot clair, ceinture sombre, bague dorée et bouton bleu. */
function coqueSiemens(a: Atelier, g: THREE.Object3D, y: number, w: number, d: number, h: number, ref: string, noir: boolean): void {
  const plan = (k: number): [number, number][] => [[-w * 0.5, -d * 0.5], [w * 0.5, -d * 0.5], [w * 0.5, d * 0.28], [w * 0.3, d * 0.5], [-w * 0.3, d * 0.5], [-w * 0.5, d * 0.28]].map(([x, z]) => [x * k, z * k]);
  const clair = a.mat(BLANC, 'plastique', false);
  a.mesh(g, prisme(plan(1.03), h * 0.36, 0.03, 1.02, 0.1), a.mat(ANTHRACITE, 'plastique', false), [0, y, 0]);
  a.mesh(g, prisme(plan(1), h * 0.5, 0.05, 0.96, 0.12), clair, [0, y + h * 0.36, 0]);
  a.mesh(g, prisme(plan(0.9), h * 0.1, 0.04, 0.94, 0.14), clair, [0, y + h * 0.85, 0]);
  const yh = y + h * 0.94;
  const r = w * 0.36;
  a.tour(g, [[0, yh], [r * 1.16, yh], [r * 1.16, yh + 0.035], [r * 1.02, yh + 0.055], [r * 1.02, yh + 0.08], [0, yh + 0.08]], a.mat(OR, 'laiton', false));
  const b = a.mat(noir ? ANTHRACITE : BLEU, 'plastique', false);
  a.tour(g, [[0, yh + 0.07], [r * 0.98, yh + 0.07], [r, yh + 0.1], [r, yh + 0.17], [r * 0.93, yh + 0.21], [0, yh + 0.21]], b);
  for (const s of [-1, 0, 1]) { const q = a.boite(g, [r * 0.42, 0.14, 0.13], 0.035, b, [Math.sin(s * 2.1) * r * 0.9, yh + 0.16, Math.cos(s * 2.1) * r * 0.9]); q.rotation.y = s * 2.1; }
  a.cyl(g, r * 0.42, 0.03, a.mat(NOIR, 'plastique', false), [0, yh + 0.215, 0]);
  const zf = d * 0.5;
  a.texte(g, 'SIEMENS', w * 0.42, 0.1, [0, y + h * 0.66, zf * 0.99 + 0.004], { encre: '#0f8f98' });
  a.texte(g, ref, w * 0.5, 0.085, [0, y + h * 0.18, zf * 1.04 + 0.004], { encre: '#e9edf0', gras: 600 });
  const led = new THREE.Mesh(new THREE.SphereGeometry(0.022, 12, 8), new THREE.MeshBasicMaterial({ color: 0x39e07a }));
  led.position.set(w * 0.2, y + h * 0.5, zf + 0.0);
  g.add(led);
  presseEtoupe(a, g, [w * 0.51, y + h * 0.18, -d * 0.16], [0, 0, -Math.PI / 2]);
  fils(a, g, [w * 0.51 + 0.2, y + h * 0.18, -d * 0.16], [1, -0.35]);
}
function jupe(a: Atelier, g: THREE.Object3D, y: number, r: number, h: number): void {
  const m = a.mat(0x6d7275, 'plastique', false);
  a.tour(g, [[r * 0.3, y - h], [r * 0.56, y - h], [r * 0.62, y - h + 0.03], [r, y]], m);
  const im = new THREE.InstancedMesh(new THREE.BoxGeometry(0.06, h * 0.8, 0.035), a.mat(0x585d60, 'plastique', false), 26);
  const o = new THREE.Object3D();
  for (let i = 0; i < 26; i += 1) { const t = (i / 26) * Math.PI * 2; o.position.set(Math.cos(t) * r * 0.84, y - h * 0.46, Math.sin(t) * r * 0.84); o.rotation.set(0, -t, -0.36); o.updateMatrix(); im.setMatrixAt(i, o.matrix); }
  g.add(im);
}

/** Vérin électrohydraulique SKD, SKB, SKC. */
function hydraulique(a: Atelier, g: THREE.Object3D, ref: string, k: number): Dessin {
  const hy = 1.05 * k;
  etrier(a, g, hy, 0.25, 0.42, 0xc8cdd0, 0xc8cdd0, 11);
  const bouger = accouplement(a, g, 0.36, hy - 0.2, 0.22, 0.085);
  const c = a.mat(BLEU_GRIS, 'peinture', false);
  const R = 0.64;
  const H = 1.75 * k;
  a.tour(g, [[0, hy - 0.03], [0.2, hy - 0.03], [0.24, hy], [R * 0.86, hy], [R, hy + 0.12], [R, hy + H * 0.8], [R * 0.985, hy + H * 0.81], [R * 0.985, hy + H * 0.84], [R * 1.02, hy + H * 0.85], [R * 1.02, hy + H * 0.95], [R * 0.93, hy + H], [0, hy + H]], c);
  a.ailettes(g, 40, R * 1.0, 0.045, H * 0.09, hy + H * 0.9, c, 0.035);
  a.cyl(g, R * 0.62, 0.04, a.mat(0x7c95a4, 'peinture', false), [0, hy + H + 0.015, 0]);
  const b = a.mat(BLEU, 'plastique', false);
  a.boite(g, [1.02, 1.12 * k, 0.62], 0.07, b, [-0.14, hy + 0.72 * k, 0.52]);
  a.boite(g, [0.98, 0.05, 0.64], 0.02, a.mat(0x5d87bb, 'plastique', false), [-0.14, hy + 0.98 * k, 0.525]);
  a.texte(g, 'SIEMENS', 0.46, 0.1, [-0.3, hy + 1.14 * k, 0.836]);
  a.texte(g, ref, 0.5, 0.1, [-0.14, hy + 0.42 * k, 0.836], { encre: '#eaf1f8', gras: 600 });
  a.boite(g, [0.1, 0.55, 0.05], 0.02, a.mat(0xf4f6f7, 'plastique', false), [0.55, hy + 0.55 * k, 0.33]);
  presseEtoupe(a, g, [-0.35, hy + 0.17 * k, 0.55], [Math.PI, 0, 0]);
  presseEtoupe(a, g, [0.05, hy + 0.17 * k, 0.55], [Math.PI, 0, 0]);
  fils(a, g, [-0.65, hy + 0.3 * k, 0.5], [-1, 0.2]);
  return { h: hy + H, bouger };
}

/** Servomoteur rotatif : boîtier à plat sur l'axe, levier manuel. */
function rotatif(a: Atelier, g: THREE.Object3D, ref: string, L: number, l: number, e: number, couleur: number, panneau: number, marque: string, mat: 'plastique' | 'peinture' = 'plastique'): Dessin {
  const hs = 0.42;
  a.cyl(g, 0.2, 0.16, a.mat(NOIR, 'plastique', false), [0, 0.08, 0]);
  for (const s of [-1, 1]) a.boite(g, [0.1, hs, 0.34], 0.03, a.mat(0x8d9498, 'metal', false), [s * 0.26, hs / 2, 0]);
  a.boite(g, [0.75, 0.06, 0.62], 0.02, a.mat(0x8d9498, 'metal', false), [0, hs, 0]);
  const c = a.mat(couleur, mat, false);
  const xc = L / 2 - l * 0.55;
  a.boite(g, [L, e * 0.5, l], 0.06, a.mat(ALU, 'metal', false), [xc, hs + e * 0.28, 0]);
  a.boite(g, [L * 0.985, e * 0.62, l * 0.985], 0.1, c, [xc, hs + e * 0.68, 0]);
  const yh = hs + e * 0.99;
  a.boite(g, [L * 0.45, 0.02, l * 0.74], 0.01, a.mat(panneau, 'plastique', false), [xc + L * 0.2, yh, 0]);
  a.texte(g, marque, l * 0.5, 0.12, [xc + L * 0.14, yh + 0.014, -l * 0.12], { rot: [-Math.PI / 2, 0, 0] });
  a.texte(g, ref, l * 0.62, 0.12, [xc + L * 0.2, yh + 0.014, l * 0.14], { rot: [-Math.PI / 2, 0, 0], gras: 600 });
  // Échelle de position et levier.
  a.mesh(g, new THREE.RingGeometry(l * 0.34, l * 0.43, 40, 1, Math.PI * 0.5, Math.PI), a.mat(0xf3f4f4, 'plastique', false), [0, yh + 0.006, 0], [-Math.PI / 2, 0, 0]);
  const lev = new THREE.Group();
  lev.position.y = yh;
  g.add(lev);
  const n = a.mat(NOIR, 'plastique', false);
  a.cyl(lev, 0.17, 0.22, n, [0, 0.1, 0]);
  a.mesh(lev, prisme([[-0.1, -0.12], [0.1, -0.12], [0.06, 0.95], [-0.06, 0.95]], 0.1, 0.03, 0.96, 0.05), n, [0, 0.13, 0]);
  a.cyl(lev, 0.06, 0.03, a.mat(0xd9dde0, 'metal', false), [0, 0.24, 0]);
  a.boite(g, [0.1, 0.12, 0.16], 0.02, a.mat(0xd3202e, 'plastique', false), [xc + L * 0.5, hs + e * 0.5, l * 0.22]);
  fils(a, g, [xc + L * 0.5, hs + e * 0.35, -l * 0.15], [1, -0.2]);
  return { h: yh + 0.25, bouger: (o) => { lev.rotation.y = Math.PI * 0.5 + o * Math.PI * 0.5; } };
}

function sql(a: Atelier, g: THREE.Object3D, ref: string, k: number): Dessin {
  const n = a.mat(0x24272a, 'fonte', false);
  a.cyl(g, 0.42 * k, 0.12 * k, n, [0, 0.06 * k, 0]);
  a.boite(g, [0.95 * k, 0.5 * k, 0.9 * k], 0.1, n, [0, 0.36 * k, 0]);
  for (const s of [-1, 1]) a.cyl(g, 0.16 * k, 0.5 * k, n, [s * 0.44 * k, 0.36 * k, 0.3 * k]);
  a.cyl(g, 0.2 * k, 0.5 * k, n, [0.65 * k, 0.36 * k, 0], 'x');
  const c = a.mat(0x8c99a3, 'peinture', false);
  const R = 0.72 * k;
  const y = 0.62 * k;
  a.tour(g, [[0, y], [R * 1.08, y], [R * 1.08, y + 0.1 * k], [R, y + 0.13 * k], [R * 0.97, y + 0.72 * k], [R * 0.86, y + 0.84 * k], [0, y + 0.88 * k]], c);
  a.couronne(g, 6, R * 1.02, 0.045, 0.06, y + 0.13 * k, a.mat(0xd9dde0, 'metal', false));
  a.texte(g, 'SIEMENS', 0.5 * k, 0.11 * k, [0, y + 0.52 * k, R * 0.985]);
  a.texte(g, ref, 0.5 * k, 0.1 * k, [0, y + 0.32 * k, R * 1.0], { encre: '#eef2f5', gras: 600 });
  const ind = new THREE.Group();
  ind.position.y = y + 0.9 * k;
  g.add(ind);
  a.cyl(ind, 0.2 * k, 0.08 * k, n, [0, 0, 0]);
  a.boite(ind, [0.34 * k, 0.05, 0.09 * k], 0.015, a.mat(0xe34a2c, 'peinture', false), [0, 0.06 * k, 0]);
  const vol = new THREE.Group();
  vol.position.set(1.12 * k, 0.36 * k, 0);
  vol.rotation.z = -Math.PI / 2;
  g.add(vol);
  a.mesh(vol, new THREE.TorusGeometry(0.4 * k, 0.05 * k, 12, 40), n, [0, 0, 0], [Math.PI / 2, 0, 0]);
  for (let i = 0; i < 3; i += 1) { const r = a.boite(vol, [0.78 * k, 0.05 * k, 0.08 * k], 0.02, n); r.rotation.y = (i / 3) * Math.PI; }
  a.cyl(vol, 0.08 * k, 0.3 * k, n, [0, -0.15 * k, 0]);
  a.cyl(vol, 0.055 * k, 0.28 * k, n, [0.34 * k, 0.16 * k, 0]);
  presseEtoupe(a, g, [-0.5 * k, 0.32 * k, 0.05], [0, 0, Math.PI / 2]);
  fils(a, g, [-0.5 * k - 0.2, 0.32 * k, 0.05], [-1, 0.3]);
  return { h: y + 0.95 * k, bouger: (o) => { ind.rotation.y = -o * Math.PI * 0.5; vol.rotation.x = o * Math.PI * 4; } };
}

const ecrouMolete = (a: Atelier, g: THREE.Object3D, r: number, h: number, c: number): void => { a.cyl(g, r, h, a.mat(c, c === NOIR ? 'plastique' : 'metal', false), [0, h / 2, 0]); a.ailettes(g, 30, r, 0.03, h * 0.8, h / 2, a.mat(c, c === NOIR ? 'plastique' : 'metal', false), 0.03); };

export function servo3D(a: Atelier, g: THREE.Object3D, s: SerieServo, ref: string): Dessin {
  switch (s) {
    case 'SAS': case 'SASR': {
      ecrouMolete(a, g, 0.19, 0.2, 0xaab0b4);
      a.cyl(g, 0.24, 0.16, a.mat(ALU, 'metal', false), [0, 0.26, 0]);
      if (s === 'SASR') a.boite(g, [0.72, 0.5, 0.84], 0.07, a.mat(0xb9bdbf, 'plastique', false), [0, 0.56, 0]);
      const y = s === 'SASR' ? 0.78 : 0.32;
      coqueSiemens(a, g, y, 0.84, 1.06, 0.98, ref, s === 'SASR');
      return { h: y + 1.15 };
    }
    case 'SAX': case 'SAV': {
      const k = s === 'SAV' ? 1.22 : 1;
      const hy = 1.18 * k;
      etrier(a, g, hy, 0.25 * (k > 1 ? 1.1 : 1), 0.44 * k, 0x6d7275, BLEU, 10);
      const bouger = accouplement(a, g, 0.38, hy - 0.35, 0.22, 0.08);
      if (k === 1) jupe(a, g, hy + 0.03, 0.5, 0.42); else a.tour(g, [[0, hy * 0.5], [0.26, hy * 0.5], [0.32, hy * 0.62], [0.42, hy + 0.02], [0, hy + 0.02]], a.mat(0x80868a, 'metal', false));
      coqueSiemens(a, g, hy, 1.24 * (k > 1 ? 1.08 : 1), 1.42, 0.98, ref, false);
      return { h: hy + 1.15, bouger };
    }
    case 'SAL10': case 'SAL10F': case 'SAL20': case 'SAL40': {
      a.cyl(g, 0.3, 0.14, a.mat(ALU, 'metal', false), [0, 0.07, 0]);
      a.couronne(g, 4, 0.24, 0.045, 0.06, 0.16, a.mat(0xd9dde0, 'metal', false), Math.PI / 4);
      jupe(a, g, 0.55, 0.52, 0.42);
      coqueSiemens(a, g, 0.53, 1.24, 1.42, 0.98, ref, false);
      return { h: 1.7 };
    }
    case 'SKD': return hydraulique(a, g, ref, 1);
    case 'SKB': return hydraulique(a, g, ref, 1.1);
    case 'SKC': return hydraulique(a, g, ref, 1.28);
    case 'SQL25': case 'SQL40': return sql(a, g, ref, 1.05);
    case 'SQL100': return sql(a, g, ref, 1.3);
    case 'SQL400': return sql(a, g, ref, 1.65);
    case 'SQL1200': return sql(a, g, ref, 2.05);
    case 'G2': return rotatif(a, g, ref, 1.37, 0.68, 0.6, BLANC, 0x4f86b3, 'SIEMENS');
    case 'G5': return rotatif(a, g, ref, 1.37, 0.68, 0.6, BLANC, 0x2f62ad, 'SIEMENS');
    case 'G7': return rotatif(a, g, ref, 1.9, 0.8, 0.62, BLANC, 0x477fa8, 'SIEMENS');
    case 'G10': return rotatif(a, g, ref, 1.55, 0.71, 0.64, GRIS, 0x8a9297, 'SIEMENS');
    case 'SSBH': case 'SSB1': {
      ecrouMolete(a, g, 0.23, 0.26, NOIR);
      const c = a.mat(0x5d6b7c, 'plastique', false);
      a.boite(g, [0.55, 0.36, 0.5], 0.08, c, [0.05, 0.42, 0]);
      a.boite(g, [1.15, 0.38, 0.6], 0.07, c, [0.25, 0.72, 0]);
      a.boite(g, [1.17, 0.3, 0.62], 0.08, a.mat(0x6d7c8e, 'plastique', false), [0.25, 1.02, 0]);
      const d = a.cyl(g, 0.16, 0.04, a.mat(NOIR, 'plastique', false), [0, 1.18, 0]);
      const t = a.boite(g, [0.24, 0.03, 0.05], 0.01, a.mat(0xf3f4f4, 'plastique', false), [0, 1.21, 0]);
      a.texte(g, 'SIEMENS', 0.4, 0.09, [0.2, 1.02, 0.313]);
      a.texte(g, ref, 0.55, 0.1, [0.25, 0.72, 0.303], { encre: '#eaf1f8', gras: 600 });
      fils(a, g, [0.83, 0.98, 0], [1, 0.1]);
      return { h: 1.25, bouger: (o) => { d.rotation.y = t.rotation.y = o * Math.PI; } };
    }
    case 'SSA': case 'SAY': case 'SFP': case 'SSP': case 'SFA': {
      const k = s === 'SAY' ? 1.35 : 1;
      ecrouMolete(a, g, 0.2 * k, 0.2, s === 'SFP' ? NOIR : 0xdfe2e3);
      const c = a.mat(0xd3d6d4, 'plastique', false);
      a.mesh(g, prisme([[-0.26, -0.26], [0.26, -0.26], [0.26, 0.26], [-0.26, 0.26]].map(([x, z]) => [x * k, z * k] as [number, number]), 0.3, 0.05, 1.12, 0.14), c, [0, 0.18, 0]);
      a.boite(g, [0.92 * k, 0.78 * k, 0.6 * k], 0.1, c, [0.14 * k, 0.45 + 0.4 * k, 0]);
      a.boite(g, [0.94 * k, 0.03, 0.62 * k], 0.01, a.mat(0xc6cacb, 'plastique', false), [0.14 * k, 0.45 + 0.52 * k, 0]);
      a.texte(g, 'SIEMENS', 0.42 * k, 0.09, [0.1, 0.45 + 0.62 * k, 0.303 * k], { encre: '#0f8f98' });
      a.texte(g, ref, 0.5 * k, 0.09, [0.14, 0.45 + 0.28 * k, 0.303 * k], { encre: '#3a4650', gras: 600 });
      const d = a.cyl(g, 0.11, 0.05, a.mat(s === 'SFA' ? NOIR : BLEU, 'plastique', false), [0.14, 0.46 + 0.8 * k, 0]);
      fils(a, g, [0.6 * k, 0.5 + 0.2 * k, 0], [1, 0.1], 0xd6d9da);
      return { h: 0.5 + 0.82 * k, bouger: (o) => { d.position.y = 0.46 + 0.8 * k + o * 0.05; } };
    }
    case 'STA': case 'STA65': case 'STP': {
      const c = a.mat(0xd6d9d7, 'plastique', false);
      a.tour(g, [[0.15, 0], [0.235, 0], [0.245, 0.03], [0.245, 0.2], [0.225, 0.23], [0.225, 0.62], [0.2, 0.68], [0, 0.69]], c);
      a.ailettes(g, 26, 0.24, 0.02, 0.15, 0.11, c, 0.03);
      const i = a.cyl(g, 0.09, 0.07, a.mat(s === 'STP' ? 0xd3202e : BLEU, 'plastique', false), [0, 0.69, 0]);
      a.texte(g, 'SIEMENS', 0.3, 0.075, [0, 0.47, 0.228], { encre: '#0f8f98' });
      a.texte(g, ref, 0.3, 0.065, [0, 0.36, 0.228], { encre: '#3a4650', gras: 600 });
      fils(a, g, [0.2, 0.36, -0.08], [1, -0.1], 0xe3e5e4);
      return { h: 0.74, bouger: (o) => { i.position.y = 0.67 + o * 0.07; } };
    }
    case 'RTN': {
      const c = a.mat(0xd9dbd9, 'plastique', false);
      a.cyl(g, 0.17, 0.16, a.mat(0xd9dde0, 'metal', false), [0, 0.08, 0]);
      const t = new THREE.Group();
      g.add(t);
      a.tour(t, [[0.14, 0.14], [0.22, 0.16], [0.25, 0.24], [0.25, 0.62], [0.22, 0.74], [0.1, 0.78], [0, 0.78]], c);
      a.ailettes(t, 22, 0.245, 0.022, 0.32, 0.5, c, 0.03);
      ['❄', '1', '2', '3', '4', '5'].forEach((x, i) => { const an = (i - 2.5) * 0.5; a.texte(t, x, 0.09, 0.09, [Math.sin(an) * 0.256, 0.26, Math.cos(an) * 0.256], { encre: '#223', rot: [0, an, 0] }); });
      return { h: 0.8, bouger: (o) => { t.rotation.y = (0.5 - o) * 2.2; } };
    }
    default: return { h: 0 };
  }
}

/** Tête magnétique des gammes MXG, MXF et MVF. */
export function teteMagnetique(a: Atelier, g: THREE.Object3D, style: 'noir' | 'bleu', ref: string): Dessin {
  for (const [x, z] of [[-1, 0], [1, 0]]) a.cyl(g, 0.045, 0.62, a.mat(0xc8cdd0, 'metal', false), [x * 0.3, 0.31, z]);
  a.cyl(g, 0.14, 0.5, a.mat(style === 'bleu' ? OR : 0x2a2d30, style === 'bleu' ? 'laiton' : 'metal', false), [0, 0.25, 0]);
  const tige = a.cyl(g, 0.05, 0.3, a.mat(0xe2e5e7, 'metal', false), [0, 0.1, 0]);
  if (style === 'noir') {
    const n = a.mat(0x202327, 'plastique', false);
    a.boite(g, [0.95, 0.07, 0.95], 0.03, n, [0, 0.62, 0]);
    a.boite(g, [0.66, 0.72, 0.66], 0.05, a.mat(0x4c6fa8, 'plastique', false), [0, 1.02, 0]);
    for (let i = 0; i < 9; i += 1) a.boite(g, [0.2, 0.7, 0.03], 0.01, n, [0.42, 1.02, -0.34 + i * 0.085]);
    for (let i = 0; i < 9; i += 1) a.boite(g, [0.03, 0.7, 0.2], 0.01, n, [-0.34 + i * 0.085, 1.02, -0.42]);
    a.boite(g, [0.95, 0.07, 0.95], 0.03, n, [0, 1.42, 0]);
    const b = a.mat(0x3a72c4, 'plastique', false);
    a.boite(g, [0.98, 0.46, 0.98], 0.1, b, [0, 1.68, 0]);
    a.boite(g, [0.5, 0.1, 0.5], 0.04, b, [0, 1.94, 0]);
    a.cyl(g, 0.1, 0.08, a.mat(0xd3d6d4, 'plastique', false), [0, 2.01, 0]);
    a.texte(g, 'SIEMENS', 0.5, 0.11, [0, 1.72, 0.494]);
    a.texte(g, ref, 0.52, 0.1, [0, 1.06, 0.335], { gras: 600 });
    fils(a, g, [0.49, 1.66, 0.1], [1, 0.1]);
    return { h: 2.1, bouger: (o) => { tige.position.y = 0.08 + o * 0.16; } };
  }
  const b = a.mat(0x3a72c4, 'plastique', false);
  a.cyl(g, 0.44, 1.1, b, [0, 1.15, 0]);
  a.cyl(g, 0.46, 0.06, a.mat(0xc8cdd0, 'metal', false), [0, 0.6, 0]);
  a.boite(g, [0.5, 0.34, 0.06], 0.02, a.mat(NOIR, 'plastique', false), [-0.05, 1.3, 0.42]);
  a.boite(g, [0.72, 0.84, 0.78], 0.07, b, [0.62, 1.32, 0]);
  a.boite(g, [0.3, 0.86, 0.8], 0.07, a.mat(BLANC, 'plastique', false), [0.48, 1.32, 0]);
  a.tour(g, [[0, 1.7], [0.3, 1.7], [0.3, 1.78], [0.24, 1.82], [0.22, 2.06], [0.12, 2.14], [0, 2.14]], a.mat(BLANC, 'plastique', false));
  a.texte(g, 'SIEMENS', 0.44, 0.1, [0.64, 1.56, 0.394]);
  a.texte(g, ref, 0.42, 0.075, [-0.05, 1.3, 0.454], { gras: 600 });
  fils(a, g, [0.98, 1.1, 0], [1, 0.1]);
  return { h: 2.15, bouger: (o) => { tige.position.y = 0.08 + o * 0.16; } };
}

/** Servomoteurs Belimo : boîtier orange. */
export const belimoRotatif = (a: Atelier, g: THREE.Object3D, ref: string, k = 1): Dessin => rotatif(a, g, ref, 1.5 * k, 0.9 * k, 0.62 * k, ORANGE, 0x2a2d30, 'BELIMO', 'plastique');
export function belimoLineaire(a: Atelier, g: THREE.Object3D, ref: string): Dessin {
  etrier(a, g, 1.0, 0.25, 0.3, 0xb7bdc1, 0xb7bdc1, 0);
  const bouger = accouplement(a, g, 0.36, 0.7, 0.22, 0.08);
  a.boite(g, [0.9, 1.1, 0.8], 0.09, a.mat(ORANGE, 'plastique', false), [0, 1.52, 0.05]);
  a.boite(g, [0.92, 0.3, 0.82], 0.08, a.mat(0x2a2d30, 'plastique', false), [0, 1.12, 0.05]);
  a.boite(g, [0.6, 0.5, 0.02], 0.01, a.mat(0xf3f4f4, 'plastique', false), [0, 1.66, 0.456]);
  a.texte(g, 'BELIMO', 0.46, 0.13, [0, 1.76, 0.47], { encre: '#e8681a' });
  a.texte(g, ref, 0.5, 0.09, [0, 1.56, 0.47], { encre: '#222', gras: 600 });
  fils(a, g, [0.45, 1.25, 0], [1, 0.1]);
  return { h: 2.1, bouger };
}
