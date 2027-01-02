import * as THREE from 'three';
import { Atelier, v as vec, type V3 } from '../pompes/outils3d';
import type { Servo, Vanne } from './donnees';
import { capsule, couler, creuser, cylindre, ellipsoide, fondre, type Sdf } from './fonte3d';
import { belimoRotatif, servo3D, teteMagnetique } from './servos3d';

/** Vannes motorisées à l'échelle : 1 = 100 mm. Tuyauterie suivant X, tige suivant Y. */

const ACIER = 0xd9dde0;
const LAITON = 0xc69a45;
const BRONZE = 0xc08a4a;
const FONTE = 0x34444a;
const ROSE = 0xff7fae;
const TUYAU = 0x8a949e;
const TROU = 0x0b0d10;
export const CHAUD = new THREE.Color(0xff5136);
export const FROID = new THREE.Color(0x3d8bff);

/** Diamètre, entraxe et nombre de trous des brides, mm. */
const PN16: Record<number, [number, number, number]> = { 15: [95, 65, 4], 20: [105, 75, 4], 25: [115, 85, 4], 32: [140, 100, 4], 40: [150, 110, 4], 50: [165, 125, 4], 65: [185, 145, 4], 80: [200, 160, 8], 100: [220, 180, 8], 125: [250, 210, 8], 150: [285, 240, 8], 200: [340, 295, 12], 250: [405, 355, 12], 300: [460, 410, 12], 350: [520, 470, 16], 400: [580, 525, 16], 450: [640, 585, 20], 500: [715, 650, 20], 600: [840, 770, 20] };
const PN6: Record<number, [number, number, number]> = { 15: [80, 55, 4], 20: [90, 65, 4], 25: [100, 75, 4], 32: [120, 90, 4], 40: [130, 100, 4], 50: [140, 110, 4], 65: [160, 130, 4], 80: [190, 150, 4], 100: [210, 170, 4], 125: [240, 200, 8], 150: [265, 225, 8] };
const LONGUEUR: Record<number, number> = { 15: 1.3, 20: 1.5, 25: 1.6, 32: 1.8, 40: 2, 50: 2.3, 65: 2.9, 80: 3.1, 100: 3.5, 125: 4, 150: 4.8 };
const bride = (v: Vanne): [number, number, number] => (v.pn === 6 ? PN6 : PN16)[v.dn] ?? PN16[v.dn] ?? PN16[150];

type Port = { d: number; dir: V3; nom?: 'A' | 'B' | 'AB' };
type Ctx = { a: Atelier; hyd: THREE.Group; v: Vanne; rp: number; mc: THREE.MeshPhysicalMaterial };

const quat = (dir: V3): THREE.Quaternion => new THREE.Quaternion().setFromUnitVectors(vec(0, 1, 0), vec(...dir));
const bague = (r0: number, r1: number, y0: number, y1: number, e = 0.02): [number, number][] => [[r0, y0], [r1 - e, y0], [r1, y0 + e], [r1, y1 - e], [r1 - e, y1], [r0, y1], [r0, y0]];

