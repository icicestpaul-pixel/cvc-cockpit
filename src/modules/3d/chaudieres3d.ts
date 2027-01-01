import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import type { Mat } from './base3d';

/** Réglages affichés dans la vue 3D des chaudières (cascade, pack hydraulique, fumisterie). */
export type OptionsChaudiere = {
  /** Nombre de chaudières en cascade (1 à 4). */
  qty?: number;
  /** Pack hydraulique (bouteille de découplage, circulateur, collecteurs). Vrai par défaut. */
  hydraulicKit?: boolean;
  /** Type de raccordement des fumées. */
  flue?: 'B23' | 'B23P' | 'C13' | 'C33' | 'C53';
  /** Vannes d'isolement sur les collecteurs. */
  isolation?: boolean;
  /** Module de neutralisation des condensats. */
  neutralise?: boolean;
  /** Nombre de vannes 3 voies motorisées sur le départ secondaire. */
  v3vCircuits?: number;
};

const FLUE_LABEL: Record<NonNullable<OptionsChaudiere['flue']>, string> = {
  B23: 'Cheminée B23',
  B23P: 'Cheminée B23P',
  C13: 'Ventouse C13',
  C33: 'Ventouse C33',
  C53: 'Ventouse C53',
};

const V = (x: number, y: number, z: number): THREE.Vector3 => new THREE.Vector3(x, y, z);

/** Matériaux propres aux scènes de chaufferie. */
function matSpeciaux() {
  return {
    inox: new THREE.MeshStandardMaterial({ color: 0xdfe4ea, roughness: 0.16, metalness: 0.95 }),
    bleu: new THREE.MeshStandardMaterial({ color: 0x0071e3, roughness: 0.35, metalness: 0.35 }),
    laiton: new THREE.MeshStandardMaterial({ color: 0xc9a24b, roughness: 0.3, metalness: 0.85 }),
    isolant: new THREE.MeshStandardMaterial({ color: 0x3b414b, roughness: 0.85, metalness: 0.05 }),
  };
}
type Spec = ReturnType<typeof matSpeciaux>;

/* --------------------------------------------------------------- Géométries */

function arrondi(
  g: THREE.Group,
  m: THREE.Material,
  w: number,
  h: number,
  d: number,
  r: number,
  x: number,
  y: number,
  z: number,
): THREE.Mesh {
  const rayon = Math.max(0.001, Math.min(r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001));
  const mesh = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 4, rayon), m);
  mesh.position.set(x, y, z);
  g.add(mesh);
  return mesh;
}

function bloc(g: THREE.Group, m: THREE.Material, w: number, h: number, d: number, x: number, y: number, z: number): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  mesh.position.set(x, y, z);
  g.add(mesh);
  return mesh;
}

function tube(g: THREE.Group, m: THREE.Material, r: number, h: number, x: number, y: number, z: number): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 28), m);
  mesh.position.set(x, y, z);
  g.add(mesh);
  return mesh;
}

function tubeAxe(
  g: THREE.Group,
  m: THREE.Material,
  r: number,
  h: number,
  axe: 'x' | 'y' | 'z',
  x: number,
  y: number,
  z: number,
): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 28), m);
  if (axe === 'x') mesh.rotation.z = Math.PI / 2;
  else if (axe === 'z') mesh.rotation.x = Math.PI / 2;
  mesh.position.set(x, y, z);
  g.add(mesh);
  return mesh;
}

function entre(g: THREE.Group, m: THREE.Material, a: THREE.Vector3, b: THREE.Vector3, r: number, seg = 20): THREE.Mesh {
  const dir = new THREE.Vector3().subVectors(b, a);
  const len = Math.max(0.001, dir.length());
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, seg), m);
  mesh.position.copy(a).addScaledVector(dir, 0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  g.add(mesh);
  return mesh;
}

function tuyau(g: THREE.Group, m: THREE.Material, points: THREE.Vector3[], r: number): void {
  for (let i = 0; i < points.length - 1; i++) entre(g, m, points[i], points[i + 1], r);
  for (let i = 1; i < points.length - 1; i++) {
    const coude = new THREE.Mesh(new THREE.SphereGeometry(r * 1.02, 18, 14), m);
    coude.position.copy(points[i]);
    g.add(coude);
  }
}

/* --------------------------------------------------------- Textures dessinées */

function textureDessin(larg: number, haut: number, dessiner: (ctx: CanvasRenderingContext2D) => void): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = larg;
  canvas.height = haut;
  const ctx = canvas.getContext('2d');
  if (ctx) dessiner(ctx);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/** Plaque avec un texte. Fond transparent si `fond` est vide. Le texte est ajusté à la largeur. */
