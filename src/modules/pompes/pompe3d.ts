import * as THREE from 'three';
import type { Forme, Pompe } from './donnees';
import type { Objet3D } from './moteur3d';
import { Atelier, CourbeF, tubeVariable, v, type V3 } from './outils3d';

/**
 * Modèles 3D des gammes du catalogue, construits à l'échelle (entraxe, diamètre, brides).
 * Repère hydraulique : tuyauterie suivant X, axe moteur suivant Y.
 */

const VERT = 0x007561;
const VERT_VIF = 0x00a583;
const NOIR = 0x1b1d20;
const GRIS = 0x9aa3ab;
const GRIS_CLAIR = 0xc9ced3;
const ROUGE = 0xd3202e;
const ROUGE_SOMBRE = 0x9d1a24;
const ACIER = 0xb9c0c7;
const INOX = 0xd2d6da;
const BRONZE = 0xb07a3c;
const LAITON = 0xd1a548;
const ROSE = 0xff7fae;
const TUYAU = 0x8a949e;

const BRIDE_MM: Record<number, [number, number, number]> = {
  32: [140, 100, 4], 40: [150, 110, 4], 50: [165, 125, 4], 65: [185, 145, 4], 80: [200, 160, 8], 100: [220, 180, 8], 125: [250, 210, 8],
};

/** Rayon extérieur du conduit. */
const rayonConduit = (p: Pompe): number => (p.bride ? p.dn / 200 + 0.06 : ({ 15: 0.16, 20: 0.19, 25: 0.22, 26: 0.22, 30: 0.27, 32: 0.27, 40: 0.28, 50: 0.33 } as Record<number, number>)[p.dn] ?? 0.24);

// ---------- Hydraulique ----------

type Corps = { couleur: number; finition: 'fonte' | 'inox' | 'laiton' | 'peinture' };

/** Roue fermée : flasques et aubes courbées vers l'arrière. */
function roue(a: Atelier, parent: THREE.Object3D, R: number, h: number, sens: number, tete: number, y: number): void {
  const g = new THREE.Group();
  g.position.y = y;
  parent.add(g);
  const m = a.mat(0xd8b25f, 'laiton', false);
  const flasque = a.mat(0xc9a24e, 'laiton', false);
  a.cyl(g, R, 0.05, flasque, [0, h / 2, 0]);
  a.mesh(g, new THREE.RingGeometry(R * 0.42, R, 48), flasque, [0, -h / 2, 0], [-Math.PI / 2, 0, 0]);
  a.tour(g, [[R * 0.42, -h / 2], [R * 0.38, -h / 2 - 0.12], [R * 0.42, -h / 2 - 0.12], [R * 0.47, -h / 2]], flasque);
  a.cyl(g, R * 0.16, h * 1.3, a.mat(ACIER, 'metal', false), [0, 0, 0]);
  const pos: number[] = [];
  const idx: number[] = [];
  const N = 12;
  for (let b = 0; b < 7; b += 1) {
    const o = pos.length / 3;
    for (let i = 0; i <= N; i += 1) {
      const t = i / N;
      const r = R * (0.34 + 0.64 * t);
      // Rotation vers -Y·sens : l'aube traîne vers l'arrière.
      const ang = (b / 7) * Math.PI * 2 - sens * t * 1.25;
      pos.push(Math.cos(ang) * r, -h / 2, Math.sin(ang) * r, Math.cos(ang) * r, h / 2, Math.sin(ang) * r);
      if (i < N) idx.push(o + i * 2, o + i * 2 + 1, o + i * 2 + 2, o + i * 2 + 2, o + i * 2 + 1, o + i * 2 + 3);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  a.mesh(g, geo, m);
  // Repère rouge : rend la rotation lisible.
  a.boite(g, [R * 0.5, 0.03, 0.07], 0.01, a.mat(0xff5a36, 'peinture', false), [R * 0.55, h / 2 + 0.035, 0]);
  a.roues.push({ o: g, sens: -sens, tete });
}

type Volute = { R: number; rp: number; fin: V3; z: number; sens: number; h: number };

/** Conduit en spirale autour de la roue, puis refoulement vers le point `sortie`. */
function spirale(o: Volute): { courbe: THREE.Curve<THREE.Vector3>; rayon: (t: number) => number } {
  const { R, rp, fin, z, sens } = o;
  const phi = (t: number): number => -Math.PI / 2 - Math.PI * 1.9 * (1 - t);
  const a = (t: number): number => rp * (0.5 + 0.45 * t);
  const anneau = new CourbeF((t) => {
    const r = R + a(t) * 0.3;
    return [Math.cos(phi(t)) * r, 0, z + sens * Math.sin(phi(t)) * r];
  });
  const zs = z - sens * (R + a(1) * 0.3);
  const sortie = new THREE.CatmullRomCurve3([v(0, 0, zs), v(fin[0] * 0.2, 0, zs), v(fin[0] * 0.52, fin[1] * 0.35, zs * 0.62 + fin[2] * 0.38), v(fin[0] * 0.8, fin[1] * 0.95, fin[2] + zs * 0.04), v(fin[0] * 0.9, fin[1], fin[2]), v(...fin)], false, 'centripetal');
  const chemin = new THREE.CurvePath<THREE.Vector3>();
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i < 40; i += 1) pts.push(anneau.getPoint(i / 40));
  for (let i = 0; i <= 26; i += 1) pts.push(sortie.getPoint(i / 26));
  chemin.add(new THREE.CatmullRomCurve3(pts, false, 'centripetal'));
  const courbe = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
  const part = anneau.getLength() / courbe.getLength();
  return { courbe, rayon: (t) => (t < part ? a(t / part) : a(1) + (rp - a(1)) * ((t - part) / (1 - part))) };
}

/** Trajet de l'eau : aspiration, œil de la roue, aubes, volute, refoulement. */
function trajetEau(aspi: THREE.Curve<THREE.Vector3>, z: number, R: number, sens: number, vol: THREE.Curve<THREE.Vector3>): THREE.Curve<THREE.Vector3> {
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= 22; i += 1) pts.push(aspi.getPoint(i / 22));
  for (let i = 1; i <= 26; i += 1) {
    const t = i / 26;
    const r = R * (0.12 + 0.85 * t);
    const ang = -Math.PI / 2 + Math.PI * 2 * (t - 1) * 1.15 + Math.PI * 0.55;
    pts.push(v(Math.cos(ang) * r, 0, z + sens * Math.sin(ang) * r));
  }
  // Entrée dans la volute à mi-tour, puis sortie.
  for (let i = 30; i <= 80; i += 1) pts.push(vol.getPointAt(i / 80));
  return new THREE.CatmullRomCurve3(pts, false, 'centripetal');
}

/** Ajoute les tronçons droits de tuyauterie de part et d'autre de la pompe. */
function prolonger(c: THREE.Curve<THREE.Vector3>, debut: THREE.Vector3, fin: THREE.Vector3): THREE.Curve<THREE.Vector3> {
  const pts = c.getSpacedPoints(110);
  const droite = (a: THREE.Vector3, b: THREE.Vector3): THREE.Vector3[] => [0, 0.25, 0.5, 0.75].map((t) => a.clone().lerp(b, t));
  return new THREE.CatmullRomCurve3([...droite(debut, pts[0]), ...pts, ...droite(fin, pts[pts.length - 1]).reverse()], false, 'centripetal');
}

type OptCorps = { L: number; R: number; rp: number; tetes: number[]; corps: Corps; hRoue: number; prof: number };

/** Corps en ligne : 1 ou 2 volutes, aspiration et refoulement alignés. */
function corpsEnLigne(a: Atelier, hyd: THREE.Object3D, o: OptCorps): void {
  const { L, R, rp, tetes, corps, hRoue, prof } = o;
  const m = a.mat(corps.couleur, corps.finition);
  const g = a.piece(hyd, tetes.length > 1 ? 'Corps double' : 'Corps de pompe', [0, -0.9, 0], 0, [0, -rp, 0]);
  const fin: V3 = [L / 2 - 0.08, 0, 0];
  tetes.forEach((z, i) => {
    const sens = i === 0 ? 1 : -1;
    const vol = spirale({ R, rp, fin, z, sens, h: hRoue });
    a.mesh(g, tubeVariable(vol.courbe, vol.rayon, 110, 30), m);
    const bas = -prof;
    const aspi = new THREE.CatmullRomCurve3([v(-L / 2 + 0.08, 0, 0), v(-L * 0.4, 0, z * 0.08), v(-L * 0.28, bas * 0.5, z * 0.6), v(-R * 0.55, bas * 0.95, z), v(-R * 0.12, bas * 0.85, z), v(0, bas * 0.3, z)], false, 'centripetal');
    a.mesh(g, tubeVariable(aspi, (t) => rp * (1 - 0.12 * Math.sin(t * Math.PI)), 50, 28), m);
    // Carter : dôme arrière et embase du moteur.
    const e = rp * 0.95;
    a.tour(g, [[0, -e * 1.0], [R * 0.55, -e * 0.98], [R * 0.95, -e * 0.7], [R * 1.08, -e * 0.1], [R * 1.08, e * 0.5], [R * 1.0, e * 0.85], [R * 0.98, e], [R * 0.5, e]], m, [0, 0, z]);
    const eauV = new THREE.CatmullRomCurve3(aspi.getPoints(30), false, 'centripetal');
    a.eau(g, eauV, () => rp * 0.8, 40);
    a.eau(g, vol.courbe, (t) => vol.rayon(t) * 0.84, 90);
    a.trajets.push({ courbe: prolonger(trajetEau(aspi, z, R, sens, vol.courbe), v(-L / 2 - 1.3, 0, 0), v(L / 2 + 1.3, 0, 0)), rayon: () => rp * 0.62, parent: hyd, tete: i });
  });
  for (const s of [-1, 1]) a.eau(g, new THREE.LineCurve3(v(s * (L / 2 - 0.08), 0, 0), v(s * (L / 2 + 1.3), 0, 0)), () => rp * 0.8, 4);
  if (tetes.length > 1) a.cyl(g, R * 0.5, rp * 1.5, m, [0, 0, 0]);
}