/** Matériel de raccordement d'un orifice. Repère local : Y vers l'extérieur, 0 = face de la vanne. */
function raccorder(c: Ctx, p: Port, i: number, nb: number): void {
  const { a, hyd, v, rp, mc } = c;
  const mt = a.mat(TUYAU, 'metal');
  const noir = a.mat(TROU, 'caoutchouc');
  const ac = a.mat(ACIER, 'metal', false);
  const k = 0.75 + rp * 0.9;
  const poser = (d: number, retard: number, texte?: string, ancre: V3 = [0, 0, 0]): THREE.Group => {
    const ext = a.piece(hyd, null, [p.dir[0] * d * k, p.dir[1] * d * k, p.dir[2] * d * k], retard);
    const g = new THREE.Group();
    g.quaternion.copy(quat(p.dir));
    g.position.set(p.dir[0] * p.d, p.dir[1] * p.d, p.dir[2] * p.d);
    ext.add(g);
    if (texte) a.etiquette(g, texte, 'eclate', ancre);
    return g;
  };
  const repere = (g: THREE.Object3D, y: number): void => {
    if (v.voies === 2 && v.tor) return;
    const teinte = p.nom === 'A' ? 0xe0452f : p.nom === 'B' ? 0x2f76e0 : p.nom === 'AB' ? 0xf08a24 : 0;
    if (teinte) a.tour(g, bague(rp + 0.05, rp + 0.075, y, y + 0.16, 0.008), a.mat(teinte, 'peinture'));
  };
  const premier = i === 0;
  const dernier = i === nb - 1;
  const papillon = v.racc === 'papillon' || v.racc === 'papillonLug';
  if (v.racc === 'bride' || papillon) {
    const [D, pcd, n] = bride(v);
    const [R, rb] = [D / 200, pcd / 200];
    const ep = 0.15 + rp * 0.09;
    const vis = Math.max(0.085, Math.min(0.2, rb * 0.1));
    if (!papillon) {
      const f = poser(0, 0);
      a.tour(f, bague(rp * 0.98, R, -ep, -0.02), mc);
      a.tour(f, bague(rp * 0.98, rb - vis * 1.3, -0.03, 0), mc);
      a.couronne(f, n, rb, vis, 0.09, -ep - 0.045, ac, Math.PI / n);
      a.tour(f, [[rp * 0.975, -0.001], [rp * 0.975, -ep - rp], [0, -ep - rp]], noir);
      const j = poser(0.55, 0.05, premier ? 'Joint fibre ACS rose' : undefined, [0, 0, rb - vis]);
      a.tour(j, bague(rp * 1.02, rb - vis * 1.15, 0, 0.022, 0.004), a.mat(ROSE, 'caoutchouc', false));
    }
    const y0 = papillon ? 0.0 : 0.024;
    const cb = poser(papillon ? 0.7 : 1.05, 0.1, dernier ? 'Contre-bride à souder' : undefined, [0, 0.1, R * 0.94]);
    a.tour(cb, bague(rp * 1.0, R, y0 + 0.02, y0 + ep), mt);
    a.tour(cb, bague(rp * 1.0, rb - vis * 1.3, y0, y0 + 0.03), mt);
    a.tour(cb, [[rp + 0.2, y0 + ep - 0.01], [rp + 0.16, y0 + ep + 0.05], [rp + 0.06, y0 + ep + 0.32], [rp + 0.045, y0 + ep + 0.38], [rp + 0.045, y0 + 1.5], [rp, y0 + 1.5]], mt);
    a.tour(cb, [[rp * 0.995, y0 + 0.002], [rp * 0.995, y0 + 1.5]], noir);
    repere(cb, y0 + 1.0);
    const yb = y0 + ep;
    if (!papillon || v.racc === 'papillonLug') {
      const b = poser(papillon ? 1.35 : 1.6, 0.15, dernier ? (papillon ? 'Vis, aucun joint' : 'Boulons') : undefined, [rb, 0.1, 0]);
      a.couronne(b, n, rb, vis, 0.1, yb + 0.05, ac, Math.PI / n);
      a.couronne(b, n, rb, vis * 0.55, 0.26, yb + (papillon ? -0.16 : 0.13), ac, Math.PI / n);
    } else {
      const b = poser(1.45, 0.15, dernier ? 'Tirants et écrous, aucun joint' : undefined, [rb, 0.1, 0]);
      a.couronne(b, n, rb, vis, 0.12, yb + 0.06, ac, Math.PI / n);
      a.couronne(b, n, rb, vis * 0.55, 0.14, yb + 0.16, ac, Math.PI / n);
      if (premier) { const t = poser(1.25, 0.15); a.couronne(t, n, rb, vis * 0.55, (p.d + yb) * 2, -p.d, ac, Math.PI / n); }
    }
  } else if (v.racc === 'G') {
    // Filetage mâle, joint plat, écrou tournant et manchon ALG.
    const re = rp * 1.25 + 0.05;
    const f = poser(0, 0);
    const filets: [number, number][] = [[rp * 0.98, -0.01], [re - 0.02, 0]];
    for (let q = 0; q < 7; q += 1) filets.push([re, -0.02 - q * 0.04], [re - 0.025, -0.04 - q * 0.04]);
    filets.push([re - 0.03, -0.34], [rp, -0.34]);
    a.tour(f, filets, mc);
    a.tour(f, [[rp * 0.975, -0.008], [rp * 0.975, -0.2 - rp], [0, -0.2 - rp]], noir);
    const laiton = a.mat(LAITON, 'laiton');
    const j = poser(0.5, 0.05);
    a.tour(j, bague(rp * 1.0, re - 0.03, 0, 0.025, 0.004), a.mat(0x2b2f33, 'caoutchouc', false));
    const e = poser(0.75, 0.08, premier ? 'Raccord à vis ALG' : undefined, [0, 0, re * 1.25]);
    a.mesh(e, new THREE.CylinderGeometry(re * 1.24, re * 1.24, 0.3, 8), laiton, [0, -0.08, 0]);
    a.tour(e, bague(rp, re * 1.14, 0.06, 0.13), laiton);
    a.mesh(e, new THREE.RingGeometry(rp * 1.02, re * 1.18, 8), a.mat(0x8a6a2a, 'laiton'), [0, -0.232, 0], [Math.PI / 2, 0, 0]);
    const t = poser(1.25, 0.12);
    a.tour(t, [[rp, 0.03], [re - 0.04, 0.03], [re - 0.04, 0.09], [rp + 0.07, 0.13], [rp + 0.07, 0.42], [rp + 0.05, 0.44], [rp, 0.44]], laiton);
    a.tour(t, [[rp + 0.045, 0.4], [rp + 0.045, 1.05], [rp, 1.05]], mt);
    a.tour(t, [[rp * 0.99, 0.028], [rp * 0.99, 1.05]], noir);
    repere(t, 0.68);
  } else {
    // Taraudage : six pans et tube fileté.
    const re = rp * 1.25 + 0.07;
    const f = poser(0, 0);
    a.mesh(f, new THREE.CylinderGeometry(re * 1.1, re * 1.1, 0.24, v.dn > 32 ? 8 : 6), mc, [0, -0.13, 0]);
    a.tour(f, [[rp * 1.05, 0.002], [rp * 1.0, -0.02], [rp, -0.3], [0, -0.3]], noir);
    const t = poser(0.9, 0.08, premier ? 'Tube fileté' : undefined, [0, 0.4, rp]);
    const filets: [number, number][] = [[rp * 0.9, -0.16]];
    for (let q = 0; q < 6; q += 1) filets.push([rp + 0.04, -0.15 + q * 0.04], [rp + 0.02, -0.13 + q * 0.04]);
    filets.push([rp + 0.045, 0.1], [rp + 0.045, 1.25], [rp * 0.95, 1.25]);
    a.tour(t, filets, mt);
    a.tour(t, [[rp * 0.94, -0.15], [rp * 0.94, 0.95]], noir);
    repere(t, 0.55);
  }
}

// ---------- Eau ----------

const courbe = (pts: V3[]): THREE.CatmullRomCurve3 => new THREE.CatmullRomCurve3(pts.map((p) => vec(...p)), false, 'centripetal');
const melangeDe = (o: number, c: THREE.Color): THREE.Color => c.copy(FROID).lerp(CHAUD, o);
const deg = (x: number): string => `${Math.round(x)} °C`;