function plaqueTexte(texte: string, larg: number, haut: number, fond: string, couleur: string, taille = 96, gras = 700): THREE.Mesh {
  const tex = textureDessin(512, Math.max(64, Math.round((512 * haut) / larg)), (ctx) => {
    const cw = ctx.canvas.width;
    const ch = ctx.canvas.height;
    if (fond) {
      ctx.fillStyle = fond;
      ctx.fillRect(0, 0, cw, ch);
    }
    ctx.fillStyle = couleur;
    const police = (px: number): string => `${gras} ${px}px -apple-system, "Helvetica Neue", Arial, sans-serif`;
    ctx.font = police(taille);
    const largeurTexte = ctx.measureText(texte).width;
    if (largeurTexte > cw * 0.86) ctx.font = police(Math.max(24, Math.floor((taille * cw * 0.86) / largeurTexte)));
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(texte, cw / 2, ch / 2 + 4);
  });
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5, metalness: 0, transparent: !fond, toneMapped: false });
  return new THREE.Mesh(new THREE.PlaneGeometry(larg, haut), mat);
}

/** Écran de commande lumineux : fond sombre, texte cyan. */
function ecranTexte(lignes: string[], larg: number, haut: number): THREE.Mesh {
  const tex = textureDessin(512, Math.max(64, Math.round((512 * haut) / larg)), (ctx) => {
    const cw = ctx.canvas.width;
    const ch = ctx.canvas.height;
    const grad = ctx.createLinearGradient(0, 0, 0, ch);
    grad.addColorStop(0, '#08182b');
    grad.addColorStop(1, '#040b14');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, cw, ch);
    ctx.fillStyle = '#6fd3ff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '700 130px -apple-system, "Helvetica Neue", Arial, sans-serif';
    ctx.fillText(lignes[0], cw / 2, ch * (lignes.length > 1 ? 0.36 : 0.5));
    if (lignes[1]) {
      ctx.font = '500 84px -apple-system, "Helvetica Neue", Arial, sans-serif';
      ctx.fillStyle = '#a9c4dd';
      ctx.fillText(lignes[1], cw / 2, ch * 0.72);
    }
  });
  return new THREE.Mesh(new THREE.PlaneGeometry(larg, haut), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
}

function bouton(g: THREE.Group, m: THREE.Material, x: number, y: number, z: number, r = 0.016): void {
  tubeAxe(g, m, r, 0.014, 'z', x, y, z);
}

/* ============================================================== CHAUDIÈRES */

/** Corps d'une Varmax 2 (chaudière sol), origine au sol, façade vers +z. */
function corpsVarmax(m: Mat, s: Spec, kW: number): { g: THREE.Group; collier: THREE.Vector3 } {
  const g = new THREE.Group();

  // Socle et pieds réglables.
  arrondi(g, m.sombre, 0.86, 0.12, 0.84, 0.03, 0, 0.06, 0);
  for (const x of [-0.34, 0.34]) {
    for (const z of [-0.32, 0.32]) tube(g, m.sombre, 0.04, 0.04, x, 0.015, z);
  }
  bloc(g, m.sombre, 0.78, 0.03, 0.76, 0, 0.135, 0);

  // Carrosserie.
  arrondi(g, m.blanc, 0.80, 1.64, 0.78, 0.06, 0, 0.96, 0);
  arrondi(g, m.blanc, 0.83, 0.035, 0.81, 0.014, 0, 1.797, 0);

  // Façade haute : bandeau bleu Atlantic.
  arrondi(g, m.navy, 0.66, 0.36, 0.028, 0.014, 0, 1.52, 0.392);
  const marque = plaqueTexte('ATLANTIC', 0.34, 0.085, '', '#ffffff', 108, 800);
  marque.position.set(0, 1.575, 0.408);
  g.add(marque);
  const modele = plaqueTexte('VARMAX 2', 0.25, 0.05, '', '#bcd6ff', 96, 600);
  modele.position.set(0, 1.465, 0.408);
  g.add(modele);

  // Bandeau de commande.
  arrondi(g, m.sombre, 0.66, 0.21, 0.024, 0.012, 0, 1.17, 0.392);
  const ecran = ecranTexte([`${kW} kW`, '75 °C'], 0.30, 0.122);
  ecran.position.set(0, 1.175, 0.407);
  g.add(ecran);
  for (const x of [-0.26, -0.22, -0.18, -0.14]) bouton(g, m.acier, x, 1.17, 0.407);
  const molette = tubeAxe(g, m.acier, 0.034, 0.02, 'z', 0.25, 1.17, 0.407);
  molette.rotation.z = 0.4;
  tubeAxe(g, m.sombre, 0.006, 0.024, 'z', 0.25, 1.17, 0.417);

  // Porte basse avec grille d'aération.
  arrondi(g, m.grisClair, 0.66, 0.80, 0.024, 0.012, 0, 0.665, 0.392);
  for (let i = 0; i < 9; i++) arrondi(g, m.blanc, 0.54, 0.018, 0.012, 0.008, 0, 0.385 + i * 0.048, 0.406);
  tubeAxe(g, m.acier, 0.012, 0.16, 'y', 0.27, 0.72, 0.41);

  // Poignées latérales.
  for (const x of [-0.425, 0.425]) tubeAxe(g, m.acier, 0.016, 0.22, 'y', x, 1.05, 0);

  // Piquages à l'arrière (départ / retour) et condensats.
  tubeAxe(g, m.acier, 0.036, 0.08, 'z', 0.22, 0.46, -0.405);
  tubeAxe(g, m.acier, 0.036, 0.08, 'z', -0.22, 0.30, -0.405);
  tubeAxe(g, m.acier, 0.026, 0.08, 'z', 0.30, 0.22, -0.405);
  tube(g, m.blanc, 0.016, 0.22, 0.33, 0.12, -0.32);
  tube(g, m.blanc, 0.016, 0.10, 0.36, 0.03, -0.32);
  tubeAxe(g, m.blanc, 0.016, 0.10, 'x', 0.31, 0.03, -0.32);

  // Collier de fumées.
  tube(g, s.inox, 0.115, 0.11, 0, 1.87, -0.14);
  tube(g, m.sombre, 0.125, 0.03, 0, 1.935, -0.14);

  return { g, collier: V(0, 1.95, -0.14) };
}