/** Brides, contre-brides, joints ACS rose, boulons et amorces de tuyau ; ou raccords union. */
function raccords(a: Atelier, hyd: THREE.Object3D, p: Pompe, rp: number, corps: Corps, cotes: { x: number; sens: number; dir?: 'x' | 'y'; y?: number }[], cuivre = false): void {
  const mc = a.mat(corps.couleur, corps.finition);
  const mt = cuivre ? a.mat(0xc77b4a, 'cuivre') : a.mat(TUYAU, 'metal');
  const boulon = a.mat(0xd9dde0, 'metal', false);
  cotes.forEach(({ x, sens, dir, y }, i) => {
    const rot: V3 = dir === 'y' ? [0, 0, 0] : [0, 0, -Math.PI / 2];
    const place = (d: number): V3 => (dir === 'y' ? [x, (y ?? 0) + sens * d, 0] : [x + sens * d, y ?? 0, 0]);
    const ecart = (d: number): V3 => (dir === 'y' ? [0, sens * d, 0] : [sens * d, 0, 0]);
    const orient = (g: THREE.Object3D, d: number): void => {
      g.position.set(...place(d));
      g.rotation.set(...rot);
    };
    const sousPiece = (texte: string | null, d: number, retard: number, pos: number, ancre?: V3): THREE.Group => {
      const ext = a.piece(hyd, null, ecart(d), retard);
      const g = new THREE.Group();
      ext.add(g);
      orient(g, pos);
      if (texte) a.etiquette(g, texte, 'eclate', ancre ?? [0, 0, 0]);
      return g;
    };
    if (p.bride) {
      const [dExt, pcd, n] = BRIDE_MM[p.dn] ?? BRIDE_MM[80];
      const R = dExt / 200;
      const ep = 0.17;
      const fixe = sousPiece(null, 0, 0, -ep / 2);
      // Bride de la pompe, avec portée de joint.
      a.tour(fixe, [[rp * 0.86, -ep / 2], [R - 0.03, -ep / 2], [R, -ep / 2 + 0.03], [R, ep / 2 - 0.03], [R - 0.03, ep / 2], [rp * 0.86, ep / 2], [rp * 0.86, -ep / 2]], mc);
      a.couronne(fixe, n, pcd / 200, 0.115, 0.1, -sens * 0 - (ep / 2 + 0.05) * (sens > 0 ? 1 : -1) * (sens > 0 ? 1 : 1), boulon, Math.PI / n);
      const joint = sousPiece(i === 0 ? 'Joint fibre ACS rose' : null, 0.55, 0.05, 0.012, [0, 0, pcd / 220]);
      a.tour(joint, [[rp * 0.95, -0.014], [pcd / 200 - 0.1, -0.014], [pcd / 200 - 0.1, 0.014], [rp * 0.95, 0.014], [rp * 0.95, -0.014]], a.mat(ROSE, 'caoutchouc', false));
      const cb = sousPiece(i === 1 ? 'Contre-bride à souder' : null, 1.1, 0.1, 0.11, [0, 0, R]);
      a.tour(cb, [[rp * 0.86, -ep / 2], [R - 0.03, -ep / 2], [R, -ep / 2 + 0.03], [R, ep / 2 - 0.03], [R - 0.03, ep / 2], [rp * 0.86, ep / 2], [rp * 0.86, -ep / 2]], mt);
      const cone = sens;
      a.tour(cb, [[rp * 1.35, cone * ep * 0.5], [rp * 1.12, cone * 0.38], [rp * 1.0, cone * 0.48], [rp * 1.0, cone * 1.25], [rp * 0.86, cone * 1.25]], mt);
      // Alésages sombres : la bride éclatée montre bien son passage d'eau.
      const alesage = a.mat(0x0b0d10, 'caoutchouc');
      a.tour(cb, [[rp * 0.85, -cone * ep * 0.49], [rp * 0.85, cone * 1.24]], alesage);
      a.tour(fixe, [[rp * 0.85, cone * ep * 0.495], [rp * 0.85, -cone * 0.5], [0, -cone * 0.5]], alesage);
      const b = sousPiece(i === 1 ? 'Boulons' : null, 1.75, 0.15, 0.24, [pcd / 200, 0, 0]);
      a.couronne(b, n, pcd / 200, 0.115, 0.1, 0, boulon, Math.PI / n);
      a.couronne(b, n, pcd / 200, 0.06, 0.2, sens * 0.1, boulon, Math.PI / n);
    } else {
      const k = rp;
      const fixe = sousPiece(null, 0, 0, -0.09);
      a.tour(fixe, [[k * 0.8, -0.1], [k * 1.12, -0.1], [k * 1.12, 0.12], [k * 0.8, 0.12]], mc);
      const ecrou = sousPiece(i === 0 ? 'Écrou de raccord union' : null, 0.5, 0.05, 0.08, [0, 0, k * 1.4]);
      a.mesh(ecrou, new THREE.CylinderGeometry(k * 1.42, k * 1.42, 0.24, 8), cuivre ? a.mat(LAITON, 'laiton') : a.mat(0x50565c, 'metal'));
      const t = sousPiece(null, 0.95, 0.1, 0.2);
      a.tour(t, [[k * 0.98, -sens * 0.02], [k * 0.98, sens * 0.1], [k * 0.72, sens * 0.16], [k * 0.72, sens * 1.0], [k * 0.6, sens * 1.0]], mt);
    }
  });
}

/** Moteur à rotor noyé vu en coupe : rotor, arbre, tôles et bobinages. */
function interieurMoteur(a: Atelier, parent: THREE.Object3D, r: number, y0: number, h: number, tete: number, d: number): void {
  const rot = a.piece(parent, tete === 0 ? 'Rotor et arbre' : null, [0, d * 0.62, 0], 0.15, [r * 0.3, y0 + h * 0.6, 0]);
  const axe = new THREE.Group();
  rot.add(axe);
  a.cyl(axe, r * 0.1, h * 1.25, a.mat(ACIER, 'metal', false), [0, y0 + h * 0.42, 0]);
  a.cyl(axe, r * 0.42, h * 0.62, a.mat(0x565d66, 'metal', false), [0, y0 + h * 0.5, 0]);
  a.ailettes(axe, 12, r * 0.42, 0.03, h * 0.56, y0 + h * 0.5, a.mat(0xaab2ba, 'metal', false), 0.05);
  a.roues.push({ o: axe, sens: tete === 0 ? -1 : 1, tete });
  const sta = a.piece(parent, tete === 0 ? 'Stator, bobinage cuivre' : null, [0, d, 0], 0.22, [r * 0.8, y0 + h * 0.5, 0]);
  a.tour(sta, [[r * 0.52, y0 + h * 0.22], [r * 0.84, y0 + h * 0.22], [r * 0.84, y0 + h * 0.78], [r * 0.52, y0 + h * 0.78], [r * 0.52, y0 + h * 0.22]], a.mat(0x707880, 'metal', false));
  const cu = a.mat(0xd07a3e, 'cuivre', false);
  const bob = new THREE.InstancedMesh(new THREE.TorusGeometry(r * 0.13, r * 0.055, 8, 18), cu, 18);
  const o = new THREE.Object3D();
  for (let i = 0; i < 18; i += 1) {
    const k = i % 9;
    const ang = (k / 9) * Math.PI * 2;
    o.position.set(Math.cos(ang) * r * 0.68, y0 + h * (i < 9 ? 0.2 : 0.8), Math.sin(ang) * r * 0.68);
    o.rotation.set(0, -ang + Math.PI / 2, 0);
    o.scale.set(1.3, 0.8, 1);
    o.updateMatrix();
    bob.setMatrixAt(i, o.matrix);
  }
  sta.add(bob);
}

// ---------- Écrans ----------

const fr1 = (n: number): string => n.toLocaleString('fr-FR', { maximumFractionDigits: 1, minimumFractionDigits: 1 });

function ecranStratos(g: CanvasRenderingContext2D, w: number, h: number, q: number, hm: number, marche: boolean): void {
  g.fillStyle = '#0c1a1f';
  g.fillRect(0, 0, w, h);
  g.fillStyle = '#00b39b';
  g.fillRect(0, 0, w, h * 0.17);
  g.fillStyle = '#fff';
  g.font = `700 ${h * 0.1}px Arial`;
  g.textAlign = 'left';
  g.textBaseline = 'middle';
  g.fillText('Accueil', w * 0.05, h * 0.09);
  g.fillStyle = '#9fe6da';
  g.font = `600 ${h * 0.085}px Arial`;
  g.fillText('Hauteur', w * 0.06, h * 0.3);
  g.fillText('Débit', w * 0.06, h * 0.62);
  g.fillStyle = '#fff';
  g.font = `800 ${h * 0.19}px Arial`;
  g.fillText(`${fr1(marche ? hm : 0)} m`, w * 0.06, h * 0.44);
  g.fillText(`${fr1(marche ? q : 0)} m³/h`, w * 0.06, h * 0.77);
  g.strokeStyle = '#17d3b8';
  g.lineWidth = h * 0.02;
  g.beginPath();
  for (let i = 0; i <= 20; i += 1) g.lineTo(w * (0.64 + 0.3 * (i / 20)), h * (0.3 + 0.28 * (i / 20) ** 2));
  g.stroke();
}

function ecranMagna(g: CanvasRenderingContext2D, w: number, h: number, q: number, hm: number, marche: boolean): void {
  g.fillStyle = '#f4f7fa';
  g.fillRect(0, 0, w, h);
  g.fillStyle = '#0d4f86';
  g.fillRect(0, 0, w, h * 0.16);
  g.fillStyle = '#fff';
  g.font = `700 ${h * 0.1}px Arial`;
  g.textAlign = 'left';
  g.textBaseline = 'middle';
  g.fillText('AUTOADAPT', w * 0.05, h * 0.085);
  g.fillStyle = '#17324a';
  g.font = `800 ${h * 0.19}px Arial`;
  g.fillText(`${fr1(marche ? q : 0)} m³/h`, w * 0.07, h * 0.38);
  g.fillText(`${fr1(marche ? hm : 0)} m`, w * 0.07, h * 0.66);
  g.fillStyle = marche ? '#1fa84a' : '#b8bec4';
  g.beginPath();
  g.arc(w * 0.84, h * 0.66, h * 0.08, 0, 7);
  g.fill();
}

const ecranLed = (couleur: string, fond: string, lire: (q: number, h: number) => string, unite = '') => (g: CanvasRenderingContext2D, w: number, h: number, q: number, hm: number): void => {
  g.fillStyle = fond;
  g.fillRect(0, 0, w, h);
  g.fillStyle = couleur;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = `800 ${h * 0.68}px "Courier New", monospace`;
  g.fillText(lire(q, hm), w * (unite ? 0.42 : 0.5), h * 0.54);
  if (unite) {
    g.font = `700 ${h * 0.3}px Arial`;
    g.fillText(unite, w * 0.84, h * 0.62);
  }
};

// ---------- Têtes des circulateurs à rotor noyé (face avant vers +Z) ----------

type Tete = { a: Atelier; g: THREE.Object3D; r: number; R: number; tete: number; inox: boolean };

/** Bouton rotatif vert Wilo. */
function bouton(a: Atelier, g: THREE.Object3D, r: number, pos: V3): void {
  a.cyl(g, r * 1.2, 0.05, a.mat(0x0f1113, 'plastique'), pos, 'z');
  a.cyl(g, r, 0.16, a.mat(VERT_VIF, 'plastique'), [pos[0], pos[1], pos[2] + 0.08], 'z', r * 0.88);
  a.boite(g, [r * 0.16, r * 0.8, 0.03], 0.01, a.mat(0xffffff, 'plastique'), [pos[0], pos[1] + r * 0.3, pos[2] + 0.165]);
}

function presseEtoupes(a: Atelier, g: THREE.Object3D, xs: number[], y: number, z: number, r = 0.1): void {
  for (const x of xs) {
    a.mesh(g, new THREE.CylinderGeometry(r, r, 0.16, 6), a.mat(0x3a3f45, 'plastique'), [x, y - 0.06, z]);
    a.cyl(g, r * 0.72, 0.16, a.mat(0x23272b, 'plastique'), [x, y - 0.2, z]);
  }
  const c = a.mat(0x121416, 'caoutchouc');
  a.tube(g, [[xs[0], y - 0.2, z], [xs[0], y - 0.6, z], [xs[0] + 0.1, y - 1.0, z - 0.25], [xs[0] + 0.15, y - 1.5, z - 0.7]], r * 0.42, c, 24);
}

