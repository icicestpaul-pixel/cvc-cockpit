import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

/** Outils communs des modèles 3D. Unité : 1 = 100 mm. */

export type V3 = [number, number, number];
export const v = (x: number, y: number, z: number): THREE.Vector3 => new THREE.Vector3(x, y, z);

// ---------- Textures générées (partagées entre tous les modèles) ----------

function toile(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d') as CanvasRenderingContext2D];
}

let grainFonte: THREE.CanvasTexture | undefined;
let grainBrosse: THREE.CanvasTexture | undefined;

/** Grain de fonte peinte : bruit fin pour le relief. */
function texFonte(): THREE.CanvasTexture {
  if (!grainFonte) {
    const [c, g] = toile(256, 256);
    const d = g.createImageData(256, 256);
    let graine = 7;
    for (let i = 0; i < d.data.length; i += 4) {
      graine = (graine * 16807) % 2147483647;
      const n = 110 + (graine % 80);
      d.data[i] = d.data[i + 1] = d.data[i + 2] = n;
      d.data[i + 3] = 255;
    }
    g.putImageData(d, 0, 0);
    g.filter = 'blur(1px)';
    g.drawImage(c, 0, 0);
    grainFonte = new THREE.CanvasTexture(c);
    grainFonte.wrapS = grainFonte.wrapT = THREE.RepeatWrapping;
    grainFonte.repeat.set(3, 3);
  }
  return grainFonte;
}

/** Inox brossé : fines rayures horizontales. */
function texBrosse(): THREE.CanvasTexture {
  if (!grainBrosse) {
    const [c, g] = toile(256, 256);
    let graine = 11;
    for (let y = 0; y < 256; y += 1) {
      graine = (graine * 16807) % 2147483647;
      const n = 130 + (graine % 70);
      g.fillStyle = `rgb(${n},${n},${n})`;
      g.fillRect(0, y, 256, 1);
    }
    grainBrosse = new THREE.CanvasTexture(c);
    grainBrosse.wrapS = grainBrosse.wrapT = THREE.RepeatWrapping;
  }
  return grainBrosse;
}

// ---------- Atelier : matières, pièces, écrans ----------

export type Piece = { g: THREE.Group; base: THREE.Vector3; dir: THREE.Vector3; retard: number };
/** Températures affichées sur les modèles de vannes. */
export type Temperatures = { chaud: number; retour: number };
/** `maj` : texte recalculé selon l'ouverture de la vanne (0 à 1). */
export type Etiquette = { ancre: THREE.Object3D; texte: string; mode: 'eclate' | 'flux'; maj?: (ouverture: number, t: Temperatures) => string };
export type Trajet = { courbe: THREE.Curve<THREE.Vector3>; rayon: (t: number) => number; parent: THREE.Object3D; tete: number;
  /** Part du débit (0 à 1) selon l'ouverture, et couleur de l'eau le long du trajet. */
  part?: (ouverture: number) => number; couleur?: (t: number, ouverture: number, c: THREE.Color) => void };
type Finition = 'peinture' | 'fonte' | 'metal' | 'inox' | 'plastique' | 'caoutchouc' | 'laiton' | 'cuivre';

const FINITIONS: Record<Finition, { m: number; r: number; cc?: number; bump?: 'fonte' | 'brosse'; k?: number }> = {
  peinture: { m: 0.05, r: 0.42, cc: 0.55 },
  fonte: { m: 0.12, r: 0.56, cc: 0.25, bump: 'fonte', k: 0.9 },
  metal: { m: 0.9, r: 0.3 },
  inox: { m: 0.95, r: 0.27, bump: 'brosse', k: 0.25 },
  plastique: { m: 0, r: 0.5, cc: 0.15 },
  caoutchouc: { m: 0, r: 0.85 },
  laiton: { m: 0.85, r: 0.28 },
  cuivre: { m: 0.9, r: 0.35 },
};

export class Atelier {
  racine = new THREE.Group();
  pieces: Piece[] = [];
  etiquettes: Etiquette[] = [];
  trajets: Trajet[] = [];
  /** Éléments tournants : axe local Y, sens ±1, numéro de tête. */
  roues: { o: THREE.Object3D; sens: number; tete: number }[] = [];
  /** Matières qui deviennent transparentes en vue « écoulement ». */
  coques: THREE.MeshPhysicalMaterial[] = [];
  /** Volume d'eau visible en vue « écoulement ». */
  eaux: THREE.MeshBasicMaterial[] = [];
  /** Textes et afficheurs, estompés en vue écoulement. */
  imprimes: THREE.Material[] = [];
  ecrans: ((q: number, h: number, marche: boolean) => void)[] = [];
  /** Animation propre au modèle (fosse, flotteur) : rend true quand la pompe tourne. */
  cycle?: (t: number) => boolean;
  nbTetes = 1;
  /** Position des organes mobiles pour une ouverture de 0 à 1 (vannes). */
  ouvrir?: (ouverture: number) => void;
  private cache = new Map<string, THREE.MeshPhysicalMaterial>();