/** Corps d'une Varfree Evo (chaudière murale). Origine au mur (z = 0), façade vers +z. */
function corpsVarfree(m: Mat, s: Spec, kW: number): { g: THREE.Group; collier: THREE.Vector3 } {
  const g = new THREE.Group();

  // Rails de fixation muraux.
  for (const x of [-0.15, 0.15]) bloc(g, m.acier, 0.03, 0.56, 0.018, x, 1.40, 0.012);
  arrondi(g, m.acier, 0.30, 0.03, 0.08, 0.008, 0, 1.80, 0.06);

  // Carrosserie murale.
  arrondi(g, m.blanc, 0.46, 0.78, 0.36, 0.055, 0, 1.46, 0.20);
  arrondi(g, m.navy, 0.40, 0.27, 0.022, 0.012, 0, 1.665, 0.385);
  const marque = plaqueTexte('ATLANTIC', 0.25, 0.06, '', '#ffffff', 108, 800);
  marque.position.set(0, 1.70, 0.398);
  g.add(marque);
  const modele = plaqueTexte('VARFREE EVO', 0.21, 0.04, '', '#bcd6ff', 96, 600);
  modele.position.set(0, 1.605, 0.398);
  g.add(modele);

  // Écran et commandes.
  arrondi(g, m.sombre, 0.40, 0.15, 0.022, 0.01, 0, 1.42, 0.385);
  const ecran = ecranTexte([`${kW} kW`, '70 °C'], 0.19, 0.085);
  ecran.position.set(-0.075, 1.42, 0.399);
  g.add(ecran);
  for (const x of [0.05, 0.09, 0.13]) bouton(g, m.acier, x, 1.42, 0.399, 0.013);
  const molette = tubeAxe(g, m.acier, 0.028, 0.018, 'z', 0.155, 1.42, 0.399);
  molette.rotation.z = -0.5;
  tubeAxe(g, m.sombre, 0.005, 0.02, 'z', 0.155, 1.42, 0.408);

  // Capot inférieur.
  arrondi(g, m.grisClair, 0.42, 0.33, 0.022, 0.012, 0, 1.155, 0.382);
  const badge = plaqueTexte('CONDENSATION', 0.19, 0.032, '', '#6b7787', 72, 600);
  badge.position.set(-0.05, 1.155, 0.396);
  g.add(badge);

  // Raccords sous la chaudière.
  for (const x of [-0.15, -0.075, 0, 0.075, 0.15]) {
    tube(g, m.acier, 0.014, 0.17, x, 0.985, 0.20);
    tube(g, s.laiton, 0.021, 0.035, x, 0.955, 0.20);
  }
  // Piège à condensats.
  tube(g, m.blanc, 0.013, 0.16, 0.185, 0.99, 0.24);
  tubeAxe(g, m.blanc, 0.013, 0.09, 'x', 0.14, 0.92, 0.24);

  // Collier de fumées.
  tube(g, s.inox, 0.06, 0.08, 0, 1.885, 0.14);
  tube(g, m.sombre, 0.068, 0.025, 0, 1.93, 0.14);

  return { g, collier: V(0, 1.94, 0.14) };
}