function teteStratos({ a, g, r, R, tete }: Tete): void {
  // Coquille isolante noire autour du corps.
  const coq = a.piece(g, tete === 0 ? 'Coquille isolante' : null, [0, 0, -1.9], 0.08, [-R * 1.3, -R, -0.2]);
  const c = a.mat(0x202326, 'caoutchouc');
  a.boite(coq, [R * 2.75, R * 2.9, R * 0.95], 0.2, c, [0, 0, -R * 0.22]);
  for (const y of [-0.5, 0.5]) a.boite(coq, [R * 2.3, 0.05, 0.05], 0.02, a.mat(0x34383c, 'caoutchouc'), [0, y * R * 2.1, R * 0.27]);
  const mot = a.piece(g, null, [0, 0, 1.55], 0.25);
  a.cyl(mot, r * 1.08, r * 0.9, a.mat(GRIS, 'metal'), [0, 0, r * 0.45], 'z');
  const t = a.piece(g, tete === 0 ? 'Module électronique à écran' : null, [0, 0, 2.5], 0.3, [r * 1.2, r * 0.8, r * 1.5]);
  const W = r * 2.55;
  const H = r * 2.9;
  const D = r * 0.95;
  const z = r * 0.9 + D / 2;
  const argent = a.mat(0xb4bbc1, 'metal');
  a.boite(t, [W, H, D * 0.72], 0.12, argent, [0, r * 0.1, z - D * 0.1]);
  // Ailettes latérales.
  for (let i = 0; i < 13; i += 1) {
    const y = r * 0.1 - H / 2 + 0.14 + (i * (H - 0.28)) / 12;
    a.boite(t, [W + 0.14, 0.035, D * 0.62], 0.015, argent, [0, y, z - D * 0.12]);
  }
  a.boite(t, [W * 0.93, H * 0.94, D * 0.3], 0.14, a.mat(0x15171a, 'plastique'), [0, r * 0.1, z + D * 0.3]);
  const zf = z + D * 0.455;
  a.boite(t, [W * 0.66, W * 0.56, 0.05], 0.03, a.mat(0x050608, 'peinture'), [0, r * 0.1 + H * 0.16, zf]);
  a.ecran(t, W * 0.58, W * 0.48, [0, r * 0.1 + H * 0.16, zf + 0.03], ecranStratos);
  bouton(a, t, r * 0.3, [0, r * 0.1 - H * 0.25, zf]);
  a.texte(t, 'wilo', W * 0.34, W * 0.15, [-W * 0.22, r * 0.1 + H * 0.4, zf + 0.012], { encre: '#ffffff' });
  a.texte(t, 'Stratos MAXO', W * 0.4, W * 0.08, [W * 0.18, r * 0.1 + H * 0.4, zf + 0.012], { encre: '#9fe6da', gras: 600 });
  presseEtoupes(a, t, [-W * 0.25, 0, W * 0.25], r * 0.1 - H / 2, z, 0.085);
}

function teteYonos({ a, g, r, tete }: Tete): void {
  const mot = a.piece(g, tete === 0 ? 'Carter moteur' : null, [0, 0, 1.5], 0.25, [-r, 0, r]);
  a.cyl(mot, r * 1.12, r * 0.8, a.mat(VERT, 'peinture'), [0, 0, r * 0.4], 'z');
  const cour = new THREE.Group();
  cour.rotation.x = Math.PI / 2;
  mot.add(cour);
  a.ailettes(cour, 28, r * 1.1, 0.07, r * 0.66, r * 0.4, a.mat(VERT, 'peinture'), 0.03);
  const t = a.piece(g, tete === 0 ? 'Module électronique' : null, [0, 0, 2.4], 0.3, [r * 1.1, r * 0.8, r * 1.4]);
  const W = r * 2.35;
  const H = r * 2.75;
  const z = r * 1.15;
  a.boite(t, [W, H, r * 0.72], 0.1, a.mat(0xaab1b7, 'metal'), [0, r * 0.18, z]);
  for (let i = 0; i < 9; i += 1) a.boite(t, [0.03, H * 0.9, 0.1], 0.01, a.mat(0x98a0a7, 'metal'), [-W / 2 - 0.02, r * 0.18, z - r * 0.28 + i * r * 0.07]);
  a.boite(t, [W * 0.86, H * 0.86, 0.09], 0.05, a.mat(0xc8cdd1, 'plastique'), [0, r * 0.18, z + r * 0.37]);
  const zf = z + r * 0.37 + 0.05;
  a.boite(t, [W * 0.5, W * 0.3, 0.05], 0.03, a.mat(0x0c0d0f, 'peinture'), [0, r * 0.18 + H * 0.17, zf]);
  a.ecran(t, W * 0.42, W * 0.22, [0, r * 0.18 + H * 0.17, zf + 0.03], ecranLed('#ff4536', '#160606', (_q, h) => fr1(h)));
  bouton(a, t, r * 0.28, [0, r * 0.18 - H * 0.18, zf]);
  a.texte(t, 'wilo', W * 0.34, W * 0.15, [0, r * 0.18 + H * 0.34, zf + 0.01], { encre: '#0a7d6b' });
  presseEtoupes(a, t, [-W * 0.22, W * 0.22], r * 0.18 - H / 2, z, 0.095);
}

function tetePico({ a, g, r, tete }: Tete): void {
  const mot = a.piece(g, null, [0, 0, 1.0], 0.2);
  a.cyl(mot, r * 1.02, r * 0.55, a.mat(ACIER, 'metal'), [0, 0, r * 0.27], 'z');
  const t = a.piece(g, tete === 0 ? 'Tête de réglage à affichage LED' : null, [0, 0, 2.0], 0.3, [r, r * 0.8, r * 1.4]);
  const corps = a.mat(0x8f989f, 'plastique');
  a.mesh(t, new THREE.CylinderGeometry(r * 1.05, r * 1.25, r * 0.85, 8), corps, [0, 0, r * 0.95], [Math.PI / 2, Math.PI / 8, 0]);
  a.mesh(t, new THREE.CylinderGeometry(r * 0.9, r * 1.02, r * 0.2, 8), a.mat(0x17191c, 'plastique'), [0, 0, r * 1.45], [Math.PI / 2, Math.PI / 8, 0]);
  const zf = r * 1.555;
  a.ecran(t, r * 0.7, r * 0.34, [0, r * 0.42, zf + 0.005], ecranLed('#ff5a3c', '#1a0605', (_q, h) => fr1(h)));
  bouton(a, t, r * 0.38, [0, -r * 0.22, zf]);
  a.texte(t, 'wilo', r * 0.6, r * 0.22, [0, r * 0.72, zf + 0.006], { encre: '#ffffff' });
  // Connecteur Wilo sur le côté.
  a.boite(t, [r * 0.6, r * 0.75, r * 0.5], 0.05, a.mat(0x1c1f22, 'plastique'), [r * 1.35, -r * 0.1, r * 0.9]);
  a.tube(t, [[r * 1.4, -r * 0.45, r * 0.9], [r * 1.5, -r * 1.3, r * 0.9], [r * 1.7, -r * 2.2, r * 0.5]], 0.045, a.mat(0x121416, 'caoutchouc'), 20);
}

/** Tête Grundfos asymétrique en goutte. */
function formeGoutte(r: number): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(-r * 0.98, r * 0.1);
  s.bezierCurveTo(-r * 0.98, r * 0.75, -r * 0.5, r * 1.12, r * 0.05, r * 1.15);
  s.lineTo(r * 1.35, r * 1.18);
  s.quadraticCurveTo(r * 1.62, r * 1.16, r * 1.62, r * 0.9);
  s.lineTo(r * 1.5, -r * 0.55);
  s.quadraticCurveTo(r * 1.42, -r * 0.92, r * 1.02, -r * 0.98);
  s.lineTo(r * 0.05, -r * 1.05);
  s.bezierCurveTo(-r * 0.55, -r * 1.0, -r * 0.98, -r * 0.6, -r * 0.98, r * 0.1);
  return s;
}

function teteMagna({ a, g, r, tete }: Tete, serie: 1 | 3, inox: boolean): void {
  const collier = a.piece(g, tete === 0 ? 'Collier de serrage' : null, [0, 0, 0.75], 0.12, [-r * 1.1, 0, 0.1]);
  a.mesh(collier, new THREE.TorusGeometry(r * 1.1, 0.07, 12, 56), a.mat(INOX, 'inox', false), [0, 0, 0.08]);
  a.cyl(collier, 0.06, 0.34, a.mat(ACIER, 'metal', false), [-r * 1.08, -r * 0.45, 0.08]);
  const mot = a.piece(g, tete === 0 ? 'Carter moteur' : null, [0, 0, 1.5], 0.25, [-r, -r * 0.4, r * 0.5]);
  a.cyl(mot, r * 1.02, r * 0.75, a.mat(inox ? 0x2a2d31 : 0x26292d, 'fonte'), [0, 0, r * 0.4], 'z');
  a.cyl(mot, r * 1.06, 0.1, a.mat(ROUGE, 'peinture'), [0, 0, r * 0.8], 'z');
  const t = a.piece(g, tete === 0 ? 'Coffret de commande' : null, [0, 0, 2.4], 0.3, [r * 1.2, r * 0.9, r * 1.5]);
  const geo = new THREE.ExtrudeGeometry(formeGoutte(r), { depth: r * 0.72, bevelEnabled: true, bevelSize: 0.07, bevelThickness: 0.09, bevelSegments: 4, curveSegments: 20 });
  a.mesh(t, geo, a.mat(0x17191c, 'plastique'), [0, 0, r * 0.95]);
  const zf = r * 0.95 + r * 0.72 + 0.092;
  const dalle = new THREE.ExtrudeGeometry(formeGoutte(r * 0.9), { depth: 0.02, bevelEnabled: false, curveSegments: 20 });
  a.mesh(t, dalle, a.mat(0x0d0e10, 'peinture'), [0.02, 0.01, zf - 0.01]);
  a.texte(t, 'GRUNDFOS', r * 0.24, r * 1.5, [r * 1.2, r * 0.12, zf + 0.018], { encre: '#ffffff', vertical: true });
  if (serie === 3) {
    a.boite(t, [r * 1.16, r * 0.92, 0.04], 0.03, a.mat(0x2a2e33, 'metal'), [r * 0.15, r * 0.42, zf + 0.012]);
    a.ecran(t, r * 1.04, r * 0.8, [r * 0.15, r * 0.42, zf + 0.04], ecranMagna);
    const bt = a.mat(0xd6dade, 'plastique');
    a.cyl(t, r * 0.17, 0.05, bt, [r * 0.15, -r * 0.46, zf + 0.03], 'z');
    for (const [x, y] of [[-0.3, 0], [0.3, 0], [0, 0.24], [0, -0.24]]) a.boite(t, [r * (x ? 0.14 : 0.24), r * (x ? 0.24 : 0.12), 0.05], 0.03, a.mat(0x5f666d, 'plastique'), [r * (0.15 + x), r * (-0.46 + y), zf + 0.03]);
  } else {
    a.cyl(t, r * 0.66, 0.05, a.mat(0x3a4047, 'metal'), [r * 0.08, r * 0.12, zf + 0.02], 'z');
    a.cyl(t, r * 0.58, 0.05, a.mat(0x111316, 'plastique'), [r * 0.08, r * 0.12, zf + 0.04], 'z');
    const led = new THREE.MeshBasicMaterial({ color: 0x3dff7a, toneMapped: false });
    for (let i = 0; i < 8; i += 1) {
      const ang = Math.PI * 0.95 - (i * Math.PI * 1.25) / 7;
      a.mesh(t, new THREE.BoxGeometry(r * 0.13, r * 0.05, 0.02), led, [r * 0.08 + Math.cos(ang) * r * 0.43, r * 0.12 + Math.sin(ang) * r * 0.43, zf + 0.075], [0, 0, ang]);
    }
    a.cyl(t, r * 0.15, 0.06, a.mat(0xd6dade, 'plastique'), [r * 0.08, r * 0.05, zf + 0.06], 'z');
  }
  a.texte(t, serie === 3 ? 'MAGNA3' : 'MAGNA1', r * 0.8, r * 0.17, [r * 0.3, -r * 0.84, zf + 0.018], { encre: '#ff4b55' });
  presseEtoupes(a, t, [r * 0.55, r * 1.1], -r * 0.95, r * 1.3, 0.09);
}

