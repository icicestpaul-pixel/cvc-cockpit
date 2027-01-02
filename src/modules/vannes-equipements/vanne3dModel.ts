import * as THREE from 'three';
import type { BrideType, MontageType } from './vannesEquipementsData';

/** Forme générale du produit dessiné. */
export type Forme3D = 'papillon' | 'sphere' | 'soupape' | 'opercule' | 'clapet' | 'double' | 'simple' | 'filtre' | 'manchette';
export type Commande3D = 'levier' | 'reducteur' | 'moteur';

export type Params3D = {
  forme: Forme3D;
  montage: MontageType;
  commande: Commande3D;
  dn: number;
  /** Diamètre extérieur du tube, en mm. */
  tube: number;
  corps: number;
  /** Papillon, battant ou boule : inox clair ou époxy. */
  obturateur: number;
  kit: boolean;
  joints: boolean;
  bride: BrideType;
  trous: number;
  /** Tirants, boulons ou vis par côté. */
  fixations: number;
  filetage: number;
};

export type Ancre = 'vanne' | 'bride' | 'joint' | 'fixation' | 'ecrou';

export type Montage3D = {
  groupe: THREE.Group;
  /** p : 0 = éclaté, 1 = monté ; o : 0 = fermé, 1 = ouvert ; t : secondes. */
  poser: (p: number, o: number, t: number) => void;
  couper: (oui: boolean) => void;
  ancres: Partial<Record<Ancre, THREE.Vector3>>;
  /** Demi-largeur occupée le long du tube, pour cadrer. */
  demiLargeur: (p: number) => number;
  haut: number;
  bas: number;
  liberer: () => void;
};

/** Bride normalisée : diamètre extérieur et entraxe des trous, en mm. */
const COTES: Record<number, [number, number]> = {
  8: [90, 60], 10: [90, 60], 15: [95, 65], 20: [105, 75], 25: [115, 85], 32: [140, 100], 40: [150, 110], 50: [165, 125], 65: [185, 145],
  80: [200, 160], 100: [220, 180], 125: [250, 210], 150: [285, 240], 200: [340, 295], 250: [405, 355], 300: [460, 410],
};

const PI = Math.PI;
const borne = (x: number): number => Math.min(1, Math.max(0, x));
/** Progression adoucie entre les instants a et b. */
const phase = (p: number, a: number, b: number): number => {
  const x = borne((p - a) / (b - a));
  return x * x * (3 - 2 * x);
};

/** Solide de révolution autour de l'axe du tube (X) ; points [x, rayon]. */
function rev(points: [number, number][], seg = 56): THREE.BufferGeometry {
  const g = new THREE.LatheGeometry(points.map(([x, r]) => new THREE.Vector2(Math.max(0.01, r), x)), seg);
  g.rotateZ(-PI / 2);
  return g;
}
const tube = (x0: number, x1: number, ri: number, re: number, seg = 56): THREE.BufferGeometry =>
  rev([[x0, ri], [x0, re], [x0, re], [x1, re], [x1, re], [x1, ri], [x1, ri], [x0, ri]], seg);

/** Disque percé, extrudé le long de X et centré. */
function perce(contour: THREE.Shape, ep: number, trous: [number, number, number][], biseau: number): THREE.BufferGeometry {
  for (const [y, z, r] of trous) {
    const h = new THREE.Path();
    h.absarc(y, z, r, 0, PI * 2, true);
    contour.holes.push(h);
  }
  const g = new THREE.ExtrudeGeometry(contour, {
    depth: ep - biseau * 2, bevelEnabled: biseau > 0, bevelSize: biseau, bevelThickness: biseau, bevelOffset: -biseau, bevelSegments: 2, curveSegments: 40,
  });
  g.translate(0, 0, -(ep - biseau * 2) / 2);
  g.rotateY(PI / 2);
  return g;
}
function cercle(r: number): THREE.Shape {
  const s = new THREE.Shape();
  s.absarc(0, 0, r, 0, PI * 2, false);
  return s;
}
function hexa(r: number): THREE.Shape {
  const s = new THREE.Shape();
  for (let i = 0; i < 6; i += 1) {
    const a = (i * PI) / 3;
    if (i === 0) s.moveTo(r * Math.cos(a), r * Math.sin(a));
    else s.lineTo(r * Math.cos(a), r * Math.sin(a));
  }
  s.closePath();
  return s;
}

/** Relief de filetage : bandes claires et sombres. */
function textureFilet(): THREE.DataTexture {
  const d = new Uint8Array(4 * 8);
  for (let i = 0; i < 8; i += 1) {
    const v = Math.round(127 + 127 * Math.sin((i / 8) * PI * 2));
    d.set([v, v, v, 255], i * 4);
  }
  const t = new THREE.DataTexture(d, 1, 8);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}