/* -------------------------------------------------------------- Fumisterie */

function fumiere(m: Mat, s: Spec, collier: THREE.Vector3, type: NonNullable<OptionsChaudiere['flue']>, murZ: number, grand: boolean): THREE.Group {
  const g = new THREE.Group();
  const r = grand ? 0.10 : 0.055;
  const haut = 2.55;
  if (type === 'C13') {
    tuyau(g, s.inox, [collier, V(collier.x, collier.y + 0.40, collier.z), V(collier.x, collier.y + 0.40, murZ - 0.08)], r);
    tubeAxe(g, m.gris, r + 0.035, 0.02, 'z', collier.x, collier.y + 0.40, murZ + 0.01);
  } else if (type === 'C33') {
    tube(g, s.inox, r * 0.72, haut - collier.y, collier.x, (haut + collier.y) / 2, collier.z);
    tube(g, m.blanc, r * 1.05, haut - collier.y - 0.25, collier.x, (haut - 0.25 + collier.y) / 2, collier.z);
    tube(g, m.gris, r * 1.12, 0.03, collier.x, collier.y + 0.12, collier.z);
  } else if (type === 'C53') {
    for (const dx of [-r * 0.85, r * 0.85]) {
      tube(g, s.inox, r * 0.5, haut - 0.15 - collier.y, collier.x + dx, (haut - 0.15 + collier.y) / 2, collier.z);
    }
  } else {
    tube(g, s.inox, r, haut - collier.y, collier.x, (haut + collier.y) / 2, collier.z);
    tube(g, m.gris, r + 0.015, 0.05, collier.x, collier.y + 0.28, collier.z);
    tube(g, m.gris, r + 0.02, 0.06, collier.x, haut - 0.03, collier.z);
  }
  return g;
}

/* --------------------------------------------------------- Pack hydraulique */

function vanne(g: THREE.Group, m: Mat, s: Spec, x: number, y: number, z: number, axe: 'x' | 'y' | 'z', r: number): void {
  tubeAxe(g, s.laiton, r * 1.25, r * 1.7, axe, x, y, z);
  tubeAxe(g, m.rouge, r * 0.65, r * 2.2, axe, x, y, z);
}

function circulateur(g: THREE.Group, m: Mat, s: Spec, x: number, y: number, z: number, r: number): void {
  tubeAxe(g, s.inox, r, r * 1.5, 'z', x, y, z);
  tubeAxe(g, s.bleu, r * 0.72, r * 1.9, 'y', x, y + r * 1.6, z);
  tube(g, m.sombre, r * 0.78, 0.02, x, y + r * 2.55, z);
  tubeAxe(g, m.acier, r * 0.35, 0.08, 'z', x, y + r * 1.7, z + r * 1.05);
}

function bouteille(g: THREE.Group, m: Mat, s: Spec, x: number, z: number, r: number, h: number): void {
  arrondi(g, m.sombre, r * 2.2, 0.07, r * 2.2, 0.02, x, 0.035, z);
  tube(g, s.isolant, r, h, x, 0.07 + h / 2, z);
  tube(g, s.inox, r * 1.02, 0.045, x, 0.09, z);
  tube(g, s.inox, r * 1.02, 0.045, x, 0.07 + h - 0.02, z);
  tube(g, m.acier, r * 1.025, 0.022, x, 0.07 + h * 0.3, z);
  tube(g, m.acier, r * 1.025, 0.022, x, 0.07 + h * 0.72, z);
}

function vaseExpansion(g: THREE.Group, m: Mat, s: Spec, x: number, z: number, r: number, l: number): void {
  tubeAxe(g, m.blanc, r, l, 'x', x, 0.50, z);
  tubeAxe(g, m.rouge, r * 1.015, 0.05, 'x', x, 0.50, z);
  tubeAxe(g, s.inox, r * 0.45, 0.03, 'x', x - l / 2 - 0.01, 0.50, z);
  tubeAxe(g, s.inox, r * 0.45, 0.03, 'x', x + l / 2 + 0.01, 0.50, z);
  for (const dx of [-l * 0.28, l * 0.28]) bloc(g, m.sombre, 0.03, 0.50 - r, r * 0.9, x + dx, (0.50 - r) / 2, z);
}