function teteAlpha({ a, g, r, tete, inox }: Tete, solaire: boolean): void {
  const mot = a.piece(g, null, [0, 0, 1.0], 0.2);
  a.cyl(mot, r * 1.0, r * 0.7, a.mat(inox ? INOX : ACIER, 'metal'), [0, 0, r * 0.35], 'z');
  const t = a.piece(g, tete === 0 ? 'Tête de commande' : null, [0, 0, 2.0], 0.3, [r, r * 0.8, r * 1.4]);
  const c = a.mat(solaire ? 0x2a2e33 : inox ? 0x8c1822 : 0x1b1d20, 'plastique');
  a.cyl(t, r * 1.22, r * 0.75, c, [0, 0, r * 1.02], 'z', r * 1.1);
  a.boite(t, [r * 1.1, r * 1.15, r * 0.66], 0.1, c, [r * 0.95, 0, r * 0.96]);
  a.cyl(t, r * 1.14, 0.07, a.mat(ROUGE, 'peinture'), [0, 0, r * 0.68], 'z');
  const zf = r * 1.4;
  a.cyl(t, r * 0.98, 0.05, a.mat(0x0e0f11, 'peinture'), [0, 0, zf], 'z');
  a.ecran(t, r * 0.95, r * 0.46, [0, r * 0.25, zf + 0.03], ecranLed('#e9fff2', '#0b1411', (q, h) => String(Math.max(3, Math.round((q * h * 9.81) / 3.6 / 0.45)) ), 'W'));
  a.cyl(t, r * 0.17, 0.05, a.mat(0xd6dade, 'plastique'), [0, -r * 0.3, zf + 0.03], 'z');
  const led = new THREE.MeshBasicMaterial({ color: 0x3dff7a, toneMapped: false });
  for (const x of [-0.5, -0.3, 0.3, 0.5]) a.mesh(t, new THREE.BoxGeometry(r * 0.12, r * 0.06, 0.02), led, [r * x, -r * 0.3, zf + 0.035]);
  a.texte(t, 'GRUNDFOS', r * 1.0, r * 0.15, [0, r * 0.68, zf + 0.028], { encre: '#ffffff' });
  a.texte(t, solaire ? 'ALPHA SOLAR' : inox ? 'ALPHA N' : 'ALPHA GO', r * 0.9, r * 0.14, [0, -r * 0.64, zf + 0.028], { encre: '#ff5a63' });
  a.tube(t, [[r * 1.3, -r * 0.55, r * 0.95], [r * 1.35, -r * 1.3, r * 0.95], [r * 1.6, -r * 2.3, r * 0.4]], 0.045, a.mat(0x121416, 'caoutchouc'), 20);
}

/** Moteurs cylindriques sanitaires : Star-Z, TOP-Z, UP / UPS, NOVA, COMFORT. */
function teteCylindre({ a, g, r, tete }: Tete, f: Forme): void {
  const t = a.piece(g, tete === 0 ? 'Moteur' : null, [0, 0, 1.7], 0.25, [-r, 0, r * 1.2]);
  const up = f === 'up' || f === 'comfort';
  const coul = up ? (f === 'comfort' ? 0x1b1d20 : ROUGE_SOMBRE) : f === 'nova' ? 0x17191c : VERT;
  const long = f === 'topz' ? r * 2.1 : f === 'nova' || f === 'comfort' ? r * 1.35 : r * 1.9;
  if (f === 'nova') {
    a.boite(t, [r * 2.1, r * 2.1, long], 0.12, a.mat(coul, 'plastique'), [0, 0, long / 2 + 0.05]);
    const zf = long + 0.055;
    a.ecran(t, r * 1.3, r * 0.55, [0, r * 0.35, zf + 0.01], ecranLed('#10231c', '#a9c3ae', () => '06:30'));
    for (const x of [-0.5, 0, 0.5]) a.cyl(t, r * 0.14, 0.05, a.mat(VERT_VIF, 'plastique'), [r * x, -r * 0.4, zf + 0.01], 'z');
    a.texte(t, 'wilo', r * 0.6, r * 0.24, [0, r * 0.82, zf + 0.008], { encre: '#ffffff' });
    return;
  }
  a.cyl(t, r * 1.05, long, a.mat(coul, 'peinture'), [0, 0, long / 2], 'z', r * 0.98);
  const cour = new THREE.Group();
  cour.rotation.x = Math.PI / 2;
  t.add(cour);
  if (f !== 'comfort') a.ailettes(cour, 30, r * 1.0, 0.08, long * 0.7, long * 0.5, a.mat(coul, 'peinture'), 0.03);
  else a.cyl(t, r * 1.07, r * 0.3, a.mat(ROUGE, 'peinture'), [0, 0, long * 0.3], 'z');
  a.cyl(t, r * 0.82, 0.06, a.mat(up ? GRIS_CLAIR : 0xdfe3e6, 'plastique'), [0, 0, long + 0.02], 'z');
  a.texte(t, up ? 'GRUNDFOS' : 'wilo', r * 1.2, r * 0.3, [0, r * 0.18, long + 0.06], { encre: up ? '#1b1d20' : '#0a7d6b' });
  a.cyl(t, r * 0.15, 0.08, a.mat(ACIER, 'metal'), [0, -r * 0.3, long + 0.05], 'z');
  if (f !== 'comfort') {
    const b = a.piece(g, tete === 0 ? 'Boîte à bornes' : null, [1.2, 0.3, 1.7], 0.3, [r * 1.7, r * 0.4, r]);
    a.boite(b, [r * 0.85, r * 1.5, long * 0.75], 0.07, a.mat(f === 'up' ? 0x202327 : 0x17191c, 'plastique'), [r * 1.35, 0, long * 0.5]);
    if (f !== 'starz') {
      a.cyl(b, r * 0.2, 0.12, a.mat(up ? 0xd6dade : VERT_VIF, 'plastique'), [r * 1.82, r * 0.25, long * 0.5], 'x');
      a.texte(b, 'I  II  III', r * 0.6, r * 0.2, [r * 1.785, -r * 0.3, long * 0.5], { rot: [0, Math.PI / 2, 0], encre: '#ffffff' });
    }
    presseEtoupes(a, b, [r * 1.35], -r * 0.75, long * 0.5, 0.085);
  } else a.tube(t, [[r * 0.9, -r * 0.5, long * 0.6], [r * 1.5, -r * 1.3, long * 0.6], [r * 1.7, -r * 2.6, 0]], 0.045, a.mat(0x121416, 'caoutchouc'), 20);
}

// ---------- Moteurs ventilés (axe Y vers le haut) ----------

function moteurVentile(a: Atelier, g: THREE.Object3D, r: number, h: number, y0: number, couleur: number, tete: number, d: number, marque: string, boite: boolean): void {
  const m = a.mat(couleur, 'peinture');
  const t = a.piece(g, tete === 0 ? 'Moteur ventilé' : null, [0, d, 0], 0.28, [r, y0 + h * 0.5, 0]);
  a.cyl(t, r, h * 0.82, m, [0, y0 + h * 0.43, 0]);
  a.ailettes(t, 40, r, 0.13, h * 0.68, y0 + h * 0.42, m, 0.035);
  a.cyl(t, r * 1.16, 0.12, m, [0, y0 + 0.06, 0]);
  a.cyl(t, r * 1.12, 0.1, m, [0, y0 + h * 0.8, 0]);
  const c = a.piece(g, tete === 0 ? 'Capot de ventilateur' : null, [0, d + 0.9, 0], 0.34, [r, y0 + h, 0]);
  a.tour(c, [[r * 1.13, y0 + h * 0.8], [r * 1.15, y0 + h * 0.86], [r * 1.13, y0 + h * 1.02], [r * 0.95, y0 + h * 1.07], [r * 0.3, y0 + h * 1.08], [0, y0 + h * 1.08]], a.mat(couleur === VERT ? 0x15181b : couleur, 'plastique'));
  for (let i = 1; i < 5; i += 1) a.mesh(c, new THREE.TorusGeometry(r * 0.2 * i, 0.018, 6, 40), a.mat(0x3b4046, 'plastique'), [0, y0 + h * 1.085, 0], [Math.PI / 2, 0, 0]);
  const vent = new THREE.Group();
  vent.position.y = y0 + h * 0.9;
  g.add(vent);
  for (let i = 0; i < 6; i += 1) {
    const p = a.mesh(vent, new THREE.BoxGeometry(r * 0.85, h * 0.08, 0.03), a.mat(0xe8eaec, 'plastique', false), [Math.cos(i * 1.047) * r * 0.45, 0, Math.sin(i * 1.047) * r * 0.45]);
    p.rotation.y = -i * 1.047;
  }
  a.roues.push({ o: vent, sens: -1, tete });
  if (boite) {
    a.boite(t, [r * 1.05, r * 0.95, r * 0.62], 0.06, a.mat(couleur === VERT ? 0x23272b : couleur, 'plastique'), [0, y0 + h * 0.52, r * 1.35]);
    a.texte(t, marque, r * 0.9, r * 0.24, [0, y0 + h * 0.55, r * 1.665], { encre: '#ffffff' });
    a.mesh(t, new THREE.CylinderGeometry(0.1, 0.1, 0.16, 6), a.mat(0x3a3f45, 'plastique'), [r * 0.6, y0 + h * 0.46, r * 1.35], [0, 0, Math.PI / 2]);
  }
}

/** Lanterne et protège-accouplement entre corps et moteur. */
function lanterne(a: Atelier, g: THREE.Object3D, r: number, y0: number, h: number, tete: number, inox: boolean, d: number, couleur: number): void {
  const arb = a.piece(g, tete === 0 ? 'Arbre et garniture mécanique' : null, [0, d * 0.5, 0], 0.15, [0.15, y0 + h * 0.3, 0]);
  const axe = new THREE.Group();
  arb.add(axe);
  a.cyl(axe, r * 0.17, h * 1.7, a.mat(ACIER, 'metal', false), [0, y0 + h * 0.35, 0]);
  a.cyl(axe, r * 0.34, h * 0.42, a.mat(0x4a5058, 'metal', false), [0, y0 + h * 0.55, 0]);
  a.boite(axe, [r * 0.72, h * 0.3, 0.08], 0.02, a.mat(0xd9dde0, 'metal', false), [0, y0 + h * 0.55, 0]);
  a.cyl(axe, r * 0.27, h * 0.2, a.mat(0x1f6fb2, 'caoutchouc', false), [0, y0 + 0.02, 0]);
  a.roues.push({ o: axe, sens: -1, tete });
  const l = a.piece(g, tete === 0 ? 'Lanterne' : null, [0, d * 0.72, 0], 0.22, [-r, y0 + h * 0.5, 0]);
  const m = a.mat(couleur, 'fonte');
  a.cyl(l, r * 1.14, 0.13, m, [0, y0 + 0.065, 0]);
  a.cyl(l, r * 1.1, 0.12, m, [0, y0 + h - 0.06, 0]);
  a.couronne(l, 8, r * 1.0, 0.075, 0.07, y0 + 0.16, a.mat(0xd9dde0, 'metal', false));
  if (inox) a.tour(l, [[r * 0.84, y0 + 0.1], [r * 0.86, y0 + h * 0.5], [r * 0.84, y0 + h - 0.1]], a.mat(INOX, 'inox'));
  else for (let i = 0; i < 4; i += 1) {
    const ang = Math.PI / 4 + (i * Math.PI) / 2;
    a.boite(l, [0.22, h, 0.22], 0.05, m, [Math.cos(ang) * r * 0.82, y0 + h / 2, Math.sin(ang) * r * 0.82]);
  }
}