  mat(couleur: number, f: Finition = 'peinture', coque = true): THREE.MeshPhysicalMaterial {
    const cle = `${couleur}|${f}|${coque}`;
    const connu = this.cache.get(cle);
    if (connu) return connu;
    const x = FINITIONS[f];
    const m = new THREE.MeshPhysicalMaterial({ color: couleur, metalness: x.m, roughness: x.r, clearcoat: x.cc ?? 0, clearcoatRoughness: 0.35, side: THREE.DoubleSide });
    if (x.bump) {
      m.bumpMap = x.bump === 'fonte' ? texFonte() : texBrosse();
      m.bumpScale = x.k ?? 1;
    }
    this.cache.set(cle, m);
    if (coque) this.coques.push(m);
    return m;
  }

  piece(parent: THREE.Object3D, texte: string | null, dir: V3 = [0, 0, 0], retard = 0, ancre?: V3): THREE.Group {
    const g = new THREE.Group();
    parent.add(g);
    this.pieces.push({ g, base: v(0, 0, 0), dir: v(...dir), retard });
    if (texte) this.etiquette(g, texte, 'eclate', ancre ?? [0, 0, 0]);
    return g;
  }

  etiquette(parent: THREE.Object3D, texte: string, mode: 'eclate' | 'flux', pos: V3, maj?: Etiquette['maj']): void {
    const ancre = new THREE.Object3D();
    ancre.position.set(...pos);
    parent.add(ancre);
    this.etiquettes.push({ ancre, texte, mode, maj });
  }

  mesh(parent: THREE.Object3D, geo: THREE.BufferGeometry, mat: THREE.Material, pos: V3 = [0, 0, 0], rot: V3 = [0, 0, 0]): THREE.Mesh {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(...pos);
    m.rotation.set(...rot);
    m.castShadow = true;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  }

  boite(parent: THREE.Object3D, dim: V3, rayon: number, mat: THREE.Material, pos: V3 = [0, 0, 0]): THREE.Mesh {
    return this.mesh(parent, new RoundedBoxGeometry(dim[0], dim[1], dim[2], 3, Math.min(rayon, dim[0] / 2.01, dim[1] / 2.01, dim[2] / 2.01)), mat, pos);
  }

  /** Cylindre d'axe Y (ou Z / X) avec arêtes adoucies. */
  cyl(parent: THREE.Object3D, r: number, h: number, mat: THREE.Material, pos: V3 = [0, 0, 0], axe: 'x' | 'y' | 'z' = 'y', r2 = r): THREE.Mesh {
    const b = Math.min(0.035, h * 0.2, r * 0.3);
    const pts = [[0, -h / 2], [r - b, -h / 2], [r, -h / 2 + b], [r2, h / 2 - b], [r2 - b, h / 2], [0, h / 2]].map(([x, y]) => new THREE.Vector2(Math.max(0, x), y));
    return this.mesh(parent, new THREE.LatheGeometry(pts, 48), mat, pos, axe === 'x' ? [0, 0, -Math.PI / 2] : axe === 'z' ? [Math.PI / 2, 0, 0] : [0, 0, 0]);
  }

  tour(parent: THREE.Object3D, profil: [number, number][], mat: THREE.Material, pos: V3 = [0, 0, 0], rot: V3 = [0, 0, 0]): THREE.Mesh {
    return this.mesh(parent, new THREE.LatheGeometry(profil.map(([x, y]) => new THREE.Vector2(x, y)), 56), mat, pos, rot);
  }

  /** Vis ou écrous hexagonaux en couronne autour de l'axe Y. */
  couronne(parent: THREE.Object3D, n: number, rayon: number, r: number, h: number, y: number, mat: THREE.Material, dephasage = 0): THREE.InstancedMesh {
    const im = new THREE.InstancedMesh(new THREE.CylinderGeometry(r, r, h, 6), mat, n);
    const m = new THREE.Matrix4();
    for (let i = 0; i < n; i += 1) {
      const a = (i / n) * Math.PI * 2 + dephasage;
      im.setMatrixAt(i, m.makeTranslation(Math.cos(a) * rayon, y, Math.sin(a) * rayon));
    }
    im.castShadow = true;
    parent.add(im);
    return im;
  }

  /** Ailettes de refroidissement réparties autour de l'axe Y. */
  ailettes(parent: THREE.Object3D, n: number, r: number, saillie: number, h: number, y: number, mat: THREE.Material, ep = 0.035): void {
    const im = new THREE.InstancedMesh(new THREE.BoxGeometry(saillie, h, ep), mat, n);
    const o = new THREE.Object3D();
    for (let i = 0; i < n; i += 1) {
      const a = (i / n) * Math.PI * 2;
      o.position.set(Math.cos(a) * (r + saillie / 2 - 0.02), y, Math.sin(a) * (r + saillie / 2 - 0.02));
      o.rotation.y = -a;
      o.updateMatrix();
      im.setMatrixAt(i, o.matrix);
    }
    im.castShadow = true;
    parent.add(im);
  }