function manometre(g: THREE.Group, m: Mat, s: Spec, x: number, y: number, z: number): void {
  tube(g, s.laiton, 0.014, 0.12, x, y + 0.06, z);
  tubeAxe(g, m.blanc, 0.055, 0.024, 'z', x, y + 0.14, z + 0.01);
  tubeAxe(g, m.acier, 0.058, 0.012, 'z', x, y + 0.14, z - 0.006);
  bloc(g, m.rouge, 0.006, 0.045, 0.004, x + 0.01, y + 0.155, z + 0.025).rotation.z = -0.7;
}

function purgeur(g: THREE.Group, m: Mat, s: Spec, x: number, y: number, z: number): void {
  tube(g, s.laiton, 0.018, 0.07, x, y, z);
  tube(g, m.acier, 0.026, 0.03, x, y + 0.045, z);
}

function packHydraulique(
  m: Mat,
  s: Spec,
  xs: number[],
  zP: number,
  yDepart: number,
  yRetour: number,
  murZ: number,
  separation: 'sol' | 'mur',
  opts: OptionsChaudiere,
): { equipement: THREE.Group; extras: THREE.Group } {
  const eq = new THREE.Group();
  const ex = new THREE.Group();
  const n = xs.length;
  const gauche = xs[0] - 0.42;
  const droite = xs[n - 1] + 0.42;
  const xb = droite + 0.58;
  const rTuyau = separation === 'sol' ? 0.038 : 0.032;
  const zCollecteur = zP;

  // Collecteurs départ (rouge) et retour (bleu).
  const finCollecteur = xb - 0.155;
  const longueur = finCollecteur - gauche;
  const centreX = (gauche + finCollecteur) / 2;
  for (const [y, bande] of [
    [yDepart, m.rouge],
    [yRetour, s.bleu],
  ] as [number, THREE.Material][]) {
    tubeAxe(eq, s.inox, rTuyau * 1.15, longueur, 'x', centreX, y, zCollecteur);
    tubeAxe(eq, s.inox, rTuyau * 1.5, 0.035, 'x', gauche, y, zCollecteur);
    tubeAxe(eq, bande, rTuyau * 1.22, 0.10, 'x', gauche + 0.10, y, zCollecteur);
  }

  // Piquages de chaque chaudière vers les collecteurs.
  for (const xi of xs) {
    const xa = xi + 0.22;
    const xr = xi - 0.22;
    if (separation === 'sol') {
      entre(eq, s.inox, V(xa, yDepart, -0.40), V(xa, yDepart, zCollecteur), rTuyau * 0.8);
      entre(eq, s.inox, V(xr, yRetour, -0.40), V(xr, yRetour, zCollecteur), rTuyau * 0.8);
      vanne(eq, m, s, xa, yDepart, -0.52, 'z', rTuyau * 0.8);
      vanne(eq, m, s, xr, yRetour, -0.52, 'z', rTuyau * 0.8);
    } else {
      tuyau(eq, s.inox, [V(xa, 1.02, murZ + 0.20), V(xa, yDepart, murZ + 0.20), V(xa, yDepart, zCollecteur)], rTuyau * 0.8);
      tuyau(eq, s.inox, [V(xr, 1.02, murZ + 0.20), V(xr, yRetour, murZ + 0.20), V(xr, yRetour, zCollecteur)], rTuyau * 0.8);
      vanne(eq, m, s, xa, 0.92, murZ + 0.20, 'y', rTuyau * 0.8);
      vanne(eq, m, s, xr, 0.92, murZ + 0.20, 'y', rTuyau * 0.8);
    }
  }

  // Circulateur primaire, manomètre et purgeur.
  circulateur(eq, m, s, droite - 0.18, yDepart, zCollecteur, rTuyau * 1.15);
  manometre(eq, m, s, droite - 0.02, yDepart, zCollecteur);

  // Bouteille de découplage.
  const hBouteille = 0.92;
  const zBouteille = separation === 'sol' ? zCollecteur - 0.02 : murZ + 0.26;
  bouteille(eq, m, s, xb, zBouteille, 0.155, hBouteille);
  purgeur(eq, m, s, xb, 0.07 + hBouteille + 0.03, zBouteille);
  if (separation === 'mur') {
    entre(eq, s.inox, V(xb, yDepart, zCollecteur), V(xb, yDepart, zBouteille - 0.15), rTuyau);
    entre(eq, s.inox, V(xb, yRetour, zCollecteur), V(xb, yRetour, zBouteille - 0.15), rTuyau);
  }
  // Vanne de vidange en pied de bouteille.
  tubeAxe(eq, s.laiton, 0.018, 0.09, 'x', xb - 0.18, 0.16, zBouteille);
  const volant = new THREE.Mesh(new THREE.TorusGeometry(0.04, 0.011, 10, 24), m.rouge);
  volant.position.set(xb - 0.24, 0.16, zBouteille);
  volant.rotation.y = Math.PI / 2;
  eq.add(volant);

  // Vase d'expansion.
  const xe = separation === 'sol' ? xb + 0.46 : xb + 0.42;
  if (opts.hydraulicKit !== false) {
    vaseExpansion(eq, m, s, xe, zBouteille, 0.125, 0.40);
    tuyau(eq, s.inox, [V(xb, 0.16, zBouteille), V(xe, 0.16, zBouteille), V(xe, 0.375, zBouteille)], 0.022);
  }

  // Reprises secondaires (départ chaud / retour froid) vers le réseau.
  const xr1 = xe + 0.34;
  const xr2 = xr1 + 0.20;
  const hautRiser = separation === 'sol' ? 2.45 : 1.9;
  tuyau(ex, s.inox, [V(xb + 0.155, 0.86, zBouteille), V(xr1, 0.86, zBouteille), V(xr1, hautRiser, zBouteille)], 0.036);
  tuyau(ex, s.inox, [V(xb + 0.155, 0.22, zBouteille), V(xr2, 0.22, zBouteille), V(xr2, hautRiser, zBouteille)], 0.036);
  tube(ex, m.rouge, 0.04, 0.09, xr1, 1.45, zBouteille);
  tube(ex, s.bleu, 0.04, 0.09, xr2, 1.45, zBouteille);

  // Vannes d'isolement sur les collecteurs.
  if (opts.isolation) {
    for (const [x, y] of [
      [gauche + 0.22, yDepart],
      [gauche + 0.22, yRetour],
    ] as [number, number][]) {
      tube(ex, m.acier, 0.012, 0.14, x, y + 0.09, zCollecteur);
      const roue = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.014, 10, 26), m.rouge);
      roue.position.set(x, y + 0.17, zCollecteur);
      roue.rotation.x = Math.PI / 2;
      ex.add(roue);
      bloc(ex, m.acier, 0.10, 0.014, 0.014, x + 0.05, y + 0.17, zCollecteur);
    }
  }

  // Vannes 3 voies motorisées et départs par circuit.
  const nbV3v = Math.max(0, Math.min(3, Math.round(opts.v3vCircuits ?? 0)));
  for (let i = 0; i < nbV3v; i++) {
    const yc = 1.10 + i * 0.34;
    const ycr = yc - 0.13;
    tube(ex, s.laiton, 0.052, 0.11, xr1, yc, zBouteille);
    arrondi(ex, s.bleu, 0.12, 0.11, 0.10, 0.025, xr1 + 0.11, yc, zBouteille);
    tubeAxe(ex, m.acier, 0.012, 0.09, 'x', xr1 + 0.045, yc, zBouteille);
    tuyau(ex, s.inox, [V(xr1, yc, zBouteille), V(xr2 + 0.28, yc, zBouteille)], 0.028);
    tuyau(ex, s.inox, [V(xr2, ycr, zBouteille), V(xr2 + 0.28, ycr, zBouteille)], 0.028);
    tube(ex, m.rouge, 0.033, 0.05, xr2 + 0.20, yc, zBouteille);
    tube(ex, s.bleu, 0.033, 0.05, xr2 + 0.20, ycr, zBouteille);
  }

  // Neutralisation des condensats.
  if (opts.neutralise) {
    const xn = gauche - 0.42;
    arrondi(eq, m.grisClair, 0.34, 0.46, 0.20, 0.035, xn, 0.27, murZ + 0.14);
    arrondi(eq, m.blanc, 0.30, 0.04, 0.18, 0.012, xn, 0.515, murZ + 0.14);
    const etiquette = plaqueTexte('NEUTRA', 0.20, 0.045, '', '#42536a', 96, 700);
    etiquette.position.set(xn, 0.34, murZ + 0.245);
    eq.add(etiquette);
    tuyau(
      eq,
      m.blanc,
      [V(xs[0] - 0.33, 0.16, murZ + 0.40), V(xs[0] - 0.33, 0.05, murZ + 0.40), V(xn, 0.05, murZ + 0.40), V(xn, 0.10, murZ + 0.24)],
      0.016,
    );
  }

  return { equipement: eq, extras: ex };
}