/** Variateur intégré : grand coffret porté par le moteur. */
function variateur(a: Atelier, g: THREE.Object3D, r: number, y: number, z: number, H: number, tete: number, f: 'giga' | 'gigas' | 'tpe' | 'nbe', d: V3): void {
  const t = a.piece(g, tete === 0 ? 'Variateur intégré' : null, d, 0.3, [r, y + H * 0.3, z + 0.3]);
  const W = Math.max(1.35, r * 2.1);
  const D = 0.62;
  const wilo = f === 'giga' || f === 'gigas';
  a.boite(t, [W, H, D], 0.1, a.mat(wilo ? 0xa2a9af : 0x8d949b, 'metal'), [0, y, z]);
  for (let i = 0; i < 16; i += 1) a.boite(t, [0.03, H * 0.9, 0.16], 0.01, a.mat(0x8e969d, 'metal'), [-W / 2 + 0.08 + (i * (W - 0.16)) / 15, y, z - D / 2 - 0.05]);
  a.boite(t, [W * 0.92, H * 0.92, 0.14], 0.07, a.mat(wilo ? 0x16181b : 0x23272b, 'plastique'), [0, y, z + D / 2 + 0.03]);
  const zf = z + D / 2 + 0.11;
  if (wilo) {
    a.ecran(t, W * 0.52, W * 0.42, [0, y + H * 0.13, zf], ecranStratos);
    bouton(a, t, W * 0.12, [0, y - H * 0.19, zf - 0.02]);
    a.texte(t, 'wilo', W * 0.4, W * 0.17, [0, y + H * 0.4, zf], { encre: '#ffffff' });
  } else {
    a.boite(t, [W * 0.92, 0.1, 0.03], 0.01, a.mat(ROUGE, 'peinture'), [0, y - H * 0.28, zf]);
    a.ecran(t, W * 0.52, W * 0.4, [0, y + H * 0.14, zf], ecranMagna);
    a.cyl(t, W * 0.06, 0.05, a.mat(0xd6dade, 'plastique'), [0, y - H * 0.13, zf], 'z');
    a.texte(t, 'GRUNDFOS', W * 0.66, W * 0.13, [0, y + H * 0.36, zf], { encre: '#ffffff' });
  }
  presseEtoupes(a, t, [-W * 0.3, 0, W * 0.3], y - H / 2, z, 0.1);
}

// ---------- Familles ----------

function rotorNoye(a: Atelier, p: Pompe): void {
  const L = (p.entraxe || 180) / 100;
  const rp = rayonConduit(p);
  const petit = !p.bride;
  const r = petit ? (['stratos', 'yonos', 'magna1', 'magna3', 'topz'].includes(p.forme) ? 0.56 : 0.43) : Math.min(0.95, 0.5 + p.dn / 210);
  const R = Math.min(r * 1.04, L * 0.33);
  const hyd = new THREE.Group();
  hyd.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(v(0, 1, 0), v(0, 0, 1), v(1, 0, 0)));
  a.racine.add(hyd);
  const inox = !!p.inox;
  const grundfos = p.marque === 'Grundfos';
  const corps: Corps = p.forme === 'comfort' || p.forme === 'nova' ? { couleur: LAITON, finition: 'laiton' }
    : p.acs && inox ? { couleur: INOX, finition: 'inox' }
      : p.acs ? { couleur: BRONZE, finition: 'laiton' }
        : p.forme === 'pico' ? { couleur: VERT, finition: 'fonte' }
          : { couleur: p.forme === 'alpha' || p.forme === 'solar' ? 0x24272b : grundfos ? NOIR : 0x202327, finition: 'fonte' };
  const dx = p.double ? r * 1.62 : 0;
  const tetes = p.double ? [-dx, dx] : [0];
  a.nbTetes = tetes.length;
  const ep = rp * 0.95;
  corpsEnLigne(a, hyd, { L, R, rp, tetes, corps, hRoue: rp * 0.9, prof: Math.min(rp * 1.25, 0.9) });
  raccords(a, hyd, p, rp, corps, [{ x: -L / 2, sens: -1 }, { x: L / 2, sens: 1 }], !!p.acs || p.usage === 'domestique');
  tetes.forEach((z, i) => {
    const axe = new THREE.Group();
    axe.position.z = z;
    hyd.add(axe);
    const ro = a.piece(axe, i === 0 ? 'Roue' : null, [0, 0.55, 0], 0.1, [R * 0.8, 0, 0]);
    roue(a, ro, R * 0.84, rp * 0.8, i === 0 ? 1 : -1, i, 0);
    const hMot = p.forme === 'comfort' || p.forme === 'nova' ? r * 1.25 : p.forme === 'pico' || p.forme === 'alpha' || p.forme === 'solar' ? r * 1.15 : r * 1.7;
    interieurMoteur(a, axe, r, ep, hMot, i, 1.35);
    const g = new THREE.Group();
    g.position.set(z, 0, ep);
    a.racine.add(g);
    const t: Tete = { a, g, r, R, tete: i, inox };
    const embase = a.piece(g, null, [0, 0, 0], 0);
    a.cyl(embase, r * 1.1, 0.1, a.mat(corps.couleur, corps.finition), [0, 0, -0.02], 'z');
    if (!['magna1', 'magna3'].includes(p.forme)) {
      const vis = new THREE.Group();
      vis.rotation.x = Math.PI / 2;
      embase.add(vis);
      a.couronne(vis, 4, r * 1.14, 0.08, 0.16, 0.05, a.mat(0xc9ced3, 'metal', false), Math.PI / 4);
    }
    if (p.forme === 'stratos') teteStratos(t);
    else if (p.forme === 'yonos') teteYonos(t);
    else if (p.forme === 'pico') tetePico(t);
    else if (p.forme === 'magna3') teteMagna(t, 3, inox);
    else if (p.forme === 'magna1') teteMagna(t, 1, inox);
    else if (p.forme === 'alpha' || p.forme === 'solar') teteAlpha(t, p.forme === 'solar');
    else teteCylindre(t, p.forme);
  });
  a.etiquette(a.racine, 'Aspiration', 'flux', [rp * 1.4, -L / 2 - 0.9, 0]);
  a.etiquette(a.racine, 'Refoulement', 'flux', [rp * 1.4, L / 2 + 0.9, 0]);
}

function enLigneVentilee(a: Atelier, p: Pompe): void {
  const L = (p.entraxe || 340) / 100;
  const rp = rayonConduit(p);
  const r = Math.min(1.25, Math.max(0.52, L * 0.2 + 0.05)) * (p.forme === 'ipz' ? 0.85 : 1);
  const R = Math.min(r * 1.0, L * 0.32);
  const inox = !!p.inox;
  const grundfos = p.marque === 'Grundfos';
  const corps: Corps = inox ? { couleur: INOX, finition: 'inox' } : p.forme === 'dpl' || p.forme === 'atmosi' ? { couleur: p.forme === 'dpl' ? NOIR : VERT, finition: 'fonte' } : { couleur: NOIR, finition: 'fonte' };
  const dz = p.double ? r * 1.5 : 0;
  const tetes = p.double ? [-dz, dz] : [0];
  a.nbTetes = tetes.length;
  const hyd = new THREE.Group();
  a.racine.add(hyd);
  // Pompe double : les deux moteurs côte à côte face à la caméra.
  corpsEnLigne(a, hyd, { L, R, rp, tetes, corps, hRoue: rp * 0.85, prof: Math.min(rp * 1.25, 1) });
  raccords(a, hyd, p, rp, corps, [{ x: -L / 2, sens: -1 }, { x: L / 2, sens: 1 }], inox);
  const y0 = rp * 0.95;
  const hl = p.forme === 'ipz' ? r * 0.5 : r * 1.0;
  const hm = p.forme === 'ipz' ? r * 1.9 : r * 2.5;
  tetes.forEach((z, i) => {
    const axe = new THREE.Group();
    axe.position.z = z;
    hyd.add(axe);
    const ro = a.piece(axe, i === 0 ? 'Roue' : null, [0, 0.55, 0], 0.1, [R * 0.8, 0, 0]);
    roue(a, ro, R * 0.84, rp * 0.75, i === 0 ? 1 : -1, i, 0);
    lanterne(a, axe, r * 0.94, y0, hl, i, grundfos, 2.4, corps.couleur);
    const couleur = grundfos ? 0x1d2023 : VERT;
    const coffret = p.forme === 'giga' || p.forme === 'gigas' || p.forme === 'tpe';
    moteurVentile(a, axe, r * 0.82, hm, y0 + hl, couleur, i, 2.9, grundfos ? 'GRUNDFOS' : 'wilo', !coffret);
    if (coffret) {
      // Coffret vers l'extérieur sur une pompe double.
      const cote = new THREE.Group();
      if (p.double) cote.rotation.y = i === 0 ? Math.PI : 0;
      axe.add(cote);
      variateur(a, cote, r, y0 + hl + hm * 0.48, r * 0.82 + 0.45, hm * 0.95, i, p.forme as 'giga' | 'gigas' | 'tpe', [0, 2.9, 1.5]);
    }
  });
  a.etiquette(hyd, 'Aspiration', 'flux', [-L / 2 - 0.9, rp * 1.5, 0]);
  a.etiquette(hyd, 'Refoulement', 'flux', [L / 2 + 0.9, rp * 1.5, 0]);
}