/** Trajets de l'eau : A et B se mélangent vers AB (3 voies), ou passage simple (2 voies). */
function eaux(c: Ctx, sA: V3[], sB: V3[] | null, fin: V3[], rayon: number, anim: ((o: number) => void)[], tags: { A: V3; B?: V3; AB: V3 }): void {
  const { a, hyd, v } = c;
  const tmp = new THREE.Color();
  if (v.voies === 3 && sB) {
    a.eau(hyd, courbe([...sA]), () => rayon * 1.12, 50, CHAUD.getHex());
    a.eau(hyd, courbe([...sB]), () => rayon * 1.12, 50, FROID.getHex());
    const m = a.eau(hyd, courbe([sA[sA.length - 1], ...fin]), () => rayon * 1.12, 50);
    anim.push((o) => melangeDe(o, m.color));
    const teinte = (base: THREE.Color) => (t: number, o: number, x: THREE.Color): void => { const k = Math.max(0, Math.min(1, (t - 0.46) / 0.14)); x.copy(base).lerp(melangeDe(o, tmp), k); };
    a.trajets.push({ courbe: courbe([...sA, ...fin]), rayon: () => rayon * 0.86, parent: hyd, tete: 0, part: (o) => o, couleur: teinte(CHAUD) });
    a.trajets.push({ courbe: courbe([...sB, ...fin]), rayon: () => rayon * 0.86, parent: hyd, tete: 0, part: (o) => 1 - o, couleur: teinte(FROID) });
    a.etiquette(hyd, 'A', 'flux', tags.A, (o, t) => `A  Chaudière ${deg(t.chaud)}, ${Math.round(o * 100)} %`);
    if (tags.B) a.etiquette(hyd, 'B', 'flux', tags.B, (o, t) => `B  Retour ${deg(t.retour)}, ${Math.round((1 - o) * 100)} %`);
    a.etiquette(hyd, 'AB', 'flux', tags.AB, (o, t) => `AB  Réseau ${deg(t.retour + (t.chaud - t.retour) * o)}`);
  } else {
    a.eau(hyd, courbe([...sA, ...fin]), () => rayon * 1.12, 80, CHAUD.getHex());
    a.trajets.push({ courbe: courbe([...sA, ...fin]), rayon: () => rayon * 0.86, parent: hyd, tete: 0, part: (o) => o, couleur: (_, __, x) => { x.copy(CHAUD); } });
    a.etiquette(hyd, 'Entrée', 'flux', tags.A);
    a.etiquette(hyd, 'Sortie', 'flux', tags.AB, (o) => (o < 0.02 ? 'Vanne fermée' : `Ouverture ${Math.round(o * 100)} %`));
  }
}

const ports = (L: number, trois: boolean, tige: V3 = [0, -1, 0], B = L / 2): Port[] => [{ d: L / 2, dir: [-1, 0, 0], nom: trois ? 'A' : undefined }, ...(trois ? [{ d: B, dir: tige, nom: 'B' as const }] : []), { d: L / 2, dir: [1, 0, 0], nom: trois ? 'AB' : undefined }];

/** Place la commande au-dessus de la vanne et rend son animation. */
function commande(c: Ctx, y: number, leve: number, servo: Servo | undefined, parent: THREE.Object3D = c.hyd, dir: V3 = [0, 1, 0]): (o: number) => void {
  const { a, v } = c;
  const nom = v.integre ? (v.marque === 'Belimo' ? 'Servomoteur Belimo' : 'Servomoteur magnétique intégré') : servo ? `${servo.serie === 'RTN' ? 'Tête' : 'Servomoteur'} ${servo.ref}` : null;
  if (!nom) return () => undefined;
  const p = a.piece(parent, null, [dir[0] * leve, dir[1] * leve, dir[2] * leve], 0.1);
  const g = new THREE.Group();
  g.position.y = y;
  p.add(g);
  const d = v.integre
    ? v.marque === 'Belimo' ? belimoRotatif(a, g, v.integre.ref, v.dn > 100 ? 1.5 : v.dn > 65 ? 1.2 : 1) : teteMagnetique(a, g, v.gamme === 'MVF461H' || v.forme === 'magBronze' ? 'bleu' : 'noir', v.ref.split('.')[0].split('-')[0])
    : servo3D(a, g, servo!.serie, servo!.ref);
  a.etiquette(g, nom, 'eclate', [0, d.h * 0.72, 0.2]);
  return d.bouger ?? (() => undefined);
}

// ---------- Corps ----------

const teinteCorps = (v: Vanne): [number, 'fonte' | 'laiton' | 'inox' | 'peinture'] => {
  switch (v.forme) {
    case 'bride': case 'secteur': case 'magBride': case 'magFonte': return [v.forme === 'secteur' ? 0x3d5568 : FONTE, 'fonte'];
    case 'magInoxBride': case 'magInox': return [0xcfd3d6, 'inox'];
    case 'fil': case 'magBronze': return [BRONZE, 'laiton'];
    case 'papillon': case 'papillonLug': case 'belimo': return [v.marque === 'Belimo' ? 0x3a3f44 : 0x46586a, 'fonte'];
    case 'sphereG': case 'sphereRp': case 'radiateur': return [0xc9ccc8, 'metal' as 'inox'];
    case 'petite': case 'terminale': return [0xd3bd8a, 'laiton'];
    default: return [LAITON, 'laiton'];
  }
};