export function construireVanne3D(c: Params3D): Montage3D {
  const taraude = c.montage === 'THREADED';
  const [D, K] = COTES[c.dn] ?? [c.dn * 1.6, c.dn * 1.35];
  const R = c.tube / 2;
  const ri = R * 0.88;
  const M = c.filetage;
  const u = taraude ? 1 / (R * 5) : 1 / D;
  const groupe = new THREE.Group();
  groupe.scale.setScalar(u);

  // ---------- Matières ----------
  const coupe = new THREE.Plane(new THREE.Vector3(0, 0, -1), 0);
  const coupables: THREE.Material[] = [];
  const matiere = (color: number, roughness: number, metalness: number, plus: THREE.MeshStandardMaterialParameters = {}, coupable = true): THREE.MeshStandardMaterial => {
    const m = new THREE.MeshStandardMaterial({ color, roughness, metalness, ...plus });
    if (coupable) coupables.push(m);
    return m;
  };
  const filet = textureFilet();
  const acier = matiere(0xaeb6bf, 0.34, 0.85);
  const tuyau = matiere(0x8f99a5, 0.42, 0.75);
  const peinture = matiere(c.corps, taraude ? 0.3 : 0.38, taraude ? 0.85 : 0.15);
  const epdm = matiere(0x15171a, 0.72, 0);
  const rose = matiere(0xef7f9a, 0.82, 0);
  const inox = matiere(c.obturateur, c.obturateur > 0x999999 ? 0.2 : 0.45, c.obturateur > 0x999999 ? 0.95 : 0.15, { side: THREE.DoubleSide }, false);
  const tige = matiere(0xc3cad2, 0.25, 0.95, {}, false);
  const noir = matiere(0x1b1e23, 0.5, 0.1, {}, false);
  const accent = matiere(c.commande === 'moteur' ? 0x1397c9 : taraude ? 0xc81e1e : 0x14532d, 0.42, 0.1, {}, false);
  const zinc = matiere(0xd6cfae, 0.3, 0.9, {}, false);
  const zincFilete = matiere(0xd0c9a8, 0.35, 0.9, { bumpMap: filet, bumpScale: 2.5 }, false);

  const mesh = (g: THREE.BufferGeometry, m: THREE.Material, parent: THREE.Object3D = groupe): THREE.Mesh => {
    const o = new THREE.Mesh(g, m);
    o.castShadow = true;
    o.receiveShadow = true;
    parent.add(o);
    return o;
  };
  const cyl = (r: number, h: number, m: THREE.Material, parent: THREE.Object3D, y = 0, seg = 28, r2 = r): THREE.Mesh => {
    const o = mesh(new THREE.CylinderGeometry(r2, r, h, seg), m, parent);
    o.position.y = y + h / 2;
    return o;
  };
  const volant = (r: number, parent: THREE.Object3D, m: THREE.Material): THREE.Group => {
    const g = new THREE.Group();
    const t = mesh(new THREE.TorusGeometry(r, r * 0.09, 12, 48), m, g);
    t.rotation.x = PI / 2;
    for (let i = 0; i < 3; i += 1) {
      const b = mesh(new THREE.BoxGeometry(r * 2, r * 0.1, r * 0.13), m, g);
      b.rotation.y = (i * PI) / 3;
    }
    cyl(r * 0.2, r * 0.26, m, g, -r * 0.13);
    parent.add(g);
    return g;
  };

  const entreBrides = c.montage === 'WAFER_LUG_CENTERING' || c.montage === 'LUG_TAPPED' || c.montage === 'WAFER_CHECK_VALVE';
  // Angles des trous, à cheval sur l'axe vertical.
  const angle = (i: number, n: number): number => ((i + 0.5) * 2 * PI) / n;
  const pas = Math.max(1, Math.round(c.trous / c.fixations));
  const angles = Array.from({ length: c.fixations }, (_, i) => angle(i * pas, c.fixations * pas));
  const trousBride = (n: number, r: number): [number, number, number][] =>
    Array.from({ length: n }, (_, i): [number, number, number] => [(K / 2) * Math.cos(angle(i, n)), (K / 2) * Math.sin(angle(i, n)), r]);

  // ---------- Corps ----------
  const corps = new THREE.Group();
  groupe.add(corps);
  const eb = Math.max(14, D * 0.085); // épaisseur d'une bride
  let L: number;
  let animer: (o: number, t: number) => void = () => {};
  let sommet = D * 0.5;
  let fond = D * 0.5;
  const ext = K / 2 - M / 2 - 3; // rayon extérieur d'un corps entre-brides

  if (c.forme === 'papillon') {
    L = 30 + c.dn * 0.17;
    const contour = cercle(ext);
    mesh(perce(contour, L, [[0, 0, ri * 1.1]], 1.5), peinture, corps);
    const nOreilles = c.montage === 'LUG_TAPPED' ? c.trous : 4;
    const oreille = perce(cercle(M * 1.05), c.montage === 'LUG_TAPPED' ? L * 0.9 : L * 0.45, [[0, 0, M * 0.56]], 1);
    for (let i = 0; i < nOreilles; i += 1) {
      // 4 oreilles de centrage : sur les trous les plus proches de l'axe vertical.
      const a = c.montage === 'LUG_TAPPED' ? angle(i, c.trous) : [1, -1, 1, -1][i] * angle(0, c.trous) + (i < 2 ? 0 : PI);
      const o = mesh(oreille, peinture, corps);
      // Rayon le long de Y = cos, Z = sin (même repère que les trous extrudés).
      o.position.set(0, (K / 2) * Math.cos(a), (K / 2) * Math.sin(a));
      const pied = mesh(new THREE.BoxGeometry(c.montage === 'LUG_TAPPED' ? L * 0.86 : L * 0.42, M * 1.5, M * 1.5), peinture, corps);
      const rp = K / 2 - M * 1.35;
      pied.position.set(0, rp * Math.cos(a), rp * Math.sin(a));
      pied.rotation.x = a;
    }
    mesh(rev([[-L / 2 - 1.5, ri * 0.98], [-L / 2 - 1.5, ext * 0.9], [-L / 2 + 1, ext * 0.9], [-L / 2 + 1, ri * 1.12], [L / 2 - 1, ri * 1.12], [L / 2 - 1, ext * 0.9], [L / 2 + 1.5, ext * 0.9], [L / 2 + 1.5, ri * 0.98], [-L / 2 - 1.5, ri * 0.98]]), epdm, corps);
    const mobile = new THREE.Group();
    corps.add(mobile);
    const disque = mesh(new THREE.SphereGeometry(ri * 0.97, 48, 24), inox, mobile);
    disque.scale.x = 0.11;
    cyl(ri * 0.15, ri * 1.92, inox, mobile, -ri * 0.96);
    const col = ext + D * 0.24;
    cyl(L * 0.3, D * 0.26, peinture, corps, ext - 4, 24, L * 0.26);
    const platine = mesh(new THREE.CylinderGeometry(L * 0.52, L * 0.52, D * 0.03, 32), peinture, corps);
    platine.position.y = col + D * 0.015;
    cyl(L * 0.15, D * 0.12, tige, mobile, col);
    sommet = col + D * 0.13;
    if (c.commande === 'levier') {
      const moyeu = cyl(L * 0.42, D * 0.07, noir, mobile, col + D * 0.03, 28, L * 0.36);
      moyeu.castShadow = true;
      const courbe = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, D * 0.05, D * 0.16), new THREE.Vector3(0, D * 0.1, D * 0.34), new THREE.Vector3(0, D * 0.07, D * 0.66)]);
      const manche = mesh(new THREE.TubeGeometry(courbe, 32, D * 0.026, 12), noir, mobile);
      manche.position.y = col + D * 0.07;
      manche.scale.x = 1.5;
      const gachette = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, D * 0.14), new THREE.Vector3(0, D * 0.015, D * 0.34), new THREE.Vector3(0, -D * 0.005, D * 0.52)]);
      const g2 = mesh(new THREE.TubeGeometry(gachette, 24, D * 0.014, 10), accent, mobile);
      g2.position.y = col + D * 0.06;
      const secteur = mesh(new THREE.CylinderGeometry(L * 0.66, L * 0.66, D * 0.014, 24), noir, corps);
      secteur.position.y = col + D * 0.035;
      sommet = col + D * 0.2;
      // Fermé : levier en travers du tube ; ouvert : dans l'axe.
      animer = (o) => { mobile.rotation.y = (-o * PI) / 2; };
    } else if (c.commande === 'reducteur') {
      const boite = mesh(new THREE.CylinderGeometry(D * 0.15, D * 0.16, D * 0.13, 36), noir, corps);
      boite.position.y = col + D * 0.095;
      const index = mesh(new THREE.BoxGeometry(D * 0.2, D * 0.02, D * 0.03), zinc, mobile);
      index.position.y = col + D * 0.17;
      const arbre = new THREE.Group();
      arbre.position.set(D * 0.1, col + D * 0.095, 0);
      arbre.rotation.x = PI / 2;
      corps.add(arbre);
      cyl(D * 0.02, D * 0.34, tige, arbre);
      const v = volant(D * 0.19, arbre, noir);
      v.position.y = D * 0.34;
      sommet = col + D * 0.3;
      animer = (o) => { mobile.rotation.y = (-o * PI) / 2; v.rotation.y = o * PI * 6; };
    } else {
      const bas = mesh(new THREE.BoxGeometry(D * 0.42, D * 0.16, D * 0.3), noir, corps);
      bas.position.y = col + D * 0.11;
      const capot = mesh(new THREE.BoxGeometry(D * 0.44, D * 0.17, D * 0.32), accent, corps);
      capot.position.y = col + D * 0.275;
      const temoin = cyl(D * 0.055, D * 0.05, matiere(0xf5b301, 0.4, 0, {}, false), mobile, col + D * 0.36);
      temoin.castShadow = true;
      const barre = mesh(new THREE.BoxGeometry(D * 0.09, D * 0.012, D * 0.02), noir, mobile);
      barre.position.y = col + D * 0.415;
      sommet = col + D * 0.43;
      animer = (o) => { mobile.rotation.y = (-o * PI) / 2; };
    }
  } else if (c.forme === 'double' || c.forme === 'simple') {
    const simple = c.forme === 'simple';
    L = simple ? 16 + c.dn * 0.03 : 36 + c.dn * 0.26;
    mesh(rev([[-L / 2, ri * 0.9], [-L / 2, ext], [-L * 0.3, ext], [-L * 0.24, ext * 0.94], [L * 0.24, ext * 0.94], [L * 0.3, ext], [L / 2, ext], [L / 2, ri * 1.08], [-L * 0.3, ri * 1.02], [-L / 2, ri * 0.9]]), peinture, corps);
    mesh(new THREE.TorusGeometry(ri * 0.95, 2.2, 10, 56).rotateY(PI / 2), epdm, corps).position.x = -L * 0.3;
    const volets: THREE.Group[] = [];
    if (simple) {
      const g = new THREE.Group();
      g.position.set(0, ri * 0.86, 0);
      const d = mesh(new THREE.CylinderGeometry(ri * 0.9, ri * 0.9, 4, 48).rotateZ(PI / 2), inox, g);
      d.position.y = -ri * 0.86;
      corps.add(g);
      volets.push(g);
      const crochet = mesh(new THREE.TorusGeometry(D * 0.04, D * 0.008, 8, 24), tige, corps);
      crochet.position.y = ext + D * 0.13;
      cyl(D * 0.008, D * 0.1, tige, corps, ext - 2);
      sommet = ext + D * 0.18;
      animer = (o) => { volets[0].rotation.z = o * 1.15; };
    } else {
      for (const s of [1, -1]) {
        const g = new THREE.Group();
        const demi = new THREE.Shape();
        demi.absarc(0, 0, ri * 0.96, s > 0 ? 0.03 : PI + 0.03, s > 0 ? PI - 0.03 : 2 * PI - 0.03, false);
        const geo = new THREE.ExtrudeGeometry(demi, { depth: 4, bevelEnabled: false, curveSegments: 32 });
        // Plan YZ, axe d'articulation vertical.
        geo.rotateZ(PI / 2);
        geo.rotateY(PI / 2);
        mesh(geo, inox, g);
        g.position.x = -L * 0.2;
        corps.add(g);
        volets.push(g);
      }
      const axe = cyl(ri * 0.05, ri * 2, tige, corps, -ri);
      axe.position.x = -L * 0.1;
      const ressort = mesh(new THREE.TorusKnotGeometry(ri * 0.07, ri * 0.018, 90, 6, 9, 1), tige, corps);
      ressort.scale.y = 4;
      ressort.position.x = -L * 0.06;
      sommet = ext + D * 0.05;
      animer = (o) => { volets.forEach((g, i) => { g.rotation.y = (i === 0 ? 1 : -1) * o * 1.3 * signeVolet(g); }); };
    }
  } else {
    // Corps à brides ou taraudés.
    L = taraude ? R * 5.2 : D * ({ soupape: 1.2, opercule: 0.95, filtre: 1.3, clapet: 0.78, manchette: 0.66, sphere: 1 } as Record<string, number>)[c.forme];
    const rb = R * 1.18; // rayon extérieur du corps
    const ventre = c.forme === 'manchette' ? rb : c.forme === 'clapet' ? rb * 1.35 : rb * (taraude ? 1.45 : 1.3);
    const profil: [number, number][] = [];
    for (let i = 0; i <= 24; i += 1) {
      const x = -L / 2 + (L * i) / 24;
      const k = Math.exp(-((x / (L * 0.2)) ** 2));
      profil.push([x, rb + (ventre - rb) * k]);
    }
    for (let i = 24; i >= 0; i -= 1) {
      const x = -L / 2 + (L * i) / 24;
      const k = Math.exp(-((x / (L * 0.2)) ** 2));
      profil.push([x, ri + (ventre - rb) * 0.8 * k]);
    }
    profil.push(profil[0]);
    mesh(rev(profil), peinture, corps);
    if (taraude) {
      for (const s of [-1, 1]) {
        const h = mesh(perce(hexa(R * 1.62), R * 1.15, [[0, 0, R * 1.02]], R * 0.07), peinture, corps);
        h.position.x = s * (L / 2 - R * 0.575);
      }
    } else {
      for (const s of [-1, 1]) {
        const f = mesh(perce(cercle(D / 2), eb, [[0, 0, ri], ...trousBride(c.fixations * pas, M * 0.58)], 1.5), peinture, corps);
        f.position.x = s * (L / 2 - eb / 2);
      }
    }
    const B = taraude ? R * 3.3 : D;
    fond = taraude ? R * 1.6 : D / 2;
    if (c.forme === 'sphere') {
      const mobile = new THREE.Group();
      corps.add(mobile);
      // Boule percée : deux calottes et un passage.
      mesh(rev(Array.from({ length: 21 }, (_, i): [number, number] => {
        const a = -0.9 + (1.8 * i) / 20;
        return [ventre * 0.86 * Math.sin(a), ventre * 0.86 * Math.cos(a)];
      }).concat([[ventre * 0.67, ri * 0.86], [-ventre * 0.67, ri * 0.86], [ventre * 0.86 * Math.sin(-0.9), ventre * 0.86 * Math.cos(-0.9)]]), 40), inox, mobile);
      cyl(B * 0.1, B * 0.36, tige, mobile, ventre * 0.8);
      cyl(B * 0.15, B * 0.14, peinture, corps, ventre * 0.92, 6);
      const y = ventre * 0.8 + B * 0.33;
      const courbe = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), new THREE.Vector3(B * 0.14, B * 0.02, 0), new THREE.Vector3(B * 0.32, B * 0.14, 0), new THREE.Vector3(B * 1.15, B * 0.17, 0)]);
      const lev = mesh(new THREE.TubeGeometry(courbe, 36, B * 0.045, 12), accent, mobile);
      lev.position.y = y;
      lev.scale.z = 2.1;
      cyl(B * 0.1, B * 0.06, zinc, mobile, y - B * 0.03, 6);
      sommet = y + B * 0.24;
      animer = (o) => { mobile.rotation.y = ((1 - o) * PI) / 2; };
    } else if (c.forme === 'soupape' || c.forme === 'opercule') {
      const opercule = c.forme === 'opercule';
      cyl(ri * 1.15, B * 0.34, peinture, corps, ventre * 0.7, 32, ri * 0.95);
      const yc = ventre * 0.7 + B * 0.34;
      const chapeau = mesh(taraude ? new THREE.CylinderGeometry(ri * 1.3, ri * 1.3, B * 0.12, 6) : new THREE.CylinderGeometry(ri * 1.55, ri * 1.55, B * 0.07, 36), peinture, corps);
      chapeau.position.y = yc + B * 0.03;
      if (!taraude) {
        for (let i = 0; i < 6; i += 1) {
          const b = mesh(new THREE.CylinderGeometry(M * 0.5, M * 0.5, B * 0.05, 6), zinc, corps);
          b.position.set(ri * 1.32 * Math.cos((i * PI) / 3), yc + B * 0.08, ri * 1.32 * Math.sin((i * PI) / 3));
        }
        for (const s of [-1, 1]) {
          const jambe = cyl(B * 0.03, B * 0.3, peinture, corps, yc + B * 0.05);
          jambe.position.x = s * ri * 0.85;
        }
        const pont = mesh(new THREE.BoxGeometry(ri * 2.1, B * 0.05, B * 0.1), peinture, corps);
        pont.position.y = yc + B * 0.36;
      } else cyl(ri * 0.7, B * 0.24, peinture, corps, yc + B * 0.08, 6, ri * 0.5);
      const mobile = new THREE.Group();
      corps.add(mobile);
      const ht = yc + B * 0.44 + ri * 0.2;
      cyl(B * 0.032, ht, tige, mobile, 0);
      if (opercule) mesh(new THREE.CylinderGeometry(ri * 1.02, ri * 1.02, B * 0.1, 40).rotateZ(PI / 2), inox, mobile);
      else {
        cyl(ri * 0.72, B * 0.07, inox, mobile, -B * 0.03, 32, ri * 0.55);
        const siege = mesh(rev([[-2, ri * 0.66], [-2, ri * 0.98], [4, ri * 0.98], [4, ri * 0.66], [-2, ri * 0.66]], 40).rotateZ(PI / 2), tige, corps);
        siege.position.y = -B * 0.05;
      }
      const v = volant(B * (taraude ? 0.42 : 0.27), mobile, taraude ? accent : noir);
      v.position.y = ht;
      const course = opercule ? ri * 1.7 : ri * 0.75;
      sommet = ht + course + B * 0.06;
      animer = (o) => { mobile.position.y = o * course; v.rotation.y = -o * PI * 5; };
    } else if (c.forme === 'filtre') {
      const branche = new THREE.Group();
      branche.rotation.z = PI - 0.78;
      corps.add(branche);
      const lb = taraude ? R * 2.9 : D * 0.62;
      const bt = mesh(new THREE.CylinderGeometry(ri * 1.12, ri * 1.2, lb, 40, 1, true), peinture, branche);
      bt.position.y = lb / 2;
      const couvercle = mesh(taraude ? new THREE.CylinderGeometry(R * 1.35, R * 1.35, R * 0.7, 6) : new THREE.CylinderGeometry(ri * 1.65, ri * 1.65, eb * 0.9, 40), peinture, branche);
      couvercle.position.y = lb;
      if (!taraude) for (let i = 0; i < 8; i += 1) {
        const b = mesh(new THREE.CylinderGeometry(M * 0.45, M * 0.45, eb * 0.5, 6), zinc, branche);
        b.position.set(ri * 1.42 * Math.cos((i * PI) / 4), lb + eb * 0.65, ri * 1.42 * Math.sin((i * PI) / 4));
      }
      cyl(M * 0.8, eb * 0.7, taraude ? noir : zinc, branche, lb + (taraude ? R * 0.3 : eb * 0.4), 6);
      const tamis = mesh(new THREE.CylinderGeometry(ri * 0.9, ri * 0.9, lb * 1.15, 40, 20, true), matiere(0xd9dee4, 0.3, 0.9, { wireframe: true }, false), branche);
      tamis.position.y = lb * 0.42;
      tamis.castShadow = false;
      fond = lb * 0.95;
      sommet = taraude ? R * 1.8 : D / 2;
    } else if (c.forme === 'clapet') {
      const mobile = new THREE.Group();
      corps.add(mobile);
      mesh(rev([[-4, 0.01], [-4, ri * 0.9], [3, ri * 0.98], [7, ri * 0.7], [14, 0.01]], 40), inox, mobile);
      const g = mesh(new THREE.CylinderGeometry(ri * 0.06, ri * 0.06, L * 0.5, 16).rotateZ(PI / 2), tige, mobile);
      g.position.x = L * 0.12;
      const spires: THREE.Vector3[] = [];
      for (let i = 0; i <= 110; i += 1) spires.push(new THREE.Vector3((i / 110) * L * 0.24, ri * 0.32 * Math.cos(i * 0.35), ri * 0.32 * Math.sin(i * 0.35)));
      const ressort = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(spires), 140, ri * 0.035, 6), tige, corps);
      sommet = taraude ? R * 1.8 : D / 2;
      animer = (o) => { mobile.position.x = -L * 0.12 + o * L * 0.1; ressort.position.x = mobile.position.x + 8; ressort.scale.x = 1 - o * 0.42; };
    } else {
      const purge = cyl(M * 0.8, D * 0.08, matiere(0xc9a04e, 0.3, 0.85, {}, false), corps, rb - 2, 6);
      purge.rotation.x = PI;
      purge.position.y = -rb - D * 0.03;
      sommet = D / 2;
    }
  }

  // ---------- Tubes, brides et joints ----------
  const cotes = [-1, 1].map((s) => {
    const bride = new THREE.Group();
    const joint = new THREE.Group();
    groupe.add(bride, joint);
    if (s < 0) { bride.rotation.y = PI; joint.rotation.y = PI; }
    return { s, bride, joint };
  });
  const lt = taraude ? R * 4.2 : D * 0.62; // longueur de tube visible
  const ej = c.joints ? Math.max(3, D * 0.014) : 0;
  const col = c.bride === 'plate_01A' ? 0 : c.bride.startsWith('taraudee') ? eb * 0.55 : eb * 1.25;
  if (c.kit || taraude) {
    for (const { bride, joint } of cotes) {
      if (taraude) {
        mesh(tube(0, lt, ri, R), tuyau, bride);
        const f = tuyau.clone();
        f.bumpMap = filet.clone();
        f.bumpMap.repeat.set(1, 9);
        f.bumpMap.needsUpdate = true;
        f.bumpScale = 3;
        coupables.push(f);
        mesh(new THREE.CylinderGeometry(R * 1.01, R * 1.01, R * 1.1, 40, 1, true).rotateZ(PI / 2), f, bride).position.x = R * 0.55;
      } else {
        mesh(perce(cercle(D / 2), eb, [[0, 0, ri], ...trousBride(c.trous, M * 0.58)], 1.5), acier, bride).position.x = eb / 2;
        mesh(tube(-1.5, 1, ri, K / 2 - M * 0.9), acier, bride);
        if (col) {
          const conique = c.bride.startsWith('collerette');
          mesh(rev([[eb, ri], [eb, conique ? R * 1.28 : R * 1.3], [eb + col, conique ? R : R * 1.24], [eb + col, ri], [eb, ri]]), acier, bride);
        }
        mesh(tube(c.bride === 'plate_01A' ? 2 : eb + col, lt, ri, R), tuyau, bride);
        if (c.joints) mesh(tube(0, ej, ri * 1.02, K / 2 - M * 0.95), rose, joint);
      }
    }
  }

  // ---------- Tirants, boulons, vis et écrous ----------
  const estBoulon = c.montage === 'FLANGED_STANDARD';
  const estVis = c.montage === 'LUG_TAPPED';
  const serre = entreBrides ? L + 2 * (eb + ej) : 2 * eb + ej;
  const he = M * 0.8;
  const visible = c.kit && !taraude;
  const nFix = visible ? angles.length * (estBoulon || estVis ? 2 : 1) : 0;
  const nEcrou = visible && !estVis ? angles.length * 2 : 0;
  const longueur = estVis ? eb + L * 0.42 : serre + M * 2.2;
  const geoTige = new THREE.CylinderGeometry(M / 2, M / 2, longueur, 18).rotateZ(PI / 2);
  zincFilete.bumpMap!.repeat.set(1, Math.round(longueur / 3));
  const tiges = new THREE.InstancedMesh(geoTige, zincFilete, Math.max(1, nFix));
  const ecrous = new THREE.InstancedMesh(perce(hexa(M * 0.92), he, [[0, 0, M * 0.49]], M * 0.06), zinc, Math.max(1, nEcrou));
  const tetes = new THREE.InstancedMesh(perce(hexa(M * 0.92), M * 0.65, [], M * 0.06), zinc, Math.max(1, estBoulon || estVis ? nFix : 1));
  tiges.count = nFix;
  ecrous.count = nEcrou;
  tetes.count = estBoulon || estVis ? nFix : 0;
  for (const i of [tiges, ecrous, tetes]) { i.castShadow = true; i.receiveShadow = true; i.frustumCulled = false; groupe.add(i); }
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const axeX = new THREE.Vector3(1, 0, 0);
  const pos = new THREE.Vector3();
  const un = new THREE.Vector3(1, 1, 1);
  const placer = (im: THREE.InstancedMesh, i: number, x: number, a: number, tour: number): void => {
    pos.set(x, (K / 2) * Math.cos(a), (K / 2) * Math.sin(a));
    q.setFromAxisAngle(axeX, tour);
    im.setMatrixAt(i, m4.compose(pos, q, un));
  };

  // ---------- Eau ----------
  const nEau = 420;
  const graine = new Float32Array(nEau * 3);
  for (let i = 0; i < nEau; i += 1) {
    const r = Math.sqrt((i * 0.618034) % 1) * ri * 0.84;
    const a = i * 2.399963;
    graine.set([(i * 0.754877) % 1, r * Math.cos(a), r * Math.sin(a)], i * 3);
  }
  const geoEau = new THREE.BufferGeometry();
  const posEau = new THREE.BufferAttribute(new Float32Array(nEau * 3), 3);
  posEau.setUsage(THREE.DynamicDrawUsage);
  geoEau.setAttribute('position', posEau);
  const pastille = new Uint8Array(32 * 32 * 4);
  for (let y = 0; y < 32; y += 1) for (let x = 0; x < 32; x += 1) {
    const d = Math.hypot(x - 15.5, y - 15.5) / 15.5;
    pastille.set([255, 255, 255, Math.round(255 * borne(1.25 * (1 - d)))], (y * 32 + x) * 4);
  }
  const texEau = new THREE.DataTexture(pastille, 32, 32);
  texEau.needsUpdate = true;
  const matEau = new THREE.PointsMaterial({ color: 0x5cc8ff, size: 0.034, map: texEau, transparent: true, opacity: 0, depthWrite: false, toneMapped: false });
  const eau = new THREE.Points(geoEau, matEau);
  eau.frustumCulled = false;
  groupe.add(eau);

  const ancres: Montage3D['ancres'] = { vanne: new THREE.Vector3() };
  if (visible) {
    ancres.bride = new THREE.Vector3();
    ancres.fixation = new THREE.Vector3();
    if (!estVis) ancres.ecrou = new THREE.Vector3();
    if (c.joints) ancres.joint = new THREE.Vector3();
  }

  // Écartements de la vue éclatée.
  const ecartBride = taraude ? R * 2.6 : D * (c.joints ? 0.62 : 0.46);
  const ecartFix = entreBrides && !estVis ? D * 0.72 : D * 0.42;
  const face = L / 2 - (taraude ? R * 1.05 : 0);

  const poser = (p: number, o: number, t: number): void => {
    const approche = 1 - phase(p, 0.08, 0.45);
    const jointP = 1 - phase(p, 0, 0.34);
    for (const { s, bride, joint } of cotes) {
      bride.position.x = s * (face + ej + ecartBride * approche);
      joint.position.x = s * (face + ecartBride * 0.5 * jointP);
      if (taraude) bride.rotation.x = approche * PI * 7;
    }
    let f = 0;
    let e = 0;
    angles.forEach((a, i) => {
      const d = (i / angles.length) * 0.12;
      const entree = 1 - phase(p, 0.4 + d, 0.68 + d);
      const vissage = 1 - phase(p, 0.66 + d, 0.88 + d);
      const exterieur = face + ej + eb;
      if (!visible) return;
      if (estBoulon) {
        for (const s of [-1, 1]) {
          const tete = s * (exterieur + ecartBride * approche + ecartFix * entree);
          placer(tiges, f, tete - s * (longueur / 2), a, 0);
          placer(tetes, f, tete + s * M * 0.32, a, vissage * PI * 2);
          f += 1;
          // L'écrou vient se serrer derrière la bride du corps.
          placer(ecrous, e, s * (face - eb - he / 2 - vissage * Math.min(L * 0.16, longueur * 0.5)), a, vissage * PI * 8);
          e += 1;
        }
      } else if (estVis) {
        for (const s of [-1, 1]) {
          const tete = s * (exterieur + ecartBride * approche + ecartFix * Math.max(entree, vissage * 0.35));
          const tour = vissage * PI * 8;
          placer(tiges, f, tete - s * (longueur / 2), a, tour);
          placer(tetes, f, tete + s * M * 0.32, a, tour);
          f += 1;
        }
      } else {
        placer(tiges, f, ecartFix * entree * 1.25, a, 0);
        f += 1;
        for (const s of [-1, 1]) {
          // Côté entrée, l'écrou accompagne le bout du tirant ; de l'autre, il attend en face.
          const recul = s > 0 ? ecartFix * entree * 1.25 + M * 1.7 * vissage : ecartBride * approche * 0.9 + ecartFix * 0.55 * vissage;
          placer(ecrous, e, s * (exterieur + he / 2 + recul), a, vissage * PI * 10);
          e += 1;
        }
      }
    });
    tiges.instanceMatrix.needsUpdate = true;
    ecrous.instanceMatrix.needsUpdate = true;
    tetes.instanceMatrix.needsUpdate = true;
    animer(o, t);

    // Eau : ne coule que vanne montée et ouverte.
    const debit = p >= 0.995 ? o : 0;
    matEau.opacity = 0.95 * debit;
    eau.visible = debit > 0.02;
    if (eau.visible) {
      const portee = face + lt * 0.96;
      for (let i = 0; i < nEau; i += 1) {
        const x = (((graine[i * 3] + t * (0.16 + (i % 7) * 0.012)) % 1) * 2 - 1) * portee;
        const remous = Math.exp(-((x / (L * 0.6 + 1)) ** 2)) * ri * 0.07;
        posEau.setXYZ(i, x, graine[i * 3 + 1] + remous * Math.sin(t * 5 + i), graine[i * 3 + 2] + remous * Math.cos(t * 4 + i * 2));
      }
      posEau.needsUpdate = true;
    }

    // Points d'accroche des étiquettes (repère du monde).
    ancres.vanne?.set(0, sommet * 0.8, 0).multiplyScalar(u);
    ancres.bride?.set(-(face + ej + ecartBride * approche + eb / 2), D * 0.48, 0).multiplyScalar(u);
    ancres.joint?.set(face + ecartBride * 0.5 * jointP, -(K / 2 - M) * 0.95, 0).multiplyScalar(u);
    if (ancres.fixation && f) { tiges.getMatrixAt(estBoulon || estVis ? 1 : 0, m4); ancres.fixation.setFromMatrixPosition(m4).add(pos.set(entreBrides && !estVis ? longueur * 0.45 : 0, 0, 0)).multiplyScalar(u); }
    if (ancres.ecrou && e) { ecrous.getMatrixAt(Math.floor(angles.length / 2) * 2, m4); ancres.ecrou.setFromMatrixPosition(m4).multiplyScalar(u); }
  };

  return {
    groupe,
    poser,
    ancres,
    haut: sommet * u,
    bas: fond * u,
    demiLargeur: (p) => {
      const approche = 1 - phase(p, 0.08, 0.45);
      if (!c.kit && !taraude) return Math.max(L / 2, D * 0.55) * u;
      const tubes = face + ej + lt * 0.85 + ecartBride * approche;
      if (!visible) return tubes * u;
      const entree = 1 - phase(p, 0.48, 0.76);
      const tete = entreBrides && !estVis ? ecartFix * 1.25 * entree + longueur / 2 + M * 1.5 : face + ej + eb + ecartBride * approche + ecartFix * entree + M;
      return Math.max(tubes, tete) * u;
    },
    couper: (oui) => {
      for (const m of coupables) {
        const s = m as THREE.MeshStandardMaterial;
        s.clippingPlanes = oui ? [coupe] : null;
        s.side = oui ? THREE.DoubleSide : THREE.FrontSide;
        s.needsUpdate = true;
      }
    },
    liberer: () => {
      groupe.traverse((o) => {
        const m = o as THREE.Mesh;
        if (m.geometry) m.geometry.dispose();
        const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
        for (const x of mats) {
          (x as THREE.MeshStandardMaterial).bumpMap?.dispose();
          x.dispose();
        }
        if (o instanceof THREE.InstancedMesh) o.dispose();
      });
      texEau.dispose();
      filet.dispose();
    },
  };
}

/** Le volet s'ouvre vers l'aval (x positif), quel que soit son côté. */
function signeVolet(g: THREE.Group): number {
  const geo = (g.children[0] as THREE.Mesh).geometry;
  if (!geo.boundingBox) geo.computeBoundingBox();
  const b = geo.boundingBox;
  const signe = b && b.min.z + b.max.z > 0 ? 1 : -1;
  const i = g.parent ? g.parent.children.filter((x) => x instanceof THREE.Group).indexOf(g) : 0;
  return signe * (i === 0 ? 1 : -1);
}