/** Pompes normalisées et monobloc à aspiration axiale. */
function aspirationAxiale(a: Atelier, p: Pompe): void {
  const grundfos = p.marque === 'Grundfos';
  const rp = 0.46;
  const R = 1.0;
  const H = 2.6;
  const couleur = grundfos ? NOIR : VERT;
  const corps: Corps = { couleur, finition: 'fonte' };
  const hyd = new THREE.Group();
  hyd.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(v(0, 1, 0), v(1, 0, 0), v(0, 0, -1)));
  a.racine.add(hyd);
  const m = a.mat(couleur, 'fonte');
  const g = a.piece(hyd, 'Corps de pompe', [0, -0.9, 0], 0, [0.4, -rp, R]);
  const vol = spirale({ R, rp, fin: [H - 0.08, 0, 0], z: 0, sens: 1, h: 0.4 });
  a.mesh(g, tubeVariable(vol.courbe, vol.rayon, 110, 30), m);
  a.tour(g, [[rp, -1.35], [rp * 1.02, -0.7], [R * 0.9, -0.4], [R * 1.08, -0.1], [R * 1.08, 0.25], [R * 1.0, 0.44], [R * 0.4, 0.44]], m);
  const aspi = new THREE.CatmullRomCurve3([v(0, -1.4, 0), v(0, -0.9, 0), v(0, -0.4, 0), v(0, -0.1, 0)]);
  a.eau(g, aspi, () => rp * 0.85, 20);
  a.eau(g, vol.courbe, (t) => vol.rayon(t) * 0.84, 90);
  a.trajets.push({ courbe: prolonger(trajetEau(aspi, 0, R, 1, vol.courbe), v(0, -2.6, 0), v(H + 1.3, 0, 0)), rayon: () => rp * 0.6, parent: hyd, tete: 0 });
  const pf = { ...p, dn: 80, bride: true };
  raccords(a, hyd, pf, rp, corps, [{ x: 0, y: -1.42, sens: -1, dir: 'y' }, { x: H, sens: 1 }]);
  const ro = a.piece(hyd, 'Roue', [0, 0.6, 0], 0.1, [R * 0.8, 0, 0]);
  roue(a, ro, R * 0.84, 0.36, 1, 0, 0);
  const norm = p.forme === 'atmosn' || p.forme === 'nk';
  const r = 1.05;
  const hl = norm ? 2.5 : 0.9;
  if (norm) {
    // Palier, accouplement et capot de protection.
    const pal = a.piece(hyd, 'Palier', [0, 1.5, 0], 0.18, [-0.6, 1.2, 0]);
    a.tour(pal, [[0.95, 0.44], [0.9, 0.6], [0.5, 0.9], [0.42, 1.2], [0.42, 1.6], [0.3, 1.68], [0.12, 1.7]], m);
    const arb = a.piece(hyd, 'Accouplement', [0, 1.9, 0], 0.2, [0.5, 2.1, 0]);
    const axe = new THREE.Group();
    arb.add(axe);
    a.cyl(axe, 0.12, 2.4, a.mat(ACIER, 'metal', false), [0, 1.5, 0]);
    a.cyl(axe, 0.36, 0.3, a.mat(0x4a5058, 'metal', false), [0, 2.05, 0]);
    a.cyl(axe, 0.36, 0.3, a.mat(0x4a5058, 'metal', false), [0, 2.4, 0]);
    a.roues.push({ o: axe, sens: -1, tete: 0 });
    const capot = a.piece(hyd, 'Protège-accouplement', [1.6, 1.9, 0], 0.24, [0.6, 2.2, 0]);
    a.mesh(capot, new THREE.CylinderGeometry(0.56, 0.56, 0.95, 32, 1, true), a.mat(grundfos ? 0xd8dcdf : 0xe7b416, 'peinture'), [0, 2.2, 0]);
    const socle = a.piece(a.racine, 'Châssis', [0, -1.4, 0], 0.05, [3, -1.7, 0.9]);
    a.boite(socle, [7.2, 0.22, 2.0], 0.04, a.mat(grundfos ? 0x24272b : VERT, 'peinture'), [2.5, -1.72, 0]);
    a.boite(socle, [0.5, 0.75, 1.5], 0.06, m, [0, -1.3, 0]);
    a.boite(socle, [1.6, 0.55, 1.6], 0.06, a.mat(grundfos ? NOIR : VERT, 'peinture'), [4.3, -1.35, 0]);
  } else {
    lanterne(a, hyd, 0.95, 0.44, hl, 0, grundfos, 1.8, couleur);
    const pied = a.piece(a.racine, null, [0, -1.2, 0], 0.05);
    a.boite(pied, [1.5, 0.35, 1.5], 0.06, a.mat(couleur, 'peinture'), [2.9, -1.28, 0]);
    a.boite(pied, [0.35, 0.6, 1.2], 0.06, m, [0, -1.25, 0]);
  }
  const ym = norm ? 2.6 : 0.44 + hl;
  const orient = new THREE.Group();
  hyd.add(orient);
  // Boîte à bornes vers le haut.
  orient.rotation.y = Math.PI / 2;
  moteurVentile(a, orient, r, 3.1, ym, grundfos ? 0x1d2023 : VERT, 0, 2.9, grundfos ? 'GRUNDFOS' : 'wilo', p.forme !== 'nbe');
  if (p.forme === 'nbe') variateur(a, orient, r, ym + 1.5, r + 0.5, 2.2, 0, 'nbe', [0, 2.9, 1.5]);
  a.etiquette(a.racine, 'Aspiration', 'flux', [-2.4, 0.6, 0]);
  a.etiquette(a.racine, 'Refoulement', 'flux', [0.6, H + 0.9, 0]);
}

/** Pompes submersibles dans une fosse vitrée : le niveau monte, le flotteur enclenche la pompe. */
function relevage(a: Atelier, p: Pompe): void {
  const f = p.forme;
  const T: Record<string, [number, number]> = { tm: [0.78, 2.9], vc: [0.75, 7], mini3: [0.8, 3.9], uni: [0.9, 4.4], padus: [0.95, 4.4], pro: [1.15, 5.2], cc: [0.78, 2.9], kp: [0.72, 2.2], ap: [0.76, 3.1], apb: [0.86, 4.5] };
  const [r, H] = T[f] ?? [0.8, 3.4];
  const rp = ({ 32: 0.19, 40: 0.23, 50: 0.28 } as Record<number, number>)[p.dn] ?? 0.34;
  const grundfos = p.marque === 'Grundfos';
  const g0 = a.racine;
  const vert = f === 'tm' || f === 'vc' || f === 'pro';
  const corpsM = f === 'cc' ? a.mat(0x1b1d20, 'plastique') : vert ? a.mat(VERT, 'peinture') : a.mat(INOX, 'inox');
  const noir = a.mat(0x1d2023, f === 'tm' || f === 'cc' ? 'plastique' : 'fonte');
  const eclat = f === 'vc' ? 2.6 : 1.5;

  // Crépine ou volute.
  const base = a.piece(g0, f === 'uni' || f === 'mini3' || f === 'pro' || f === 'padus' ? 'Volute' : 'Crépine d’aspiration', [0, -0.55, 0], 0, [r, 0.3, 0]);
  const hBase = ['mini3', 'uni', 'pro', 'padus', 'apb'].includes(f) ? 1.15 : 0.65;
  const yr = hBase * 0.6;
  const volute = ['mini3', 'uni', 'pro', 'padus'].includes(f);
  const haut = f === 'vc' ? 6 : H;
  const xr = r + 0.62;
  const R = r * 0.86;
  const vol = spirale({ R: R * 0.85, rp, fin: [xr - 0.3, 0, 0], z: 0, sens: 1, h: 0.3 });
  const gv = new THREE.Group();
  gv.position.y = yr;
  base.add(gv);
  if (volute) {
    a.mesh(gv, tubeVariable(vol.courbe, vol.rayon, 100, 24), f === 'pro' ? a.mat(VERT, 'fonte') : noir);
    a.tour(gv, [[r * 0.45, -0.34], [r * 0.9, -0.3], [r * 1.02, 0], [r * 1.0, 0.42], [r * 0.9, 0.5], [0.2, 0.5]], f === 'pro' ? a.mat(VERT, 'fonte') : noir);
    for (let i = 0; i < 3; i += 1) {
      const ang = i * 2.094 + 0.5;
      a.boite(base, [0.16, yr, 0.3], 0.04, noir, [Math.cos(ang) * r * 0.85, yr * 0.35, Math.sin(ang) * r * 0.85]);
    }
  } else if (f === 'apb') {
    a.tour(base, [[r * 1.15, 0], [r * 1.15, 0.14], [r * 0.95, 0.3], [r * 0.95, hBase], [0.2, hBase]], noir);
    for (let i = 0; i < 8; i += 1) a.boite(base, [0.1, 0.5, 0.16], 0.03, a.mat(0x08090a, 'caoutchouc'), [Math.cos(i * 0.785) * r * 0.96, 0.58, Math.sin(i * 0.785) * r * 0.96]);
  } else {
    a.tour(base, [[r * 0.9, 0], [r * 1.08, 0.05], [r * 1.06, hBase * 0.85], [r, hBase], [0.1, hBase]], f === 'kp' || f === 'ap' ? a.mat(INOX, 'inox') : noir);
    const fente = a.mat(0x08090a, 'caoutchouc');
    for (let i = 0; i < 28; i += 1) {
      const ang = (i / 28) * Math.PI * 2;
      const b = a.boite(base, [0.05, hBase * 0.48, 0.07], 0.01, fente, [Math.cos(ang) * r * 1.06, hBase * 0.38, Math.sin(ang) * r * 1.06]);
      b.rotation.y = -ang;
    }
  }
  a.eau(gv, vol.courbe, (t) => vol.rayon(t) * 0.85, 70);

  const ro = a.piece(g0, 'Roue', [0, eclat * 0.35, 0], 0.1, [R * 0.8, yr, 0]);
  roue(a, ro, R * 0.82, 0.26, 1, 0, yr);

  // Moteur étanche.
  if (f === 'vc') {
    const col = a.piece(g0, 'Colonne', [0, eclat * 0.7, 0], 0.18, [0.4, 3, 0]);
    a.cyl(col, 0.24, 4.6, a.mat(VERT, 'peinture'), [0, hBase + 2.2, 0]);
    const ax = new THREE.Group();
    col.add(ax);
    a.cyl(ax, 0.07, 4.9, a.mat(ACIER, 'metal', false), [0, hBase + 2.3, 0]);
    a.roues.push({ o: ax, sens: -1, tete: 0 });
    a.cyl(col, 1.0, 0.12, a.mat(VERT, 'peinture'), [0, 5.05, 0]);
    moteurVentile(a, g0, 0.68, 1.9, 5.1, VERT, 0, eclat * 1.2, 'wilo', true);
  } else {
    const hm = H - hBase;
    interieurMoteur(a, g0, r * 0.98, hBase, hm * 0.72, 0, eclat * 0.95);
    const t = a.piece(g0, 'Moteur étanche', [0, eclat * 1.75, 0], 0.28, [r, hBase + hm * 0.6, 0]);
    a.tour(t, [[r * 0.97, hBase], [r * 0.97, H - 0.3], [r * 0.93, H - 0.12], [r * 0.7, H], [0, H]], corpsM);
    a.cyl(t, r * 1.0, 0.09, f === 'mini3' || f === 'uni' || f === 'padus' ? a.mat(VERT, 'peinture') : f === 'pro' ? a.mat(VERT, 'fonte') : noir, [0, hBase + 0.05, 0]);
    if (f === 'pro') a.couronne(t, 8, r * 0.94, 0.07, 0.1, hBase + 0.14, a.mat(0xd9dde0, 'metal', false));
    if (f === 'cc') a.cyl(t, r * 0.985, 0.35, a.mat(ROUGE, 'plastique'), [0, hBase + hm * 0.75, 0]);
    a.texte(t, grundfos ? 'GRUNDFOS' : 'wilo', grundfos ? 0.95 : 0.7, grundfos ? 0.2 : 0.32, [0, hBase + hm * 0.5, r * 0.985], { fond: grundfos ? '#14375e' : '#00846f', encre: '#ffffff' });
    a.texte(t, p.gamme.replace(/ TM.*/, ' TM').replace('Unilift ', ''), 0.7, 0.16, [0, hBase + hm * 0.5 - 0.3, r * 0.985], { fond: '#e9ecee', encre: '#1b1d20' });
    // Poignée.
    a.tube(t, [[-r * 0.55, H - 0.06, 0], [-r * 0.5, H + 0.32, 0], [0, H + 0.42, 0], [r * 0.5, H + 0.32, 0], [r * 0.55, H - 0.06, 0]], 0.075, f === 'tm' || f === 'cc' || f === 'pro' ? noir : a.mat(INOX, 'inox'), 30);
    const yc = H + 0.05;
    a.cyl(t, 0.11, 0.2, noir, [-r * 0.2, yc, -r * 0.4]);
    a.tube(t, [[-r * 0.2, yc, -r * 0.4], [-r * 0.2, yc + 0.8, -r * 0.45], [-0.6, H + 1.6, -0.7], [-1.0, H + 2.8, -0.9]], 0.055, a.mat(0x121416, 'caoutchouc'), 30);
  }

  // Refoulement : coude, tube, coude de sortie.
  const mTube = a.mat(0x6c757d, 'plastique');
  const top = haut + 1.4;
  const direct = !volute && f !== 'vc';
  const depart: V3[] = direct ? [[r * 0.6, yr, 0], [xr - 0.28, yr, 0]] : [[xr - 0.5, yr, 0], [xr - 0.28, yr, 0]];
  const ref = a.piece(g0, 'Refoulement', [1.0, 0, 0], 0.05, [xr, haut * 0.6, 0]);
  const pts: V3[] = [...depart, [xr - 0.06, yr + 0.06, 0], [xr, yr + 0.3, 0], [xr, haut * 0.5, 0], [xr, top - 0.5, 0], [xr + 0.1, top - 0.1, 0], [xr + 0.45, top, 0], [xr + 1.6, top, 0]];
  const ct = a.tube(ref, pts, rp, mTube, 90);
  a.eau(ref, ct, () => rp * 0.85, 90);
  if (p.bride) for (const y of [yr + 0.5, yr + 0.68]) a.cyl(ref, 0.8, 0.14, y > yr + 0.6 ? a.mat(TUYAU, 'metal') : noir, [xr, y, 0]);
  else a.mesh(ref, new THREE.CylinderGeometry(rp * 1.5, rp * 1.5, 0.28, 8), noir, [xr, yr + 0.5, 0]);

  // Trajet : de la fosse vers la crépine, la roue, la volute puis le refoulement.
  for (const ang of [2.2, 3.6, 5.2]) {
    const q: THREE.Vector3[] = [v(Math.cos(ang) * (r + 1.1), 0.35, Math.sin(ang) * (r + 0.9)), v(Math.cos(ang) * r, 0.16, Math.sin(ang) * r), v(Math.cos(ang) * r * 0.35, 0.14, Math.sin(ang) * r * 0.35), v(0, yr * 0.7, 0)];
    for (let i = 1; i <= 14; i += 1) {
      const t = i / 14;
      const b = ang + t * 4.2;
      q.push(v(Math.cos(b) * R * 0.85 * t, yr, Math.sin(b) * R * 0.85 * t));
    }
    for (let i = 46; i <= 70; i += 1) {
      const w = vol.courbe.getPointAt(i / 70);
      q.push(v(w.x, w.y + yr, w.z));
    }
    for (let i = 4; i <= 60; i += 1) q.push(ct.getPointAt(i / 60));
    a.trajets.push({ courbe: new THREE.CatmullRomCurve3(q, false, 'centripetal'), rayon: (t) => rp * (t < 0.15 ? 0.9 : 0.6), parent: g0, tete: 0 });
  }

  // Fosse vitrée et surface de l'eau.
  const cote = 2 * (r + 1.35);
  const hf = f === 'vc' ? 5 : H + 0.7;
  const fosse = new THREE.Group();
  fosse.userData.decor = true;
  g0.add(fosse);
  const verre = new THREE.MeshPhysicalMaterial({ color: 0xcfe6f5, transparent: true, opacity: 0.13, roughness: 0.05, metalness: 0, side: THREE.DoubleSide, depthWrite: false });
  const vit = new THREE.Mesh(new THREE.BoxGeometry(cote, hf, cote * 0.86), verre);
  vit.position.y = hf / 2;
  vit.renderOrder = 5;
  fosse.add(vit);
  const aretes = new THREE.LineSegments(new THREE.EdgesGeometry(vit.geometry), new THREE.LineBasicMaterial({ color: 0x8fb3cc, transparent: true, opacity: 0.7 }));
  aretes.position.copy(vit.position);
  fosse.add(aretes);
  const N = 22;
  const surf = new THREE.PlaneGeometry(cote * 0.995, cote * 0.855, N, N);
  surf.rotateX(-Math.PI / 2);
  const mSurf = new THREE.MeshPhysicalMaterial({ color: 0x2f8fce, transparent: true, opacity: 0.5, roughness: 0.08, metalness: 0.1, side: THREE.DoubleSide, depthWrite: false });
  const eauS = new THREE.Mesh(surf, mSurf);
  eauS.renderOrder = 4;
  fosse.add(eauS);
  const mVol = new THREE.MeshBasicMaterial({ color: 0x3b9be0, transparent: true, opacity: 0.17, depthWrite: false, side: THREE.DoubleSide });
  const volE = new THREE.Mesh(new THREE.BoxGeometry(cote * 0.99, 1, cote * 0.85), mVol);
  volE.renderOrder = 3;
  fosse.add(volE);

  // Flotteur articulé.
  const bras = new THREE.Group();
  const yAtt = f === 'vc' ? 3.2 : hBase + (H - hBase) * 0.62;
  const gf = a.piece(g0, p.flotteur ? 'Flotteur' : null, [-1.2, 0.4, 0], 0.2, [-r - 1, yAtt, 0]);
  if (p.flotteur) {
    bras.position.set(-(f === 'vc' ? 0.3 : r * 0.95), yAtt, r * 0.25);
    gf.add(bras);
    a.tube(bras, [[0, 0, 0], [-0.3, 0.04, 0.02], [-0.62, 0, 0]], 0.04, a.mat(0x121416, 'caoutchouc', false), 12);
    const mF = a.mat(f === 'cc' ? ROUGE : grundfos ? 0x1f62b0 : 0x1a1d20, 'plastique', false);
    const c = a.mesh(bras, new THREE.CapsuleGeometry(0.2, 0.34, 8, 20), mF, [-0.9, 0, 0], [0, 0, Math.PI / 2]);
    c.scale.z = 0.7;
  }
  const bas = f === 'vc' ? 1.0 : Math.max(0.75, hBase * 0.9);
  const hautN = f === 'vc' ? 4.1 : Math.min(hf - 0.5, yAtt + 0.75);
  const posS = surf.attributes.position as THREE.BufferAttribute;
  a.cycle = (t) => {
    const P = 13;
    const k = (t + 4) % P;
    const marche = k > 4;
    const x = marche ? 1 - (k - 4) / (P - 4) : k / 4;
    const s = x * x * (3 - 2 * x);
    const y = bas + (hautN - bas) * s;
    eauS.position.y = y;
    volE.scale.y = y - 0.02;
    volE.position.y = y / 2;
    const amp = marche ? 0.045 : 0.022;
    for (let i = 0; i < posS.count; i += 1) {
      const px = posS.getX(i);
      const pz = posS.getZ(i);
      posS.setY(i, amp * (Math.sin(px * 2.6 + t * 2.4) + Math.cos(pz * 3.1 - t * 1.9) + 0.6 * Math.sin((px + pz) * 4.3 + t * 3.3)));
    }
    posS.needsUpdate = true;
    surf.computeVertexNormals();
    bras.rotation.z = -Math.max(-0.95, Math.min(0.9, (y - yAtt) * 0.95));
    return marche;
  };
  a.cycle(0);
  a.etiquette(g0, 'Refoulement', 'flux', [xr + 1.4, top + 0.4, 0]);
  a.etiquette(g0, 'Eau relevée', 'flux', [-r - 0.9, 0.5, r]);
}