  tube(parent: THREE.Object3D, pts: V3[], r: number | ((t: number) => number), mat: THREE.Material, seg = 48): THREE.CatmullRomCurve3 {
    const c = new THREE.CatmullRomCurve3(pts.map((p) => v(...p)), false, 'centripetal');
    this.mesh(parent, tubeVariable(c, typeof r === 'number' ? () => r : r, seg, 28), mat);
    return c;
  }

  /** Volume d'eau le long d'une courbe, visible seulement en vue écoulement. */
  eau(parent: THREE.Object3D, c: THREE.Curve<THREE.Vector3>, r: (t: number) => number, seg = 60, couleur = 0x38a8ff): THREE.MeshBasicMaterial {
    const m = new THREE.MeshBasicMaterial({ color: couleur, transparent: true, opacity: 0, depthWrite: false });
    const o = new THREE.Mesh(tubeVariable(c, r, seg, 16), m);
    o.renderOrder = 2;
    parent.add(o);
    this.eaux.push(m);
    return m;
  }

  /** Étiquette imprimée (marque, plaque signalétique). */
  texte(parent: THREE.Object3D, t: string, w: number, h: number, pos: V3, opt: { fond?: string; encre?: string; rot?: V3; vertical?: boolean; gras?: number } = {}): THREE.Mesh {
    const k = 512 / Math.max(w, h);
    const [c, g] = toile(Math.round(w * k), Math.round(h * k));
    if (opt.fond) {
      g.fillStyle = opt.fond;
      g.fillRect(0, 0, c.width, c.height);
    }
    g.fillStyle = opt.encre ?? '#ffffff';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.translate(c.width / 2, c.height / 2);
    const [lw, lh] = opt.vertical ? [c.height, c.width] : [c.width, c.height];
    if (opt.vertical) g.rotate(-Math.PI / 2);
    let taille = lh * 0.78;
    const police = (): string => `${opt.gras ?? 800} ${taille}px Arial, Helvetica, sans-serif`;
    g.font = police();
    const mesure = g.measureText(t).width;
    if (mesure > lw * 0.9) taille *= (lw * 0.9) / mesure;
    g.font = police();
    g.fillText(t, 0, lh * 0.04);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.45, polygonOffset: true, polygonOffsetFactor: -2 }),
    );
    this.imprimes.push(m.material as THREE.Material);
    m.position.set(...pos);
    if (opt.rot) m.rotation.set(...opt.rot);
    parent.add(m);
    return m;
  }

  /** Afficheur : dessin rejoué quand le point de fonctionnement change. */
  ecran(parent: THREE.Object3D, w: number, h: number, pos: V3, dessin: (g: CanvasRenderingContext2D, w: number, h: number, q: number, hm: number, marche: boolean) => void, rot?: V3): void {
    const [c, g] = toile(320, Math.round((320 * h) / w));
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false, transparent: true, polygonOffset: true, polygonOffsetFactor: -2 }));
    this.imprimes.push(m.material as THREE.Material);
    m.position.set(...pos);
    if (rot) m.rotation.set(...rot);
    parent.add(m);
    this.ecrans.push((q, hm, marche) => {
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.clearRect(0, 0, c.width, c.height);
      dessin(g, c.width, c.height, q, hm, marche);
      tex.needsUpdate = true;
    });
  }

  dispose(): void {
    this.racine.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.geometry) m.geometry.dispose();
      const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
      for (const x of mats) {
        const map = (x as THREE.MeshStandardMaterial).map;
        if (map) map.dispose();
        x.dispose();
      }
      if (o instanceof THREE.InstancedMesh) o.dispose();
    });
  }
}

/** Tube de rayon variable autour d'une courbe. */
export function tubeVariable(c: THREE.Curve<THREE.Vector3>, r: (t: number) => number, seg: number, rad: number): THREE.BufferGeometry {
  const f = c.computeFrenetFrames(seg, false);
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i <= seg; i += 1) {
    const t = i / seg;
    const p = c.getPointAt(t);
    const R = r(t);
    for (let j = 0; j <= rad; j += 1) {
      const a = (j / rad) * Math.PI * 2;
      const ca = Math.cos(a) * R;
      const sa = Math.sin(a) * R;
      pos.push(p.x + f.normals[i].x * ca + f.binormals[i].x * sa, p.y + f.normals[i].y * ca + f.binormals[i].y * sa, p.z + f.normals[i].z * ca + f.binormals[i].z * sa);
      uv.push(t * 2, j / rad);
      if (i < seg && j < rad) {
        const k = i * (rad + 1) + j;
        idx.push(k, k + rad + 1, k + 1, k + 1, k + rad + 1, k + rad + 2);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** Courbe définie par une fonction. */
export class CourbeF extends THREE.Curve<THREE.Vector3> {
  constructor(private f: (t: number) => V3) {
    super();
  }

  override getPoint(t: number, cible = new THREE.Vector3()): THREE.Vector3 {
    return cible.set(...this.f(t));
  }
}