/** Vanne à soupape, droite ou 3 voies : corps coulé, sièges, clapet et chapeau. */
function soupape(c: Ctx, servo: Servo | undefined, anim: ((o: number) => void)[]): void {
  const { a, hyd, v, rp, mc } = c;
  const brides = v.racc === 'bride';
  const L = brides ? LONGUEUR[v.dn] ?? 4.8 : Math.max(0.95, rp * 4.4 + 0.15) + (v.forme === 'petite' || v.forme === 'terminale' ? -0.15 : 0.1);
  const trois = v.voies === 3;
  const ep = brides ? 0.15 + rp * 0.09 : 0.3;
  const B = brides ? L / 2 : L * 0.5;
  const mur = brides ? 0.08 + rp * 0.1 : 0.06 + rp * 0.08;
  const R = rp + mur;
  const yb = rp * 1.55 + 0.16;
  const prims: Sdf[] = [
    ellipsoide([0, rp * 0.05, 0], [rp * 1.75 + mur, rp * 1.45 + mur, rp * 1.5 + mur]),
    cylindre([-L / 2 + ep * 0.6, 0, 0], [L / 2 - ep * 0.6, 0, 0], R),
    cylindre([0, 0, 0], [0, yb - 0.02, 0], rp * 1.12 + mur * 0.9, 0.04),
  ];
  prims.push(trois ? cylindre([0, 0, 0], [0, -B + ep * 0.6, 0], R) : capsule([0, 0, 0], [0, -rp * 1.3, 0], rp * 0.9));
  const fente: Sdf[] = [cylindre([-L / 2, 0, 0], [-L / 2 + ep * 0.9, 0, 0], rp * 0.97, 0.01), cylindre([L / 2, 0, 0], [L / 2 - ep * 0.9, 0, 0], rp * 0.97, 0.01), cylindre([0, yb - 0.08, 0], [0, yb + 0.1, 0], rp * 0.95, 0.01)];
  if (trois) fente.push(cylindre([0, -B, 0], [0, -B + ep * 0.9, 0], rp * 0.97, 0.01));
  const f = creuser(fondre(rp * 0.75 + 0.06, ...prims), ...fente);
  const bx = L / 2 + 0.05;
  const bz = rp * 1.5 + mur + 0.25;
  const corps = a.piece(hyd, `Corps ${v.voies} voies`, [0, 0, 0], 0, [rp * 0.9, -rp * 0.8, rp * 1.2]);
  const pas = Math.max(0.022, L / 92);
  a.mesh(corps, couler(`s${v.dn}-${v.voies}-${brides}-${v.forme === 'petite'}`, f, [-bx, trois ? -B - 0.05 : -rp * 2.5 - 0.1, -bz], [bx, yb + 0.05, bz], pas), mc);
  // Marquage moulé : DN et PN, sens de montage.
  const zf = rp * 1.5 + mur + 0.012;
  a.texte(corps, `DN${v.dn}`, rp * 1.0, rp * 0.42, [0, rp * 0.28, zf], { encre: brides ? '#dfe7ea' : '#5b3f16', gras: 800 });
  a.texte(corps, `PN${v.pn}`, rp * 0.8, rp * 0.32, [0, -rp * 0.16, zf], { encre: brides ? '#dfe7ea' : '#5b3f16', gras: 700 });
  ports(L, trois, [0, -1, 0], B).forEach((p, i, t) => raccorder(c, p, i, t.length));

  // Chapeau.
  const S = 0.42 + rp * 0.1;
  const dClapet = yb + rp * 1.3 + 0.1;
  const dChapeau = dClapet + S + rp * 0.7;
  const chap = a.piece(hyd, brides ? 'Chapeau et presse-étoupe' : 'Presse-étoupe', [0, dChapeau, 0], 0.06, [-(rp * 1.2), yb + 0.1, 0.1]);
  const rc = rp * 1.35 + mur + 0.06;
  const mch = v.forme === 'petite' || v.forme === 'terminale' ? a.mat(0xcfc7ae, 'laiton') : mc;
  if (brides) {
    a.tour(chap, [[0.06, yb], [rc, yb], [rc + 0.02, yb + 0.03], [rc + 0.02, yb + 0.11], [rc - 0.02, yb + 0.14], [rc * 0.62, yb + 0.17], [0.27, yb + 0.26], [0.25, yb + S - 0.06], [0.06, yb + S - 0.06]], mch);
    a.couronne(chap, rp > 0.45 ? 8 : 4, rc - 0.07, 0.06, 0.07, yb + 0.17, a.mat(ACIER, 'metal', false), Math.PI / 4);
  } else {
    a.mesh(chap, new THREE.CylinderGeometry(rc * 0.93, rc * 0.93, 0.16, 8), mch, [0, yb + 0.06, 0]);
    a.tour(chap, [[0.05, yb + 0.14], [rc * 0.7, yb + 0.14], [0.22, yb + 0.22], [0.21, yb + S - 0.06], [0.05, yb + S - 0.06]], mch);
  }
  a.tour(chap, [[0.055, yb + S - 0.07], [0.15, yb + S - 0.07], [0.15, yb + S], [0.055, yb + S]], a.mat(LAITON, 'laiton', false));

  // Sièges fixes, clapet double et tige.
  const inox = a.mat(0xdfe3e6, 'inox', false);
  const rs = rp * 0.82;
  const ys = rp * 0.42;
  const siege = a.piece(hyd, null, [0, 0, 0]);
  for (const y of trois ? [ys, -ys] : [ys]) a.tour(siege, bague(rs * 0.94, rp * 1.12, y - rp * 0.07, y + rp * 0.07, 0.01), a.mat(0xb08a4a, 'laiton', false), [0, 0, 0]);
  const clapet = a.piece(hyd, 'Clapet et tige', [0, dClapet, 0], 0.03, [rs * 0.8, 0, 0]);
  const m = new THREE.Group();
  clapet.add(m);
  const course = rp * 0.5;
  // Posé au-dessus du siège A et au-dessous du siège B : la tige qui monte ouvre A et ferme B.
  const disque = (y: number, s: number): void => {
    a.tour(m, ([[0, 0], [rs * 0.9, 0], [rs * 1.04, rp * 0.07], [rs * 1.04, rp * 0.18], [rs * 0.7, rp * 0.24], [0, rp * 0.26]] as [number, number][]).map(([x, q]): [number, number] => [x, y + s * q]), inox);
    a.tour(m, ([[rs * 0.86, 0], [rs * 0.86, -rp * 0.26], [rs * 0.55, -rp * 0.34], [0, -rp * 0.36]] as [number, number][]).map(([x, q]): [number, number] => [x, y + s * q]), a.mat(0xc2c7cb, 'inox', false));
  };
  disque(ys + rp * 0.05, 1);
  if (trois) disque(-ys - rp * 0.05 - course, -1);
  a.cyl(m, Math.max(0.045, rp * 0.13), yb + S + 0.3 + ys + course, inox, [0, (yb + S + 0.3 - ys - course) / 2, 0]);
  const bouger = commande(c, yb + S - 0.02, dChapeau + 0.75, servo);
  anim.push((o) => { m.position.y = o * course; bouger(o); });

  const X = L / 2 + (brides ? 1.55 : 1.0);
  const Y = B + (brides ? 1.55 : 1.0);
  const sA: V3[] = [[-X, 0, 0], [-X * 0.7, 0, 0], [-L * 0.42, 0, 0], [-rp * 1.35, rp * 0.2, 0], [-rp * 0.85, rp * 0.95, 0], [-rp * 0.3, rp * 1.05, rp * 0.2], [0.02, ys, rp * 0.3], [rp * 0.35, rp * 0.04, rp * 0.12]];
  const sB: V3[] = [[0, -Y, 0], [0, -Y * 0.7, 0], [0, -B * 0.7, 0], [rp * 0.1, -rp * 1.0, rp * 0.3], [rp * 0.12, -ys, rp * 0.34], [rp * 0.35, -rp * 0.05, rp * 0.14]];
  eaux(c, sA, trois ? sB : null, [[rp * 0.95, 0, 0], [L * 0.42, 0, 0], [X * 0.7, 0, 0], [X, 0, 0]], rp * 0.78, anim, { A: [-X * 0.8, rp + 0.35, 0], B: [0, -Y * 0.86, 0], AB: [X * 0.8, rp + 0.35, 0] });
}

