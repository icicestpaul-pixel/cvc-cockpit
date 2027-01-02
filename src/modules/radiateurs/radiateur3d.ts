import * as THREE from 'three';
import type { Facade } from './brugman';
import type { DiametreRob, Forme, ModeRobinet, SupportRadiateur } from './regles';

/** Modèle 3D d'un radiateur Finimetal : même rendu que le configurateur COSMAC (une unité = 1 m). */
export type Params3D = {
  genre: 'panneau' | 'lamella';
  /** Dimensions en mm. */
  L: number; H: number; ep: number;
  /** Nombre de panneaux (Reggane 11/21/22/33) ou d'éléments (Lamella). */
  panneaux: number; elements: number;
  ral: string;
  rob: { mode: ModeRobinet; dia: DiametreRob; forme: Forme };
  support: SupportRadiateur;
  /** Fixation retenue (R_INC, R_MCW, L_V25, L_PV, L_PA…) ou null si aucune. */
  fixId: string | null;
  /** Nombre de pieds ou de supports pour la fixation retenue. */
  nFix?: number;
  cotes: boolean;
  /** Détails Brugman : façade, habillage, ailettes, écart au mur et sorties d'eau. */
  detail?: {
    facade: Facade; habillage: boolean; ailettes: number; vertical: boolean;
    /** Distance mur-dos et mur-axe des raccords, en mm. */
    ecart: number; axe: number;
    /** LAT : côté gauche. BAS : deux sorties à entraxe 50. COINS : orifices du bas ou du haut d'un vertical. */
    sortie: 'LAT' | 'BAS' | 'COINS';
    centre: boolean; haut: boolean;
    /** Présence d'un insert thermostatique dans le radiateur (tête en haut à droite). */
    insert: boolean;
    /** Robinet central thermostatisable : la tête est sur le bloc du bas. */
    teteBas: boolean;
  };
};
/** Endroit visé par la vue « Robinets » quand la robinetterie n'est pas sur le côté gauche. */
export type Foyer = { x: number; y: number; taille: number; a: number };

export type VueCamera = 'FACE' | 'PROFIL' | 'ROB' | 'DOS';
export const CAMERAS: Record<VueCamera, { a: number; b: number; r: number }> = {
  FACE: { a: -0.5, b: 1.36, r: 1 },
  PROFIL: { a: -1.35, b: 1.38, r: 0.8 },
  DOS: { a: Math.PI - 0.5, b: 1.3, r: 1 },
  ROB: { a: -0.75, b: 1.3, r: 0.8 },
};

const VIDER = (groupe: THREE.Group): void => {
  groupe.traverse((o) => {
    if (o === groupe) return;
    const mesh = o as THREE.Mesh;
    if (mesh.geometry) mesh.geometry.dispose();
    const mats = Array.isArray(mesh.material) ? mesh.material : mesh.material ? [mesh.material] : [];
    for (const m of mats) {
      const mat = m as THREE.MeshStandardMaterial & THREE.SpriteMaterial;
      if (mat.map) mat.map.dispose();
      m.dispose();
    }
  });
  while (groupe.children.length) groupe.remove(groupe.children[0]);
};

/** Mur, plinthe et parquet (fixes). Le mur ne se voit que de face. */
export function creerDecor(): THREE.Group {
  const g = new THREE.Group();
  const mur = new THREE.Mesh(
    new THREE.PlaneGeometry(9, 3),
    new THREE.MeshStandardMaterial({ color: 0x5f7285, roughness: 0.95 }),
  );
  mur.position.set(0, 1.5, 0);
  mur.receiveShadow = true;
  g.add(mur);
  const plinthe = new THREE.Mesh(
    new THREE.PlaneGeometry(9, 0.08),
    new THREE.MeshStandardMaterial({ color: 0xc9ced4, roughness: 0.8 }),
  );
  plinthe.position.set(0, 0.04, 0.004);
  plinthe.receiveShadow = true;
  g.add(plinthe);
  const sol = new THREE.Mesh(
    new THREE.PlaneGeometry(9, 6),
    new THREE.MeshStandardMaterial({ color: 0x7a5636, roughness: 0.78 }),
  );
  sol.rotation.x = -Math.PI / 2;
  sol.position.set(0, 0, 0);
  sol.receiveShadow = true;
  g.add(sol);
  return g;
}