/* ------------------------------------------------------- Décor de chaufferie */

function decorChaufferie(m: Mat, s: Spec, murZ: number, bord: number): THREE.Group {
  const g = new THREE.Group();

  // Sol technique en résine, joints discrets.
  const texSol = textureDessin(256, 256, (ctx) => {
    ctx.fillStyle = '#cfd6de';
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = 'rgba(70, 85, 105, 0.22)';
    ctx.lineWidth = 3;
    ctx.strokeRect(0, 0, 256, 256);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
    ctx.fillRect(8, 8, 240, 6);
  });
  texSol.wrapS = texSol.wrapT = THREE.RepeatWrapping;
  texSol.repeat.set(26, 20);
  const sol = new THREE.Mesh(new THREE.PlaneGeometry(26, 20), new THREE.MeshStandardMaterial({ map: texSol, roughness: 0.82, metalness: 0.05 }));
  sol.rotation.x = -Math.PI / 2;
  sol.position.set(0, 0, 2);
  sol.receiveShadow = true;
  g.add(sol);

  // Mur carrelé blanc cassé.
  const texMur = textureDessin(256, 256, (ctx) => {
    ctx.fillStyle = '#eef1f4';
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = 'rgba(120, 132, 148, 0.38)';
    ctx.lineWidth = 2;
    ctx.strokeRect(0, 0, 256, 256);
    ctx.beginPath();
    ctx.moveTo(128, 0);
    ctx.lineTo(128, 256);
    ctx.moveTo(0, 128);
    ctx.lineTo(256, 128);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
    ctx.fillRect(4, 4, 120, 4);
    ctx.fillRect(132, 132, 120, 4);
  });
  texMur.wrapS = texMur.wrapT = THREE.RepeatWrapping;
  texMur.repeat.set(40, 10);
  const mur = new THREE.Mesh(new THREE.PlaneGeometry(24, 6), new THREE.MeshStandardMaterial({ map: texMur, roughness: 0.72, metalness: 0.02 }));
  mur.position.set(0, 3, murZ);
  mur.receiveShadow = true;
  g.add(mur);

  // Plinthe et bandeau haut.
  bloc(g, m.sombre, 24, 0.12, 0.03, 0, 0.06, murZ + 0.016);
  bloc(g, m.sombre, 24, 0.05, 0.02, 0, 3.58, murZ + 0.012);

  // Deux tuyauteries murales (aller chaud / retour froid) avec colliers.
  for (const [y, bande] of [
    [2.92, m.rouge],
    [2.72, s.bleu],
  ] as [number, THREE.Material][]) {
    tubeAxe(g, s.inox, 0.06, 14, 'x', 0, y, murZ + 0.16);
    for (let x = -6; x <= 6; x += 1.5) {
      tubeAxe(g, bande, 0.064, 0.14, 'x', x + 0.3, y, murZ + 0.16);
      bloc(g, m.sombre, 0.05, 0.19, 0.10, x, y + 0.03, murZ + 0.07);
    }
  }

  // Bandeaux lumineux muraux (LED).
  const matLed = new THREE.MeshBasicMaterial({ color: 0xf6fbff, toneMapped: false });
  for (const x of [-1.6, 0, 1.6]) bloc(g, matLed, 1.1, 0.045, 0.06, x, 3.32, murZ + 0.06);

  // Armoire électrique à droite.
  const xa = bord + 1.05;
  arrondi(g, m.gris, 0.56, 0.76, 0.22, 0.03, xa, 1.72, murZ + 0.12);
  bloc(g, m.sombre, 0.02, 0.70, 0.01, xa, 1.72, murZ + 0.235);
  bloc(g, m.acier, 0.03, 0.10, 0.02, xa + 0.18, 1.68, murZ + 0.24);
  const etiquette = plaqueTexte('TGBT', 0.20, 0.05, '', '#38475c', 96, 700);
  etiquette.position.set(xa, 2.00, murZ + 0.233);
  g.add(etiquette);
  for (const [dx, couleur] of [
    [-0.18, 0x34c759],
    [-0.11, 0x34c759],
    [-0.04, 0xff9f0a],
  ] as [number, number][]) {
    const voyant = new THREE.Mesh(new THREE.CircleGeometry(0.014, 16), new THREE.MeshBasicMaterial({ color: couleur, toneMapped: false }));
    voyant.position.set(xa + dx, 1.44, murZ + 0.233);
    g.add(voyant);
  }

  // Ballon tampon isolé à gauche.
  const xb = -(bord + 1.05);
  tube(g, m.blanc, 0.27, 1.7, xb, 0.85, murZ + 0.52);
  tube(g, s.inox, 0.28, 0.05, xb, 0.02, murZ + 0.52);
  tube(g, s.inox, 0.28, 0.05, xb, 1.71, murZ + 0.52);
  tube(g, m.gris, 0.276, 0.03, xb, 0.45, murZ + 0.52);
  tube(g, m.gris, 0.276, 0.03, xb, 1.25, murZ + 0.52);
  const nomBallon = plaqueTexte('BALLON TAMPON', 0.42, 0.055, '', '#51607a', 78, 700);
  nomBallon.position.set(xb, 1.05, murZ + 0.52 + 0.272);
  g.add(nomBallon);
  tuyau(g, s.inox, [V(xb, 1.72, murZ + 0.52), V(xb, 2.30, murZ + 0.52), V(xb - 0.75, 2.30, murZ + 0.52), V(xb - 0.75, 2.72, murZ + 0.16)], 0.04);
  tuyau(g, s.inox, [V(xb + 0.27, 0.30, murZ + 0.52), V(xb + 0.55, 0.30, murZ + 0.52), V(xb + 0.55, 2.92, murZ + 0.16)], 0.04);

  return g;
}