/** Vanne à secteur VBF21 : trois orifices dans le même plan, secteur tournant en façade. */
function secteur(c: Ctx, servo: Servo | undefined, anim: ((o: number) => void)[]): void {
  const { a, hyd, v, rp, mc } = c;
  const L = (LONGUEUR[v.dn] ?? 3) * 0.95;
  const ep = 0.15 + rp * 0.09;
  const R = rp + 0.1 + rp * 0.08;
  const rt = rp * 1.55 + 0.1;
  const zt = rp * 1.25 + 0.08;
  const f = creuser(fondre(rp * 0.5 + 0.05, cylindre([0, 0, -zt], [0, 0, zt], rt, 0.08), cylindre([-L / 2 + ep * 0.6, 0, 0], [L / 2 - ep * 0.6, 0, 0], R), cylindre([0, 0, 0], [0, -L / 2 + ep * 0.6, 0], R)),
    cylindre([-L / 2, 0, 0], [-L / 2 + ep, 0, 0], rp * 0.97, 0.01), cylindre([L / 2, 0, 0], [L / 2 - ep, 0, 0], rp * 0.97, 0.01), cylindre([0, -L / 2, 0], [0, -L / 2 + ep, 0], rp * 0.97, 0.01));
  const corps = a.piece(hyd, 'Corps à secteur, PN 6', [0, 0, 0], 0, [-rt * 0.6, rt * 0.7, 0]);
  a.mesh(corps, couler(`x${v.dn}`, f, [-L / 2 - 0.05, -L / 2 - 0.05, -zt - 0.1], [L / 2 + 0.05, rt + 0.1, zt + 0.1], Math.max(0.024, L / 92)), mc);
  ports(L, true).forEach((p, i, t) => raccorder(c, p, i, t.length));
  const face = new THREE.Group();
  face.rotation.x = Math.PI / 2;
  hyd.add(face);
  const couv = a.piece(face, 'Couvercle et axe', [0, zt + rp * 2.2, 0], 0.05, [-rt * 0.6, zt, 0]);
  a.tour(couv, [[0.1, zt], [rt * 1.02, zt], [rt * 1.05, zt + 0.03], [rt * 1.05, zt + 0.12], [rt * 0.98, zt + 0.15], [rt * 0.6, zt + 0.18], [0.3, zt + 0.3], [0.1, zt + 0.3]], mc);
  a.couronne(couv, 8, rt * 0.92, 0.065, 0.07, zt + 0.18, a.mat(ACIER, 'metal', false), Math.PI / 8);
  const rot = a.piece(face, 'Secteur de mélange', [0, zt + rp * 0.9, 0], 0.02, [rp, 0, 0]);
  const m = new THREE.Group();
  rot.add(m);
  const br = a.mat(0xc79a52, 'laiton', false);
  const ang = Math.PI * 0.56;
  const r0 = rt * 0.84;
  const coque = new THREE.CylinderGeometry(r0, r0, zt * 1.6, 30, 1, true, -ang / 2, ang);
  a.mesh(m, coque, br);
  a.mesh(m, new THREE.CylinderGeometry(r0 * 0.93, r0 * 0.93, zt * 1.6, 30, 1, true, -ang / 2, ang), br);
  for (const s of [-1, 1]) a.mesh(m, new THREE.CylinderGeometry(r0, r0, 0.06, 30, 1, false, -ang / 2, ang), br, [0, s * zt * 0.78, 0]);
  a.cyl(m, 0.1, zt * 2 + 0.5, a.mat(0xdfe3e6, 'inox', false), [0, 0.25, 0]);
  const bouger = commande(c, zt + 0.28, zt + rp * 2.2 + 0.9, servo, face);
  // Ouvert : le secteur masque B (bas) ; fermé : il masque A (gauche).
  anim.push((o) => { m.rotation.y = -Math.PI / 2 * (1 - o); bouger(o); });
  const X = L / 2 + 1.55;
  eaux(c, [[-X, 0, 0], [-X * 0.7, 0, 0], [-L * 0.4, 0, 0], [-rp * 0.7, 0, 0], [0, 0, 0]], [[0, -X, 0], [0, -X * 0.7, 0], [0, -L * 0.4, 0], [0, -rp * 0.7, 0], [rp * 0.15, -rp * 0.1, 0]], [[rp * 0.9, 0, 0], [L * 0.42, 0, 0], [X * 0.7, 0, 0], [X, 0, 0]], rp * 0.78, anim, { A: [-X * 0.8, rp + 0.35, 0], B: [0, -X * 0.86, 0], AB: [X * 0.8, rp + 0.35, 0] });
}