/** Tôle à nervures verticales au pas de 40 mm, bords plats. */
function radTole(L: number, H: number, amp: number): THREE.PlaneGeometry {
  const nb = Math.max(4, Math.round((L - 0.06) / 0.04));
  const nx = nb * 10, ny = 14;
  const geo = new THREE.PlaneGeometry(L, H, nx, ny);
  const p = geo.attributes.position;
  const ys = [0, 0.025, 0.035, 0.05, 0.065, 0.2, 0.35, 0.5, 0.65, 0.8, H - 0.065, H - 0.05, H - 0.035, H - 0.025, H];
  for (let j = 0; j <= ny; j++) {
    const y = j < 5 ? ys[j] : j > 9 ? ys[j] : 0.065 + ((H - 0.13) * (j - 4)) / 6;
    const bord = Math.min(1, Math.max(0, (Math.min(y, H - y) - 0.025) / 0.03));
    for (let i = 0; i <= nx; i++) {
      const k = (ny - j) * (nx + 1) + i;
      const xx = p.getX(k);
      const u = (((xx + L / 2) / 0.04) % 1 + 1) % 1;
      const coin = Math.min(1, Math.max(0, (L / 2 - Math.abs(xx) - 0.02) / 0.012));
      const creux = Math.max(0, Math.min(1, (0.5 - Math.abs(u - 0.5)) / 0.16 - 0.35));
      p.setXYZ(k, xx, y, -amp * (1 - creux) * bord * coin);
    }
  }
  geo.computeVertexNormals();
  return geo;
}

function etiquette(texte: string): THREE.Object3D {
  if (typeof document === 'undefined') return new THREE.Object3D();
  const c = document.createElement('canvas');
  c.width = 384;
  c.height = 96;
  const x = c.getContext('2d');
  if (!x) return new THREE.Object3D();
  x.fillStyle = 'rgba(11,19,34,.92)';
  x.beginPath();
  x.moveTo(24, 8);
  x.arcTo(376, 8, 376, 88, 24);
  x.arcTo(376, 88, 8, 88, 24);
  x.arcTo(8, 88, 8, 8, 24);
  x.arcTo(8, 8, 376, 8, 24);
  x.fill();
  x.fillStyle = '#fff';
  x.font = 'bold 50px Arial';
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.fillText(texte, 192, 51);
  return new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: false, toneMapped: false }));
}