/* ----------------------------------------------------- Assemblage chaudières */

export type ResultatChaufferies = {
  /** Équipement et décor, ajoutés à la scène. */
  groupe: THREE.Group;
  /** Objets servant au cadrage de la caméra (sans fumisterie ni décor). */
  cadres: THREE.Object3D[];
  /** Éléments affichés, pour la légende. */
  modules: string[];
};

/** Légende des modules visibles dans la vue 3D d'une chaudière. */
export function legendesChaudiere(options?: OptionsChaudiere): string[] {
  const opts = options ?? {};
  const qty = Math.max(1, Math.min(4, Math.round(opts.qty ?? 1)));
  const flue = opts.flue ?? 'B23';
  const out: string[] = [];
  out.push(qty > 1 ? `${qty} chaudières en cascade` : '1 chaudière');
  out.push(qty > 1 ? 'Pack hydraulique cascade' : 'Pack hydraulique');
  out.push(FLUE_LABEL[flue]);
  if (opts.isolation) out.push('Vannes d’isolement');
  if (opts.neutralise) out.push('Neutralisation des condensats');
  if ((opts.v3vCircuits ?? 0) > 0) out.push(`${opts.v3vCircuits} vanne(s) 3 voies`);
  out.push('Décor de chaufferie');
  return out;
}