/** Vanne à boisseau sphérique, 2 voies ou 3 voies en L ou en T. */
function sphere(c: Ctx, servo: Servo | undefined, anim: ((o: number) => void)[]): void {
  const { a, hyd, v, rp, mc } = c;
  const trois = v.voies === 3;
  const rb = rp * 1.42;
  const mur = 0.07 + rp * 0.08;
  const L = rb * 2 + 0.75 + rp * 0.8;
  const H = rb + mur + 0.12;
  const t = /T$/.test(v.gamme);
  const prims: Sdf[] = [ellipsoide([0, 0, 0], [rb + mur + 0.05, rb + mur, rb + mur]), cylindre([-L / 2 + 0.2, 0, 0], [L / 2 - 0.2, 0, 0], rp + mur), cylindre([0, 0, 0], [0, H, 0], 0.22 + rp * 0.25, 0.03)];
  if (trois) prims.push(cylindre([0, 0, 0], [0, 0, L / 2 - 0.2], rp + mur));
  const trous: Sdf[] = [cylindre([-L / 2, 0, 0], [-L / 2 + 0.35, 0, 0], rp * 0.97, 0.01), cylindre([L / 2, 0, 0], [L / 2 - 0.35, 0, 0], rp * 0.97, 0.01)];
  if (trois) trous.push(cylindre([0, 0, L / 2], [0, 0, L / 2 - 0.35], rp * 0.97, 0.01));
  const corps = a.piece(hyd, `Corps laiton nickelé, ${v.voies} voies`, [0, 0, 0], 0, [-rb * 0.7, -rb * 0.8, 0]);
  const q = L / 2 + 0.05;
  a.mesh(corps, couler(`b${v.dn}-${v.voies}`, creuser(fondre(0.14 + rp * 0.25, ...prims), ...trous), [-q, -rb - mur - 0.1, -rb - mur - 0.1], [q, H + 0.06, trois ? q : rb + mur + 0.1], Math.max(0.02, L / 90)), mc);
  a.texte(corps, `DN${v.dn}`, rp * 1.3, rp * 0.5, [0, -rb * 0.1, trois ? -(rb + mur + 0.02) : rb + mur + 0.02], { encre: '#3b4043', rot: trois ? [0, Math.PI, 0] : [0, 0, 0] });
  const P: Port[] = trois ? [{ d: L / 2, dir: [-1, 0, 0], nom: 'A' }, { d: L / 2, dir: [1, 0, 0], nom: 'B' }, { d: L / 2, dir: [0, 0, 1], nom: 'AB' }] : ports(L, false);
  P.forEach((p, i, l) => raccorder(c, p, i, l.length));
  const pb = a.piece(hyd, trois ? `Sphère percée en ${t ? 'T' : 'L'}` : 'Sphère et axe', [0, H + rb * 1.5 + 0.2, 0], 0.04, [rb * 0.8, 0, 0.1]);
  const m = new THREE.Group();
  pb.add(m);
  const e = rb * 1.4;
  const perce: Sdf[] = trois ? [capsule([0, 0, 0], [0, 0, e], rp * 0.94), capsule([0, 0, 0], [-e, 0, 0], rp * 0.94), ...(t ? [capsule([0, 0, 0], [e, 0, 0], rp * 0.94)] : [])] : [capsule([-e, 0, 0], [e, 0, 0], rp * 0.94)];
  a.mesh(m, couler(`boule${v.dn}-${v.voies}-${t}`, creuser(ellipsoide([0, 0, 0], [rb, rb, rb]), ...perce), [-rb - 0.05, -rb - 0.05, -rb - 0.05], [rb + 0.05, rb + 0.05, rb + 0.05], rb / 34), a.mat(0xe4e7e9, 'metal', false));
  a.cyl(m, 0.075 + rp * 0.06, H - rb * 0.9 + 0.4, a.mat(0xdfe3e6, 'inox', false), [0, rb * 0.9 + (H - rb * 0.9 + 0.4) / 2, 0]);
  const bouger = commande(c, H - 0.02, H + rb * 3 + 1.1, servo);
  // 2 voies : un quart de tour ferme. 3 voies : la sphère passe de A à B.
  anim.push((o) => { m.rotation.y = trois ? (1 - o) * Math.PI * 0.5 : (1 - o) * Math.PI * 0.5; bouger(o); });
  const X = L / 2 + 0.95;
  if (trois) eaux(c, [[-X, 0, 0], [-X * 0.7, 0, 0], [-L * 0.4, 0, 0], [-rp * 0.75, 0, 0], [0, 0, rp * 0.1]], [[X, 0, 0], [X * 0.7, 0, 0], [L * 0.4, 0, 0], [rp * 0.75, 0, 0], [0, 0, rp * 0.1]], [[0, 0, rp * 0.9], [0, 0, L * 0.42], [0, 0, X * 0.7], [0, 0, X]], rp * 0.8, anim, { A: [-X * 0.8, rp + 0.35, 0], B: [X * 0.8, rp + 0.35, 0], AB: [0, -rp - 0.3, X * 0.8] });
  else eaux(c, [[-X, 0, 0], [-X * 0.7, 0, 0], [-L * 0.3, 0, 0], [0, 0, 0]], null, [[L * 0.3, 0, 0], [X * 0.7, 0, 0], [X, 0, 0]], rp * 0.8, anim, { A: [-X * 0.8, rp + 0.35, 0], AB: [X * 0.8, rp + 0.35, 0] });
}