/** Groupe de surpression Isar : pompes multicellulaires horizontales, collecteurs et réservoir. */
function surpresseur(a: Atelier, p: Pompe): void {
  const n = p.nbPompes ?? 2;
  const g0 = a.racine;
  const inox = a.mat(INOX, 'inox');
  const pas = 2.5;
  const x0 = (-(n - 1) * pas) / 2;
  const rc = 0.28;
  const larg = n * pas + 1.2;
  const ch = a.piece(g0, 'Châssis', [0, -1, 0], 0, [larg / 2, 0, 1]);
  const mc = a.mat(0x2c3035, 'peinture');
  for (const z of [-1.9, 1.3]) a.boite(ch, [larg, 0.22, 0.3], 0.04, mc, [0, 0.1, z]);
  for (const x of [-larg / 2 + 0.2, larg / 2 - 0.2]) a.boite(ch, [0.3, 0.22, 3.4], 0.04, mc, [x, 0.1, -0.3]);
  for (const x of [-larg / 2 + 0.2, larg / 2 - 0.2]) for (const z of [-1.8, 1.2]) a.cyl(ch, 0.16, 0.22, a.mat(0x15171a, 'caoutchouc'), [x, -0.1, z]);
  const asp = a.piece(g0, 'Collecteur d’aspiration inox', [0, -0.3, 1.9], 0.1, [-larg / 2, 1.1, 1.9]);
  const refo = a.piece(g0, 'Collecteur de refoulement inox', [0, 1.7, 0.4], 0.15, [larg / 2, 3, 1.1]);
  const L = larg / 2 + 0.4;
  a.cyl(asp, rc, L * 2, inox, [0, 1.15, 2.2], 'x');
  a.cyl(refo, rc, L * 2, inox, [0, 3.0, 1.0], 'x');
  for (const [g, y, z] of [[asp, 1.15, 2.2], [refo, 3.0, 1.0]] as [THREE.Group, number, number][]) for (const s of [-1, 1]) a.mesh(g, new THREE.CylinderGeometry(rc * 1.35, rc * 1.35, 0.26, 8), a.mat(0x50565c, 'metal'), [s * L, y, z], [0, 0, Math.PI / 2]);
  for (let i = 0; i < n; i += 1) {
    const x = x0 + i * pas;
    const pg = a.piece(g0, i === 0 ? 'Pompe multicellulaire' : null, [0, 0, -0.4 - 0.2 * i], 0.2, [x, 1.15, 0.9]);
    a.boite(pg, [1.1, 0.7, 1.1], 0.06, a.mat(VERT, 'peinture'), [x, 0.5, -0.5]);
    a.cyl(pg, 0.62, 1.15, inox, [x, 1.15, 0.45], 'z');
    for (let k = 0; k < 4; k += 1) a.mesh(pg, new THREE.TorusGeometry(0.625, 0.02, 6, 40), a.mat(ACIER, 'metal'), [x, 1.15, 0.02 + k * 0.28]);
    a.cyl(pg, 0.72, 0.16, a.mat(VERT, 'fonte'), [x, 1.15, 1.08], 'z');
    const mot = new THREE.Group();
    mot.position.set(x, 1.15, -0.1);
    mot.rotation.x = -Math.PI / 2;
    pg.add(mot);
    a.cyl(mot, 0.6, 1.5, a.mat(VERT, 'peinture'), [0, 0.8, 0]);
    a.ailettes(mot, 30, 0.6, 0.1, 1.3, 0.8, a.mat(VERT, 'peinture'));
    a.cyl(mot, 0.66, 0.35, a.mat(0x15181b, 'plastique'), [0, 1.7, 0]);
    const va = a.piece(g0, i === 0 ? 'Variateur par pompe' : null, [0, 1.6, -0.8], 0.3, [x, 2.2, -0.7]);
    a.boite(va, [1.25, 0.62, 1.5], 0.12, a.mat(0xa2a9af, 'metal'), [x, 2.05, -0.85]);
    a.boite(va, [1.1, 0.12, 1.3], 0.05, a.mat(0x16181b, 'plastique'), [x, 2.38, -0.85]);
    a.ecran(va, 0.62, 0.42, [x, 2.445, -0.95], ecranStratos, [-Math.PI / 2, 0, 0]);
    bouton2(a, va, [x, 2.45, -0.42]);
    // Roues multicellulaires.
    const axe = new THREE.Group();
    axe.position.set(x, 1.15, 0.45);
    axe.rotation.x = -Math.PI / 2;
    pg.add(axe);
    for (let k = 0; k < 3; k += 1) roue(a, axe, 0.46, 0.14, 1, i, -0.34 + k * 0.32);
    a.cyl(axe, 0.07, 2.4, a.mat(ACIER, 'metal', false), [0, 0.7, 0]);
    // Piquages avec vannes.
    a.cyl(asp, 0.2, 0.9, inox, [x, 1.15, 1.7], 'z');
    a.cyl(refo, 0.2, 1.1, inox, [x, 2.35, 1.0]);
    a.cyl(refo, 0.28, 0.34, a.mat(LAITON, 'laiton'), [x, 2.15, 1.0]);
    a.boite(refo, [0.75, 0.1, 0.14], 0.04, a.mat(ROUGE, 'peinture'), [x + 0.25, 2.28, 1.3]);
    const c = new THREE.CatmullRomCurve3([v(-L - 0.6, 1.15, 2.2), v((x - L) / 2, 1.15, 2.2), v(x - 0.3, 1.15, 2.2), v(x, 1.15, 2.0), v(x, 1.15, 1.2), v(x + 0.3, 1.3, 0.7), v(x - 0.3, 1.4, 0.45), v(x + 0.3, 0.9, 0.25), v(x - 0.2, 1.35, 0.2), v(x, 1.6, 0.8), v(x, 1.85, 1.0), v(x, 2.7, 1.0), v(x + 0.3, 3.0, 1.0), v((x + L) / 2 + 0.2, 3.0, 1.0), v(L + 0.6, 3.0, 1.0)], false, 'centripetal');
    a.trajets.push({ courbe: c, rayon: () => 0.14, parent: g0, tete: i });
  }
  a.eau(asp, new THREE.LineCurve3(v(-L, 1.15, 2.2), v(L, 1.15, 2.2)), () => rc * 0.86, 6);
  a.eau(refo, new THREE.LineCurve3(v(-L, 3, 1), v(L, 3, 1)), () => rc * 0.86, 6);
  const res = a.piece(g0, 'Réservoir à membrane', [1.3, 0.8, 0], 0.25, [L - 0.3, 4.6, 1]);
  const xr = L - 0.55;
  a.cyl(res, 0.1, 0.5, inox, [xr, 3.45, 1.0]);
  a.tour(res, [[0, 3.6], [0.35, 3.65], [0.62, 3.95], [0.66, 4.4], [0.66, 5.2], [0.62, 5.6], [0.35, 5.9], [0, 5.95]], a.mat(VERT, 'peinture'), [xr, 0, 1.0]);
  a.texte(res, 'wilo', 0.7, 0.3, [xr, 4.8, 1.668], { encre: '#ffffff' });
  const man = a.piece(g0, null, [0, 2.2, 0.4], 0.25);
  a.cyl(man, 0.22, 0.12, a.mat(INOX, 'metal'), [-L + 0.5, 3.6, 1.0], 'z');
  a.cyl(man, 0.18, 0.13, a.mat(0xffffff, 'plastique'), [-L + 0.5, 3.6, 1.01], 'z');
  a.cyl(man, 0.05, 0.4, a.mat(LAITON, 'laiton'), [-L + 0.5, 3.35, 1.0]);
  a.nbTetes = 1;
  a.etiquette(g0, 'Arrivée d’eau', 'flux', [-L - 0.4, 1.7, 2.2]);
  a.etiquette(g0, 'Réseau surpressé', 'flux', [L + 0.4, 3.6, 1]);
}