/** Construit le radiateur (groupe à ajouter à la scène) et renvoie ses dimensions en mètres. */
export function construireRadiateur3D(G: THREE.Group, p: Params3D): { L: number; H: number; y0: number; rob: boolean; foyer?: Foyer } {
  VIDER(G);
  const L = p.L / 1000;
  const H = (p.genre === 'lamella' ? p.H - 3 : p.H) / 1000;
  const E = p.ep / 1000;
  const fix = p.fixId && p.fixId !== 'AUCUNE' ? p.fixId : null;
  const pied = Boolean(fix && /PIED|MIXTE|_PV|_PA/.test(fix));
  const auSol = Boolean(fix && /R_PIED|L_PV/.test(fix));
  const y0 = pied ? 0.11 : 0.15;
  const det = p.detail;
  const z0 = det ? det.ecart / 1000 : auSol ? 0.12 : p.genre === 'panneau' ? 0.034 : fix === 'L_V50' ? 0.04 : 0.025;
  const hex = ({ 'RAL 7016': 0x2a3238, 'RAL 9005': 0x0c0c0e } as Record<string, number>)[p.ral] ?? (p.ral === 'AUTRE' ? 0x9aa3ad : 0xe9ebe8);
  const mat = (color: number, roughness = 0.42, metalness = 0.05, plus: Partial<THREE.MeshStandardMaterialParameters> = {}): THREE.MeshStandardMaterial =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness, ...plus });
  const peint = mat(hex, 0.38, 0.05, { side: THREE.DoubleSide });
  const sombre = mat(0x1a1d22, 0.8);
  const zinc = mat(0xb4bcc6, 0.35, 0.6);
  const laiton = mat(0xb98f3e, 0.35, 0.7);
  const orange = mat(0xea580c, 0.5, 0.2);
  const poser = (o: THREE.Object3D, px: number, py: number, pz: number): THREE.Object3D => {
    o.position.set(px, py, pz);
    o.castShadow = true;
    o.receiveShadow = true;
    G.add(o);
    return o;
  };
  const box = (w: number, h: number, d: number, m: THREE.Material, px: number, py: number, pz: number): THREE.Mesh => {
    const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    poser(o, px, py, pz);
    return o;
  };
  const cyl = (r: number, l: number, axe: 'x' | 'y' | 'z', m: THREE.Material, px: number, py: number, pz: number, n = 20): THREE.Mesh => {
    const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, l, n), m);
    if (axe === 'x') o.rotation.z = Math.PI / 2;
    if (axe === 'z') o.rotation.x = Math.PI / 2;
    poser(o, px, py, pz);
    return o;
  };
  const inst = (geo: THREE.BufferGeometry, m: THREE.Material, n: number, f: (i: number) => [number, number, number]): void => {
    if (n <= 0) return;
    const o = new THREE.InstancedMesh(geo, m, n);
    const M = new THREE.Matrix4();
    for (let i = 0; i < n; i++) {
      const [x, y, z] = f(i);
      M.makeTranslation(x, y, z);
      o.setMatrixAt(i, M);
    }
    o.castShadow = true;
    o.receiveShadow = true;
    o.frustumCulled = false;
    G.add(o);
  };
  const zF = z0 + E;
  let orifices: [number, number][];
  if (p.genre === 'panneau') {
    const nb = Math.max(1, p.panneaux);
    const tole = radTole(L, H, 0.009);
    for (let i = 0; i < nb; i++) {
      const z = nb === 1 ? zF : zF - (i * (E - 0.014)) / (nb - 1);
      if (i === 0 && det && det.facade !== 'nervures') {
        // Façade lisse, avec ou sans lignes : panneau plat posé devant le premier panneau.
        box(L, H, 0.0016, peint, 0, y0 + H / 2, z - 0.0008);
        const ombre = mat(new THREE.Color(hex).multiplyScalar(0.55).getHex(), 0.6);
        if (det.facade === 'lignesH') {
          const nl = Math.round(H / 0.05);
          for (let q = 1; q < nl; q++) box(L - 0.002, 0.0022, 0.0006, ombre, 0, y0 + (H * q) / nl, z + 0.0002);
        } else if (det.facade === 'lignesV') {
          const nl = Math.round(L / 0.06);
          for (let q = 1; q < nl; q++) box(0.0022, H - 0.002, 0.0006, ombre, -L / 2 + (L * q) / nl, y0 + H / 2, z + 0.0002);
        }
        continue;
      }
      poser(new THREE.Mesh(i ? (tole.clone() as THREE.PlaneGeometry) : tole, peint), 0, y0, z);
      box(L, 0.004, 0.012, peint, 0, y0 + 0.002, z - 0.007);
    }
    const nappes = det ? det.ailettes : p.panneaux === 21 ? 1 : nb;
    for (let k = 0; k < nappes; k++) {
      const fin = new THREE.BoxGeometry(0.0015, H - 0.13, Math.max(0.012, (E / (nappes + 0.6)) * 0.62));
      inst(fin, peint, Math.floor((L - 0.08) / 0.02), (i) => [-L / 2 + 0.05 + i * 0.02, y0 + H / 2, z0 + (E * (k + 0.5)) / nappes]);
    }
    if (!det || det.habillage) [-1, 1].forEach((c) => box(0.004, H - 0.004, E - 0.006, peint, c * (L / 2 + 0.001), y0 + H / 2, z0 + E / 2));
    const zg = z0 + E / 2, yg = y0 + H + 0.004;
    if (!det || (det.habillage && !det.vertical)) {
    box(L, 0.006, 0.007, peint, 0, yg, zF - 0.004);
    box(L, 0.006, 0.007, peint, 0, yg, z0 + 0.004);
    inst(new THREE.BoxGeometry(0.006, 0.005, E - 0.01), peint, Math.floor((L - 0.01) / 0.013), (i) => [-L / 2 + 0.008 + i * 0.013, yg, zg]);
    [-0.3, 0.3].forEach((k) => box(0.03, 0.007, E * 0.5, mat(0xf4a524, 0.5), k * L, yg + 0.002, zg));
    }
    // Sans habillage : collecteurs visibles entre les panneaux.
    if (det && !det.habillage && nb > 1) [-1, 1].forEach((c) => [0.027, H - 0.027].forEach((y) => cyl(0.017, E - 0.012, 'z', peint, c * (L / 2 - 0.027), y0 + y, zg)));
    const zo = det ? det.axe / 1000 : z0 + (nb === 1 ? E * 0.55 : E / 2);
    orifices = [[0.027, zo], [H - 0.027, zo]];
  } else {
    const n = Math.max(1, p.elements);
    const f = new THREE.Shape();
    const r = 0.013, a = E / 2 - 0.002, b = H / 2 - 0.002;
    f.moveTo(-a + r, -b);
    f.lineTo(a - r, -b);
    f.quadraticCurveTo(a, -b, a, -b + r);
    f.lineTo(a, b - r);
    f.quadraticCurveTo(a, b, a - r, b);
    f.lineTo(-a + r, b);
    f.quadraticCurveTo(-a, b, -a, b - r);
    f.lineTo(-a, -b + r);
    f.quadraticCurveTo(-a, -b, -a + r, -b);
    const geo = new THREE.ExtrudeGeometry(f, { depth: 0.004, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.002, bevelSegments: 3, curveSegments: 5 });
    geo.center();
    geo.rotateY(Math.PI / 2);
    inst(geo, peint, n, (i) => [-L / 2 + 0.017 + i * 0.03, y0 + H / 2, z0 + E / 2]);
    const voile = mat(new THREE.Color(hex).multiplyScalar(0.5).getHex(), 0.6);
    box(L - 0.02, H - 0.05, 0.004, voile, 0, y0 + H / 2, zF - 0.026);
    box(L - 0.02, H - 0.05, 0.004, voile, 0, y0 + H / 2, z0 + 0.026);
    const yb = 0.06;
    orifices = [[yb, z0 + E / 2], [H - 0.034, z0 + E / 2]];
    orifices.forEach(([y, z]) => cyl(0.0155, L - 0.01, 'x', peint, 0, y0 + y, z));
    if (H > 0.3) [0.114, H - 0.114].forEach((y) => cyl(0.003, L - 0.04, 'x', zinc, 0, y0 + y, z0 - 0.002, 10));
  }
  // 4 orifices 15/21 avec bouchons
  const rob = p.rob;
  const equipe = rob.mode !== 'NON';
  let foyer: Foyer | undefined;
  if (det && det.sortie !== 'LAT') {
    foyer = sortiesBasses();
  }
  if (!det?.vertical) orifices.forEach(([y, z], k) => {
    [-1, 1].forEach((c) => {
      if (equipe && c < 0 && (!det || det.sortie === 'LAT')) return;
      if (det?.insert && equipe && c > 0 && k) return;
      cyl(0.014, 0.014, 'x', laiton, c * (L / 2 + 0.008), y0 + y, z, 6);
      if (k && c > 0) cyl(0.005, 0.012, 'x', zinc, c * (L / 2 + 0.02), y0 + y, z, 10);
    });
  });
  // Robinetterie côté gauche : départ en haut, retour en bas.
  if (equipe && (!det || det.sortie === 'LAT')) {
    const e = rob.dia === '3/8' ? 0.85 : rob.dia === '3/4' ? 1.25 : 1;
    const nickel = mat(0xc9cdd2, 0.22, 0.75), blanc = mat(0xf4f4f0, 0.4), cuivre = mat(0xb5653a, 0.35, 0.7);
    const adapt = rob.dia === '3/4' ? 0.026 : 0.006, droit = rob.forme === 'd';
    orifices.forEach(([y, z], k) => {
      const py = y0 + y, x0 = -L / 2 - adapt, cx = x0 - 0.045 * e;
      cyl(rob.dia === '3/4' ? 0.018 : 0.0135, adapt + 0.004, 'x', rob.dia === '3/4' ? sombre : laiton, -L / 2 - adapt / 2, py, z, 8);
      cyl(0.0085 * e, 0.045 * e, 'x', nickel, x0 - 0.022 * e, py, z);
      cyl(0.0155 * e, 0.013 * e, 'x', nickel, x0 - 0.021 * e, py, z, 6);
      poser(new THREE.Mesh(new THREE.SphereGeometry(0.0135 * e, 20, 14), nickel), cx, py, z);
      cyl(0.0125 * e, 0.024 * e, 'z', nickel, cx, py, z + 0.012 * e);
      const tube = 0.0075 * e;
      if (!droit) {
        const fond = Math.max(0.01, z);
        cyl(0.0125 * e, Math.min(0.022 * e, fond), 'z', nickel, cx, py, z - Math.min(0.022 * e, fond) / 2);
        cyl(tube, fond, 'z', cuivre, cx, py, z - fond / 2);
        cyl(0.02 * e, 0.004, 'z', blanc, cx, py, 0.003, 28);
        // Équerre inversé : le tube descend aussi le long du mur.
        if (rob.forme === 'i') cyl(tube, py, 'y', cuivre, cx, py / 2, 0.005);
      } else {
        cyl(0.0125 * e, 0.026 * e, 'x', nickel, cx - 0.013 * e, py, z);
        cyl(tube, 0.05, 'x', cuivre, cx - 0.026 * e - 0.025, py, z);
        const px = cx - 0.026 * e - 0.05;
        poser(new THREE.Mesh(new THREE.SphereGeometry(tube, 14, 10), cuivre), px, py, z);
        if (k) cyl(tube, py, 'y', cuivre, px, py / 2, z);
        else {
          cyl(tube, 0.03, 'z', cuivre, px, py, z + 0.015);
          poser(new THREE.Mesh(new THREE.SphereGeometry(tube, 14, 10), cuivre), px, py, z + 0.03);
          cyl(tube, py, 'y', cuivre, px, py / 2, z + 0.03);
        }
      }
      const zb = z + 0.024 * e;
      if (!k) {
        cyl(0.0105 * e, 0.012, 'z', nickel, cx, py, zb + 0.006, 6);
        return;
      }
      if (rob.mode === 'TH') {
        cyl(0.0165, 0.016, 'z', nickel, cx, py, zb + 0.008, 24);
        cyl(0.021, 0.03, 'z', blanc, cx, py, zb + 0.031, 32);
        cyl(0.025, 0.045, 'z', blanc, cx, py, zb + 0.0685, 32);
        cyl(0.022, 0.006, 'z', blanc, cx, py, zb + 0.094, 32);
        for (let i = 0; i < 16; i++) {
          const a2 = (i * Math.PI) / 8;
          box(0.0022, 0.0022, 0.036, mat(0xc4c8cc, 0.6), cx + 0.025 * Math.cos(a2), py + 0.025 * Math.sin(a2), zb + 0.068);
        }
        box(0.003, 0.009, 0.003, mat(0xc2410c, 0.5), cx, py + 0.0215, zb + 0.036);
      } else {
        cyl(0.013, 0.012, 'z', blanc, cx, py, zb + 0.006, 24);
        cyl(0.0185, 0.032, 'z', blanc, cx, py, zb + 0.028, 10);
        cyl(0.013, 0.003, 'z', mat(0xc2410c, 0.5), cx, py, zb + 0.0455, 24);
      }
    });
  }
  // Fixations murales, puis pieds.
  const nMur = p.genre === 'panneau' ? (p.L < 1800 ? 2 : 3) : p.elements <= 51 ? 2 : fix === 'L_LEG' ? 3 : 4;
  const rep = (n: number): number[] => Array.from({ length: Math.max(1, n) }, (_, i) => -L / 2 + 0.11 + ((L - 0.22) * i) / (Math.max(1, n) - 1 || 1));
  if (fix && !auSol && !/^R_PIED/.test(fix)) {
    const n = fix === 'L_LEG' ? p.nFix || 2 : nMur;
    rep(n).forEach((px) => {
      if (/^R_|L_LEG/.test(fix)) {
        box(0.03, H * 0.82, 0.003, zinc, px, y0 + H / 2, 0.003);
        [0.2, 0.8].forEach((k) => box(0.026, 0.035, z0 + 0.004, orange, px, y0 + H * k, z0 / 2 + 0.002));
      } else {
        box(0.028, 0.045, z0 + 0.004, orange, px, y0 + H - 0.129, z0 / 2 + 0.002);
      }
    });
    if (!/^R_|L_LEG|L_S/.test(fix)) {
      const e2 = p.elements <= 31 ? [0] : [-L * 0.3, L * 0.3];
      e2.forEach((px) => cyl(0.009, z0, 'z', orange, px, y0 + 0.11, z0 / 2));
    }
  }
  if (pied) {
    const n = p.nFix || (p.genre === 'panneau' ? (p.L <= 1800 ? 2 : p.L <= 2400 ? 3 : 4) : p.elements <= 50 ? 2 : 3);
    rep(n).forEach((px) => {
      box(0.09, 0.008, Math.max(0.1, E + 0.04), zinc, px, 0.004, z0 + E / 2);
      cyl(0.011, y0 + 0.05, 'y', zinc, px, (y0 + 0.05) / 2, z0 + E / 2);
      if (fix === 'L_PA') box(0.02, 0.03, E, orange, px, y0 - 0.01, z0 + E / 2);
    });
  }
  if (p.cotes) {
    const m = new THREE.LineBasicMaterial({ color: 0xfbbf24, depthTest: false });
    const trait = (...pts: [number, number, number][]): void => {
      const o = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts.map((v) => new THREE.Vector3(...v))), m.clone());
      o.renderOrder = 9;
      o.userData.cote = true;
      G.add(o);
    };
    const yl = y0 + H + 0.055, xh = L / 2 + 0.075, u = 0.012, k = Math.max(0.16, Math.max(H + 0.3, L / 1.9) * 0.2);
    trait([-L / 2, yl, zF], [L / 2, yl, zF], [-L / 2, yl - u, zF], [-L / 2, yl + u, zF], [L / 2, yl - u, zF], [L / 2, yl + u, zF]);
    trait([xh, y0, zF], [xh, y0 + H, zF], [xh - u, y0, zF], [xh + u, y0, zF], [xh - u, y0 + H, zF], [xh + u, y0 + H, zF]);
    ([['L ' + p.L, 0, yl + 0.02, zF], ['H ' + p.H, xh + 0.02, y0 + H / 2, zF], ['ép. ' + String(p.ep).replace('.', ','), -L / 2 + 0.1, y0 - 0.045, zF]] as [string, number, number, number][]).forEach(([s, a, b, c]) => {
      const o = etiquette(s);
      o.scale.set(k, k / 4, 1);
      o.position.set(a, b, c);
      o.renderOrder = 10;
      o.userData.cote = true;
      G.add(o);
    });
    m.dispose();
  }
  return { L, H, y0, rob: p.rob.mode !== 'NON' && (!det || det.sortie === 'LAT'), foyer };

  /** Tête thermostatique ou volant, axe vers la droite (x) ou vers l'avant (z). */
  function tete(x: number, y: number, z: number, axe: 'x' | 'z', th: boolean): void {
    const blanc = mat(0xf4f4f0, 0.4), bague = mat(0xc9cdd2, 0.22, 0.75), cran = mat(0xc4c8cc, 0.6);
    const en = (d: number): [number, number, number] => (axe === 'x' ? [x + d, y, z] : [x, y, z + d]);
    cyl(0.0165, 0.016, axe, bague, ...en(0.008), 24);
    if (!th) { cyl(0.0185, 0.032, axe, blanc, ...en(0.032), 10); return; }
    cyl(0.021, 0.03, axe, blanc, ...en(0.031), 32);
    cyl(0.025, 0.045, axe, blanc, ...en(0.0685), 32);
    cyl(0.022, 0.006, axe, blanc, ...en(0.094), 32);
    for (let i = 0; i < 16; i++) {
      const a = (i * Math.PI) / 8, u = 0.025 * Math.cos(a), v = 0.025 * Math.sin(a);
      if (axe === 'x') box(0.036, 0.0022, 0.0022, cran, x + 0.068, y + u, z + v);
      else box(0.0022, 0.0022, 0.036, cran, x + u, y + v, z + 0.068);
    }
  }

  /** Deux sorties à entraxe 50, ou orifices d'extrémité d'un radiateur vertical, avec leurs robinets et tubes. */
  function sortiesBasses(): Foyer {
    const d = p.detail as NonNullable<Params3D['detail']>;
    const nickel = mat(0xc9cdd2, 0.22, 0.75), cuivre = mat(0xb5653a, 0.35, 0.7), blanc = mat(0xf4f4f0, 0.4);
    const z = d.axe / 1000, th = p.rob.mode === 'TH', droit = p.rob.forme === 'd';
    const coin = L / 2 - 0.027;
    // Du robinet vers le sol (droit) ou vers le mur (équerre).
    const tube = (x: number, y: number, versHaut = false): void => {
      if (droit) {
        if (versHaut) { cyl(0.0075, 0.35, 'y', cuivre, x, y + 0.175, z); return; }
        cyl(0.0075, y, 'y', cuivre, x, y / 2, z);
        cyl(0.02, 0.004, 'y', blanc, x, 0.003, z, 28);
      } else {
        cyl(0.0075, z, 'z', cuivre, x, y, z / 2);
        cyl(0.02, 0.004, 'z', blanc, x, y, 0.003, 28);
      }
    };
    if (d.vertical) {
      // Purgeur et bouchons des orifices non utilisés.
      [-1, 1].forEach((c) => [0, 1].forEach((h) => {
        if (d.sortie === 'COINS' && (d.haut ? 1 : 0) === h && p.rob.mode !== 'NON') return;
        cyl(0.013, 0.012, 'y', laiton, c * coin, h ? y0 + H + 0.005 : y0 - 0.005, z, 6);
        if (h && c > 0) cyl(0.005, 0.012, 'y', zinc, coin, y0 + H + 0.016, z, 10);
      }));
    }
    if (d.sortie === 'COINS') {
      const s = d.haut ? 1 : -1, yb = d.haut ? y0 + H : y0;
      if (p.rob.mode !== 'NON') [1, -1].forEach((c, k) => {
        const x = c * coin, y = yb + s * 0.042;
        cyl(0.0085, 0.042, 'y', nickel, x, yb + s * 0.021, z);
        cyl(0.0155, 0.013, 'y', nickel, x, yb + s * 0.02, z, 6);
        poser(new THREE.Mesh(new THREE.SphereGeometry(0.0135, 20, 14), nickel), x, y, z);
        cyl(0.0125, 0.024, 'z', nickel, x, y, z + 0.012);
        if (!k) tete(x, y, z + 0.024, 'z', th);
        else cyl(0.0105, 0.012, 'z', nickel, x, y, z + 0.03, 6);
        if (droit) { cyl(0.0125, 0.026, 'y', nickel, x, y + s * 0.013, z); tube(x, y + s * 0.026, d.haut); } else tube(x, y);
      });
      return { x: 0, y: yb, taille: 0.45, a: 0.5 };
    }
    // Sortie à droite : axes à 31 et 81 mm du bord (cotes p. 16). Sortie centrale : milieu du radiateur.
    const xc = d.centre ? 0 : L / 2 - 0.056;
    [-0.025, 0.025].forEach((dx) => {
      cyl(0.0125, 0.02, 'y', laiton, xc + dx, y0 - 0.008, z);
      if (p.rob.mode === 'NON') return;
      cyl(0.0165, 0.016, 'y', nickel, xc + dx, y0 - 0.02, z, 6);
      cyl(0.012, 0.036, 'y', nickel, xc + dx, y0 - 0.045, z);
      cyl(0.006, 0.01, 'z', zinc, xc + dx, y0 - 0.045, z + 0.018, 6);
      if (droit) { cyl(0.0145, 0.014, 'y', nickel, xc + dx, y0 - 0.068, z, 6); tube(xc + dx, y0 - 0.07); } else tube(xc + dx, y0 - 0.05);
    });
    if (p.rob.mode !== 'NON') box(0.05, 0.022, 0.02, nickel, xc, y0 - 0.045, z);
    if (d.teteBas && p.rob.mode !== 'NON') tete(xc + 0.036, y0 - 0.045, z, 'x', th);
    if (!d.insert) return { x: xc, y: y0, taille: 0.4, a: 0.5 };
    if (p.rob.mode !== 'NON') tete(L / 2 + 0.002, y0 + H - 0.027, z, 'x', th);
    // Cadre assez large pour voir la tête et la sortie.
    return d.centre
      ? { x: L / 4, y: y0 + H * 0.42, taille: Math.max(H + 0.25, L / 2 + 0.25), a: 0.45 }
      : { x: L / 2 - 0.03, y: y0 + H * 0.42, taille: H + 0.25, a: 0.55 };
  }
}