/** Vanne papillon : bague, manchette EPDM, disque inox. Jamais de joint. */
function papillon(c: Ctx, servo: Servo | undefined, anim: ((o: number) => void)[]): void {
  const { a, hyd, v, rp, mc } = c;
  const [, pcd, n] = bride(v);
  const rb = pcd / 200;
  const ep = 0.4 + rp * 0.14;
  const vis = Math.max(0.085, Math.min(0.2, rb * 0.1));
  const R = rb - vis * 1.15;
  const H = R + 0.7 + rp * 0.2;
  const prims: Sdf[] = [cylindre([-ep / 2, 0, 0], [ep / 2, 0, 0], R, 0.04), cylindre([0, R * 0.8, 0], [0, H - 0.1, 0], 0.17 + rp * 0.1, 0.03), cylindre([0, H - 0.16, 0], [0, H, 0], 0.34 + rp * 0.12, 0.03), cylindre([0, -R * 0.85, 0], [0, -R - 0.16, 0], 0.16 + rp * 0.09, 0.04)];
  const trous: Sdf[] = [cylindre([-ep, 0, 0], [ep, 0, 0], rp * 1.06, 0.01)];
  for (let i = 0; i < n; i += 1) {
    const t = ((i + 0.5) / n) * Math.PI * 2;
    // Oreilles de centrage (4) ou oreilles taraudées (toutes).
    if (v.racc === 'papillonLug' || n === 4 || i % (n / 4) === 0) {
      prims.push(cylindre([-ep * 0.42, Math.cos(t) * rb, Math.sin(t) * rb], [ep * 0.42, Math.cos(t) * rb, Math.sin(t) * rb], vis * 2, 0.03));
      trous.push(cylindre([-ep, Math.cos(t) * rb, Math.sin(t) * rb], [ep, Math.cos(t) * rb, Math.sin(t) * rb], vis * 0.72, 0.01));
    }
  }
  const q = rb + vis * 2 + 0.1;
  const corps = a.piece(hyd, v.racc === 'papillonLug' ? 'Corps à oreilles taraudées' : 'Corps à oreilles de centrage', [0, 0, 0], 0, [0, -R * 0.7, R * 0.7]);
  a.mesh(corps, couler(`p${v.dn}-${v.racc}-${v.pn}`, creuser(fondre(0.1 + rp * 0.06, ...prims), ...trous), [-ep / 2 - 0.1, -q, -q], [ep / 2 + 0.1, H + 0.06, q], Math.max(0.022, (q * 2) / 110)), mc);
  const man = a.piece(hyd, 'Manchette EPDM', [0, 0, 0], 0, [0, rp * 0.75, rp * 0.75]);
  a.tour(man, [[rp * 1.0, -ep / 2 - 0.02], [rp * 1.18, -ep / 2 - 0.025], [rp * 1.18, -ep / 2 + 0.01], [rp * 1.07, -ep / 2 + 0.03], [rp * 1.07, ep / 2 - 0.03], [rp * 1.18, ep / 2 - 0.01], [rp * 1.18, ep / 2 + 0.025], [rp * 1.0, ep / 2 + 0.02], [rp * 1.0, -ep / 2 - 0.02]], a.mat(0x17191b, 'caoutchouc', false), [0, 0, 0], [0, 0, Math.PI / 2]);
  const d = a.piece(hyd, null, [0, 0, 0]);
  const m = new THREE.Group();
  d.add(m);
  const inox = a.mat(0xdfe3e6, 'inox', false);
  a.tour(m, [[0, -rp * 0.13], [rp * 0.3, -rp * 0.12], [rp * 0.9, -rp * 0.045], [rp * 0.985, -rp * 0.02], [rp * 0.985, rp * 0.02], [rp * 0.9, rp * 0.045], [rp * 0.3, rp * 0.12], [0, rp * 0.13]], inox, [0, 0, 0], [0, 0, Math.PI / 2]);
  a.cyl(m, rp * 0.15, rp * 1.96, inox, [0, 0, 0]);
  a.cyl(m, 0.07 + rp * 0.05, H - rp + 0.25, inox, [0, (H + rp + 0.25) / 2, 0]);
  a.etiquette(m, 'Papillon inox', 'eclate', [0, -rp * 0.3, rp * 0.5]);
  ports(ep, false).forEach((p, i, t) => raccorder(c, p, i, t.length));
  const bouger = commande(c, H - 0.01, 1.3 + rp * 0.4, servo);
  anim.push((o) => { m.rotation.y = (1 - o) * 0 + o * Math.PI * 0.49; bouger(o); });
  const X = ep / 2 + 1.5;
  eaux(c, [[-X, 0, 0], [-X * 0.66, 0, 0], [-X * 0.33, 0, 0], [0, 0, 0]], null, [[X * 0.33, 0, 0], [X * 0.66, 0, 0], [X, 0, 0]], rp * 0.84, anim, { A: [-X * 0.9, rp + 0.35, 0], AB: [X * 0.9, rp + 0.35, 0] });
}

/** Vanne combinée PICV : équilibrage, régulateur de pression et réglage dans le même corps. */
function picv(c: Ctx, servo: Servo | undefined, anim: ((o: number) => void)[]): void {
  const { a, hyd, v, rp, mc } = c;
  const brides = v.racc === 'bride';
  const L = brides ? LONGUEUR[v.dn] ?? 3 : rp * 5.2 + 0.55;
  const mur = 0.055 + rp * 0.09;
  const h = rp * 1.5 + 0.2;
  const ep = brides ? 0.2 : 0.3;
  const f = creuser(fondre(0.08 + rp * 0.4, cylindre([-L / 2 + ep * 0.6, 0, 0], [L / 2 - ep * 0.6, 0, 0], rp + mur), ellipsoide([-rp * 0.2, 0, 0], [rp * 1.8 + mur, rp * 1.35 + mur, rp * 1.35 + mur]), cylindre([0, 0, 0], [0, h, 0], rp * 1.1 + 0.07, 0.03), cylindre([0, 0, 0], [0, -rp * 1.6 - 0.14, 0], rp * 1.05 + 0.04, 0.05)),
    cylindre([-L / 2, 0, 0], [-L / 2 + ep, 0, 0], rp * 0.97, 0.01), cylindre([L / 2, 0, 0], [L / 2 - ep, 0, 0], rp * 0.97, 0.01));
  const corps = a.piece(hyd, 'Corps avec régulateur de pression', [0, 0, 0], 0, [rp * 0.8, -rp, rp]);
  a.mesh(corps, couler(`c${v.dn}-${v.racc}`, f, [-L / 2 - 0.05, -rp * 1.6 - 0.25, -rp * 1.45 - mur - 0.15], [L / 2 + 0.05, h + 0.05, rp * 1.45 + mur + 0.15], Math.max(0.016, L / 92)), mc);
  a.mesh(corps, new THREE.CylinderGeometry(rp * 1.1, rp * 1.1, 0.1, 6), mc, [0, -rp * 1.6 - 0.16, 0]);
  // Prises de pression : amont rouge, aval bleue.
  ([[-1, 0xd3202e], [1, 0x2f6fe0]] as const).forEach(([s, t]) => {
    const g = a.piece(hyd, s < 0 ? 'Prises de pression' : null, [0, 0.0, 0.9], 0.05, [s * (rp * 1.5 + 0.1), 0.1, rp + 0.35]);
    const o = new THREE.Group();
    o.position.set(s * (rp * 1.5 + 0.1), rp * 0.3, rp * 0.75);
    o.rotation.x = Math.PI * 0.32;
    g.add(o);
    a.mesh(o, new THREE.CylinderGeometry(0.075, 0.075, 0.12, 6), mc, [0, 0.14, 0]);
    a.cyl(o, 0.065, 0.2, a.mat(t, 'plastique', false), [0, 0.3, 0]);
    a.tube(g, [[s * (rp * 1.5 + 0.1), rp * 0.3 + 0.2, rp * 0.75 + 0.3], [s * (rp * 1.5 + 0.14), rp * 0.3 + 0.05, rp * 0.75 + 0.42], [s * (rp * 1.5 + 0.1), rp * 0.3 - 0.1, rp * 0.75 + 0.3]], 0.012, a.mat(t, 'plastique', false), 14);
  });
  ports(L, false).forEach((p, i, t) => raccorder(c, p, i, t.length));
  const bag = a.piece(hyd, 'Bague de réglage du débit', [0, 1.0, 0], 0.04, [rp + 0.1, h, 0.1]);
  a.tour(bag, bague(0.05, rp * 1.05 + 0.1, h, h + 0.14), a.mat(0x2a2d30, 'plastique', false));
  a.ailettes(bag, 28, rp * 1.05 + 0.1, 0.025, 0.1, h + 0.07, a.mat(0x2a2d30, 'plastique', false), 0.02);
  a.tour(bag, bague(0.05, 0.2, h + 0.13, h + 0.24), a.mat(LAITON, 'laiton', false));
  const cl = a.piece(hyd, 'Clapet', [0, 0.5, 0], 0.02, [0, 0, 0]);
  const m = new THREE.Group();
  cl.add(m);
  const inox = a.mat(0xdfe3e6, 'inox', false);
  a.tour(m, [[0, -rp * 0.5], [rp * 0.5, -rp * 0.45], [rp * 0.85, 0], [rp * 0.85, rp * 0.2], [0, rp * 0.25]], inox);
  a.cyl(m, 0.045, h + 0.25, inox, [0, (h + 0.25) / 2, 0]);
  const ressort = new THREE.Group();
  hyd.add(ressort);
  a.tube(ressort, Array.from({ length: 61 }, (_, i): V3 => [Math.cos(i * 0.62) * rp * 0.62, -rp * 1.5 + (i / 60) * rp * 0.85, Math.sin(i * 0.62) * rp * 0.62]), 0.02 + rp * 0.02, inox, 240);
  const bouger = commande(c, h + 0.22, 2.0, servo);
  anim.push((o) => { m.position.y = o * rp * 0.5; ressort.scale.y = 1 - o * 0.16; bouger(o); });
  const X = L / 2 + 0.95;
  eaux(c, [[-X, 0, 0], [-X * 0.66, 0, 0], [-L * 0.38, 0, 0], [-rp * 0.9, -rp * 0.3, 0], [-rp * 0.1, -rp * 0.72, rp * 0.3]], null, [[rp * 0.6, -rp * 0.1, rp * 0.2], [rp * 1.4, 0, 0], [L * 0.42, 0, 0], [X * 0.7, 0, 0], [X, 0, 0]], rp * 0.72, anim, { A: [-X * 0.8, rp + 0.35, 0], AB: [X * 0.8, rp + 0.35, 0] });
}