const bouton2 = (a: Atelier, g: THREE.Object3D, pos: V3): void => {
  a.cyl(g, 0.15, 0.14, a.mat(VERT_VIF, 'plastique'), [pos[0], pos[1] + 0.05, pos[2]]);
};

/** Maintien de pression WEH / WEV : pompes, coffret sur colonne et bâche. */
function maintien(a: Atelier, p: Pompe): void {
  const n = p.nbPompes ?? 2;
  const vertical = p.forme === 'wev';
  const g0 = a.racine;
  const inox = a.mat(INOX, 'inox');
  const ba = a.piece(g0, 'Bâche', [-1.8, 0, -0.6], 0.1, [-4.4, 6, 0]);
  const blanc = a.mat(0xe9ecee, 'peinture');
  const xb = -3.3;
  a.tour(ba, [[0, 0.75], [1.0, 0.8], [1.9, 1.15], [2.15, 1.6], [2.15, 7.2], [1.9, 7.7], [1.0, 8.05], [0, 8.1]], blanc, [xb, 0, -1]);
  a.mesh(ba, new THREE.TorusGeometry(2.17, 0.05, 8, 60), a.mat(GRIS, 'metal'), [xb, 4.4, -1], [Math.PI / 2, 0, 0]);
  for (let i = 0; i < 3; i += 1) a.cyl(ba, 0.11, 1.3, a.mat(GRIS, 'metal'), [xb + Math.cos(i * 2.094 + 0.5) * 1.6, 0.6, -1 + Math.sin(i * 2.094 + 0.5) * 1.6]);
  a.texte(ba, 'wilo', 1.5, 0.62, [xb, 5.6, 1.175], { encre: '#00846f' });
  const ch = a.piece(g0, 'Châssis', [0, -1, 0], 0, [2.6, 0.1, 1.3]);
  a.boite(ch, [4.6, 0.2, 3.0], 0.05, a.mat(0x2c3035, 'peinture'), [1.5, 0.1, -0.2]);
  const col = a.piece(g0, 'Coffret de commande', [0, 1.4, -1.2], 0.25, [1.5, 6.6, -0.6]);
  a.boite(col, [0.32, 4.6, 0.22], 0.04, a.mat(GRIS, 'metal'), [1.5, 2.4, -1.4]);
  a.boite(col, [2.3, 2.5, 0.8], 0.1, blanc, [1.5, 5.6, -1.1]);
  a.boite(col, [1.5, 1.05, 0.06], 0.04, a.mat(0x15171a, 'plastique'), [1.5, 5.85, -0.69]);
  a.ecran(col, 1.3, 0.85, [1.5, 5.85, -0.65], ecranStratos);
  a.texte(col, 'wilo', 0.9, 0.36, [1.5, 4.85, -0.695], { encre: '#00846f' });
  const led = new THREE.MeshBasicMaterial({ color: 0x3dff7a, toneMapped: false });
  for (const x of [1.1, 1.5, 1.9]) a.mesh(col, new THREE.SphereGeometry(0.05, 12, 8), led, [x, 6.6, -0.69]);
  const coll = a.piece(g0, 'Collecteur de maintien', [0.6, 0.9, 1.3], 0.15, [3.4, 3.4, 0.8]);
  const yc = vertical ? 1.0 : 3.1;
  a.cyl(coll, 0.2, 4.2, inox, [1.6, yc, 0.9], 'x');
  const aspi = a.piece(g0, null, [-0.5, 0, 0.6], 0.1);
  const ca = a.tube(aspi, [[xb, 0.9, -1], [xb, 0.55, -0.6], [xb + 0.6, 0.5, 0.6], [-0.9, 0.6, 1.0], [0, 0.75, 1.0], [3.2, 0.75, 1.0]], 0.2, inox, 60);
  a.eau(aspi, ca, () => 0.17, 50);
  for (let i = 0; i < n; i += 1) {
    const x = n === 1 ? 1.5 : 0.75 + i * 1.5;
    const pg = a.piece(g0, i === 0 ? 'Pompe multicellulaire' : null, [0, 0, 0.5], 0.2, [x, 1.4, 0.3]);
    const axe = new THREE.Group();
    if (vertical) {
      a.cyl(pg, 0.55, 0.5, a.mat(VERT, 'fonte'), [x, 0.5, 0.1]);
      a.cyl(pg, 0.42, 1.7, inox, [x, 1.55, 0.1]);
      axe.position.set(x, 1.5, 0.1);
      const m = new THREE.Group();
      m.position.set(x, 2.4, 0.1);
      pg.add(m);
      a.cyl(m, 0.5, 1.2, a.mat(VERT, 'peinture'), [0, 0.6, 0]);
      a.ailettes(m, 28, 0.5, 0.08, 1.0, 0.6, a.mat(VERT, 'peinture'));
      a.cyl(m, 0.54, 0.25, a.mat(0x15181b, 'plastique'), [0, 1.3, 0]);
    } else {
      a.cyl(pg, 0.5, 0.95, inox, [x, 0.95, 0.45], 'z');
      a.cyl(pg, 0.58, 0.14, a.mat(VERT, 'fonte'), [x, 0.95, 0.95], 'z');
      a.boite(pg, [0.9, 0.5, 0.9], 0.05, a.mat(VERT, 'peinture'), [x, 0.42, -0.5]);
      axe.position.set(x, 0.95, 0.4);
      axe.rotation.x = -Math.PI / 2;
      const m = new THREE.Group();
      m.position.set(x, 0.95, 0);
      m.rotation.x = -Math.PI / 2;
      pg.add(m);
      a.cyl(m, 0.48, 1.2, a.mat(VERT, 'peinture'), [0, 0.6, 0]);
      a.ailettes(m, 28, 0.48, 0.08, 1.0, 0.6, a.mat(VERT, 'peinture'));
      a.cyl(pg, 0.14, 1.9, inox, [x, 2.2, 0.6]);
    }
    pg.add(axe);
    for (let k = 0; k < 3; k += 1) roue(a, axe, 0.36, 0.12, 1, i, -0.3 + k * 0.3);
    a.boite(coll, [0.5, 0.09, 0.12], 0.03, a.mat(ROUGE, 'peinture'), [x + 0.15, yc + 0.28, 0.9]);
    const suite: V3[] = vertical
      ? [[x, 0.75, 0.9], [x, 0.7, 0.2], [x + 0.2, 1.1, 0.2], [x - 0.2, 1.5, 0], [x + 0.2, 1.9, 0.2], [x + 0.3, 1.4, 0.4], [x, yc, 0.9]]
      : [[x, 0.8, 1.0], [x, 0.95, 0.8], [x + 0.25, 1.1, 0.5], [x - 0.2, 0.8, 0.35], [x, 1.3, 0.5], [x, 2.2, 0.6], [x, yc - 0.1, 0.8]];
    a.trajets.push({ courbe: new THREE.CatmullRomCurve3([v(xb, 2.4, -1), v(xb, 0.9, -1), v(xb, 0.55, -0.6), v(xb + 0.6, 0.5, 0.6), v(-0.9, 0.6, 1.0), v(x - 0.5, 0.75, 1.0), ...suite.map((s) => v(...s)), v(x + 0.5, yc, 0.9), v(4.4, yc, 0.9)], false, 'centripetal'), rayon: () => 0.1, parent: g0, tete: i });
  }
  a.etiquette(g0, 'Bâche', 'flux', [xb, 8.4, -1]);
  a.etiquette(g0, 'Vers l’installation', 'flux', [4, yc + 0.5, 0.9]);
}

const NOYES: Forme[] = ['stratos', 'yonos', 'pico', 'starz', 'nova', 'topz', 'magna1', 'magna3', 'alpha', 'solar', 'comfort', 'up'];
/** Pompes dessinées sur un tuyau vertical ; les autres sur un tuyau horizontal. */
export const surTuyauVertical = (p: Pompe): boolean => NOYES.includes(p.forme);
const VENTILEES: Forme[] = ['giga', 'gigas', 'dpl', 'tp', 'tpe', 'ipz', 'atmosi'];

/** Construit le modèle d'une pompe. */
export function construirePompe(p: Pompe): Atelier {
  const a = new Atelier();
  if (NOYES.includes(p.forme)) rotorNoye(a, p);
  else if (VENTILEES.includes(p.forme)) enLigneVentilee(a, p.entraxe ? p : { ...p, dn: 80, entraxe: 440 });
  else if (['atmosn', 'atmosb', 'nb', 'nbe', 'nk'].includes(p.forme)) aspirationAxiale(a, p);
  else if (p.forme === 'isar') surpresseur(a, p);
  else if (p.forme === 'weh' || p.forme === 'wev') maintien(a, p);
  else relevage(a, p);
  return a;
}

/** Angle de vue de départ : face avant des têtes, trois quarts pour le reste. De côté en coupe et en éclaté. */
export function vueInitiale(p: Pompe, mode: 'reel' | 'eau' | 'eclate' = 'reel'): { a: number; b: number } {
  if (NOYES.includes(p.forme) && mode !== 'reel') return mode === 'eau' ? { a: 1.12, b: 1.3 } : { a: 1.02, b: 1.22 };
  if (NOYES.includes(p.forme)) return { a: 0.55, b: 1.28 };
  if (p.double) return { a: 0.72, b: 1.18 };
  if (['atmosn', 'atmosb', 'nb', 'nbe', 'nk'].includes(p.forme)) return { a: -0.5, b: 1.2 };
  return { a: 0.5, b: 1.22 };
}

export const objetPompe = (p: Pompe): Objet3D => ({
  id: p.id, cle: `${p.forme}-${p.double}-${p.acs ?? ''}-${p.bride}-${p.flotteur ?? ''}`, construire: () => construirePompe(p), vue: (mode) => vueInitiale(p, mode),
});