/**
 * Construit la scène complète d'une chaufferie : une ou plusieurs chaudières,
 * la fumisterie choisie, le pack hydraulique derrière et le décor de chaufferie.
 */
export function construireChaufferies(m: Mat, type: 'varmax' | 'varfree', options?: OptionsChaudiere): ResultatChaufferies {
  const s = matSpeciaux();
  const opts = options ?? {};
  const qty = Math.max(1, Math.min(4, Math.round(opts.qty ?? 1)));
  const flue = opts.flue ?? 'B23';
  const varmax = type === 'varmax';

  const groupe = new THREE.Group();
  const modules = legendesChaudiere(opts);

  const pas = varmax ? 0.98 : 0.62;
  const xs: number[] = [];
  for (let i = 0; i < qty; i++) xs.push((i - (qty - 1) / 2) * pas);

  const murZ = varmax ? -1.05 : -0.42;
  const cadreChaudiere = new THREE.Group();
  groupe.add(cadreChaudiere);

  for (const xi of xs) {
    const { g, collier } = varmax ? corpsVarmax(m, s, 180) : corpsVarfree(m, s, 70);
    if (varmax) g.position.set(xi, 0, 0);
    else g.position.set(xi, 0, murZ);
    cadreChaudiere.add(g);

    const collierMonde = varmax ? V(collier.x + xi, collier.y, collier.z) : V(collier.x + xi, collier.y, collier.z + murZ);
    groupe.add(fumiere(m, s, collierMonde, flue, murZ, varmax));
  }

  // Cadrage : chaudières et pack hydraulique, sans la fumisterie ni le décor.
  const cadres: THREE.Object3D[] = [cadreChaudiere];
  const hydraulique =
    opts.hydraulicKit !== false || qty > 1
      ? packHydraulique(m, s, xs, varmax ? -0.66 : murZ + 0.12, varmax ? 0.46 : 0.72, varmax ? 0.30 : 0.57, murZ, varmax ? 'sol' : 'mur', opts)
      : null;
  if (hydraulique) {
    groupe.add(hydraulique.equipement);
    groupe.add(hydraulique.extras);
    cadres.push(hydraulique.equipement);
  }

  const bord = Math.max(...xs.map((x) => Math.abs(x))) + (varmax ? 0.55 : 0.35);
  groupe.add(decorChaufferie(m, s, murZ, bord));

  return { groupe, cadres, modules };
}