/** Vanne de radiateur droite, équerre ou inversée. */
function radiateur(c: Ctx, servo: Servo | undefined, anim: ((o: number) => void)[]): void {
  const { a, hyd, v, rp, mc } = c;
  const equerre = v.gamme !== 'VPD';
  const r = rp + 0.06;
  const b = equerre ? 0.45 : 0.5;
  const f = fondre(0.08, cylindre([equerre ? 0 : -b + 0.12, 0, 0], [b - 0.12, 0, 0], r), cylindre([0, 0, 0], [0, 0.34, 0], r * 1.05, 0.03), ellipsoide([0, 0, 0], [r * 1.35, r * 1.3, r * 1.3]), ...(equerre ? [cylindre([0, 0, 0], [0, -b + 0.12, 0], r)] : []));
  const corps = a.piece(hyd, 'Corps nickelé', [0, 0, 0], 0, [r, -r, r]);
  a.mesh(corps, couler(`r${v.dn}-${equerre}`, f, [-b - 0.05, -b - 0.05, -0.4], [b + 0.05, 0.42, 0.4], 0.016), mc);
  const P: Port[] = [{ d: b, dir: equerre ? [0, -1, 0] : [-1, 0, 0] }, { d: b, dir: [1, 0, 0] }];
  P.forEach((p, i) => raccorder(c, p, i, 2));
  const bag = a.piece(hyd, 'Préréglage du débit', [0, 0.8, 0], 0.04, [0.15, 0.4, 0.1]);
  a.tour(bag, bague(0.04, 0.17, 0.33, 0.43), a.mat(0xf0c23c, 'plastique', false));
  a.cyl(bag, 0.13, 0.12, mc, [0, 0.47, 0]);
  const tige = a.cyl(bag, 0.03, 0.2, a.mat(0xdfe3e6, 'inox', false), [0, 0.56, 0]);
  const bouger = commande(c, 0.48, 1.7, servo);
  anim.push((o) => { tige.position.y = 0.52 + o * 0.04; bouger(o); });
  const X = b + 0.95;
  eaux(c, equerre ? [[0, -X, 0], [0, -X * 0.66, 0], [0, -0.3, 0], [0.02, 0.02, 0]] : [[-X, 0, 0], [-X * 0.66, 0, 0], [-0.3, 0, 0], [0, 0.02, 0]], null, [[0.3, 0, 0], [X * 0.66, 0, 0], [X, 0, 0]], rp * 0.8, anim, { A: equerre ? [0, -X * 0.85, 0] : [-X * 0.8, rp + 0.3, 0], AB: [X * 0.8, rp + 0.3, 0] });
}

export function construireVanne(v: Vanne, servo?: Servo): Atelier {
  const a = new Atelier();
  const hyd = new THREE.Group();
  a.racine.add(hyd);
  const [t, f] = teinteCorps(v);
  const c: Ctx = { a, hyd, v, rp: Math.max(10, v.dn) / 200, mc: a.mat(t, f) };
  const anim: ((o: number) => void)[] = [];
  switch (v.forme) {
    case 'secteur': secteur(c, servo, anim); break;
    case 'sphereG': case 'sphereRp': sphere(c, servo, anim); break;
    case 'papillon': case 'papillonLug': case 'belimo': papillon(c, servo, anim); break;
    case 'picv': picv(c, servo, anim); break;
    case 'radiateur': radiateur(c, servo, anim); break;
    default: soupape(c, servo, anim);
  }
  a.ouvrir = (o) => anim.forEach((x) => x(o));
  a.ouvrir(0.5);
  return a;
}
