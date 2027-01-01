import * as THREE from 'three';
import {
  boite, cylindre, geoPlaque, poser, retourRobinet, robinetsCentraux, robinetsLateraux,
  teteThermostatique, tubeCourbe, tuyau, type Mat,
} from './base3d';

export type TypeRadiateur = 'panneau' | 'lamella' | 'vert' | 'deco' | 'sdb';

export type ModeleRadiateur = {
  type: 'radiateur';
  largeur: number;
  hauteur: number;
  profondeur?: number;
  titre?: string;
  /** Forme du radiateur : panneau (Reggane, T6), lamella (plissé), vert, deco (Chorus Décli’c), sdb (sèche-serviettes). */
  forme?: TypeRadiateur;
  /** Nombre de tubes ou de panneaux. */
  elements?: number;
  /** Type de panneau (11, 21, 22, 33). */
  typePanneau?: string;
  /** Nom du modèle lu dans le catalogue. */
  nom?: string;
  /** eau chaude, électrique ou mixte. */
  energie?: string;
  soufflant?: boolean;
  raccordement?: string;
};

/** Hauteur de l'axe bas du radiateur au-dessus du sol (jeu sous appareil). */
export const Y0 = 0.12;

/** Ailettes de convection : fines tôles verticales régulières sur la largeur. */
function ailettes(g: THREE.Object3D, m: Mat, w: number, h: number, z: number, prof: number, yBas: number): void {
  const largeur = w - 0.06;
  const n = Math.max(2, Math.floor(largeur / 0.024));
  const geo = new THREE.BoxGeometry(0.0012, h - 0.07, Math.max(0.01, prof));
  for (let i = 0; i <= n; i++) {
    const x = -largeur / 2 + (largeur / n) * i;
    poser(g, geo, m.ailette, x, yBas + h / 2, z);
  }
}

/** Radiateur à panneaux habillés Reggane 3010 / T6 3010. */
function radiateurPanneau(g: THREE.Group, m: Mat, w: number, h: number, d: number, modele: ModeleRadiateur): void {
  const yBas = Y0;
  const yHaut = Y0 + h;
  const nom = modele.nom ?? '';
  const type = modele.typePanneau ?? '22';
  const estT6 = /^t6/i.test(nom);
  const finition = /déco|deco/i.test(nom) ? 'deco' : /plan/i.test(nom) ? 'plan' : 'profil';

  // Panneau arrière (et panneau intermédiaire pour le type 33).
  const zAr = -d / 2 + 0.008;
  if (type !== '11') poser(g, geoPlaque(w - 0.01, h - 0.004, 0.011, 0.008), m.blanc, 0, yBas + h / 2, zAr);
  const zFond = zAr + 0.0065;
  const zFacade = d / 2 - 0.007;
  const zArriereFacade = zFacade - 0.007;

  if (type === '33') {
    poser(g, geoPlaque(w - 0.01, h - 0.004, 0.011, 0.008), m.blanc, 0, yBas + h / 2, 0);
    const ch1 = (zFond + -0.0055) / 2;
    const p1 = -0.0055 - zFond;
    const ch2 = (0.0055 + zArriereFacade) / 2;
    const p2 = zArriereFacade - 0.0055;
    ailettes(g, m, w, h, ch1, p1, yBas);
    ailettes(g, m, w, h, ch2, p2, yBas);
  } else if (type === '22') {
    const p = zArriereFacade - zFond - 0.002;
    ailettes(g, m, w, h, (zFond + zArriereFacade) / 2, p, yBas);
  } else if (type === '11') {
    ailettes(g, m, w, h, zFond + 0.018, 0.032, yBas);
    poser(g, geoPlaque(w - 0.012, h - 0.006, 0.006, 0.006), m.blanc, 0, yBas + h / 2, zAr);
  }

  // Façade au contour arrondi.
  poser(g, geoPlaque(w, h, 0.014, 0.012), m.blanc, 0, yBas + h / 2, zFacade);

  if (finition === 'profil') {
    // Face profilée : nervures verticales douces.
    const nb = Math.max(3, Math.round(w / 0.052));
    const pas = w / nb;
    const geoRib = new THREE.CapsuleGeometry(pas * 0.4, h - 0.06, 6, 14);
    for (let i = 0; i < nb; i++) {
      const rib = new THREE.Mesh(geoRib, m.blanc);
      rib.scale.z = 0.16;
      rib.position.set(-w / 2 + pas * (i + 0.5), yBas + h / 2, zFacade + 0.0085);
      rib.castShadow = true;
      rib.receiveShadow = true;
      g.add(rib);
    }
  } else if (finition === 'deco') {
    // Face rainurée : fines lignes horizontales.
    const nb = Math.floor((h - 0.05) / 0.022);
    for (let i = 0; i < nb; i++) {
      boite(g, m.ombre, w - 0.06, 0.0024, 0.0016, 0, yBas + 0.04 + i * 0.022, zFacade + 0.0076);
    }
  }

  // Ombre de l'entrée d'air en bas.
  boite(g, m.sombreDoux, w - 0.04, 0.03, Math.max(0.01, d - 0.03), 0, yBas + 0.016, 0);

  // Grille supérieure ajourée : cadre, lamelles et entretoises.
  const zG = d * 0.43;
  boite(g, m.ombre, w - 0.05, 0.005, d * 0.74, 0, yHaut - 0.004, 0);
  boite(g, m.blanc, w - 0.024, 0.014, 0.013, 0, yHaut + 0.008, zG);
  boite(g, m.blanc, w - 0.024, 0.014, 0.013, 0, yHaut + 0.008, -zG);
  boite(g, m.blanc, 0.016, 0.014, d * 0.86, -(w / 2 - 0.024), yHaut + 0.008, 0);
  boite(g, m.blanc, 0.016, 0.014, d * 0.86, w / 2 - 0.024, yHaut + 0.008, 0);
  const nSlats = Math.max(6, Math.round(w / 0.018));
  const geoSlat = new THREE.BoxGeometry(0.0065, 0.009, d * 0.78);
  for (let i = 0; i < nSlats; i++) {
    const x = -(w - 0.06) / 2 + ((w - 0.06) / Math.max(1, nSlats - 1)) * i;
    poser(g, geoSlat, m.blanc, x, yHaut + 0.009, 0);
  }
  boite(g, m.blanc, w - 0.05, 0.004, 0.006, 0, yHaut + 0.015, d * 0.2);
  boite(g, m.blanc, w - 0.05, 0.004, 0.006, 0, yHaut + 0.015, -d * 0.2);

  // Joues latérales recouvrant la grille + clips marqués FINIMETAL.
  for (const s of [-1, 1]) {
    poser(g, geoPlaque(d + 0.004, h + 0.008, 0.01, 0.012), m.blanc, s * (w / 2 + 0.004), yBas + h / 2 + 0.004, 0, 0, Math.PI / 2);
    boite(g, m.grisClair, 0.013, 0.02, 0.032, s * (w / 2 + 0.011), yHaut + 0.006, 0);
    boite(g, m.sombreDoux, 0.002, 0.006, 0.016, s * (w / 2 + 0.0185), yHaut + 0.006, 0);
  }

  // Consoles murales.
  for (const s of [-1, 1]) boite(g, m.grisClair, 0.035, 0.07, 0.05, s * w * 0.3, yBas + 0.13, -d / 2 - 0.028);

  if (estT6) robinetsCentraux(g, m, yBas - 0.03, 0.025, 0);
  else robinetsLateraux(g, m, w, yBas + 0.03);
}

/** Radiateurs verticaux Faro VP, Kos VP, Vertical VRP : façade profilée ou lisse, joues arrondies. */
function radiateurVertical(g: THREE.Group, m: Mat, w: number, h: number, d: number, nom: string): void {
  const yBas = Y0;
  const yHaut = Y0 + h;
  const faro = /faro/i.test(nom);
  const slim = /^vertical/i.test(nom);

  poser(g, geoPlaque(w - 0.012, h - 0.006, 0.009, 0.008), m.blanc, 0, yBas + h / 2, -d / 2 + 0.008);
  poser(g, geoPlaque(w - 0.012, h - 0.004, 0.014, 0.012), m.blanc, 0, yBas + h / 2, d / 2 - 0.008);

  if (faro) {
    const nb = Math.max(4, Math.round(w / 0.056));
    const pas = w / nb;
    const geoRib = new THREE.CapsuleGeometry(pas * 0.42, h - 0.07, 6, 14);
    for (let i = 0; i < nb; i++) {
      const rib = new THREE.Mesh(geoRib, m.blanc);
      rib.scale.z = 0.2;
      rib.position.set(-w / 2 + pas * (i + 0.5), yBas + h / 2, d / 2 - 0.002);
      rib.castShadow = true;
      rib.receiveShadow = true;
      g.add(rib);
    }
  }

  // Chapeaux haut et bas.
  poser(g, geoPlaque(w, d, 0.012, 0.008), m.blanc, 0, yHaut + 0.004, 0, -Math.PI / 2);
  poser(g, geoPlaque(w, d, 0.012, 0.008), m.blanc, 0, yBas, 0, -Math.PI / 2);
  // Fentes de convection en partie haute.
  for (const z of [-d * 0.24, 0, d * 0.24]) boite(g, m.sombreDoux, w - 0.1, 0.002, 0.005, 0, yHaut + 0.0105, z);

  // Joues latérales arrondies (+ perforations pour Faro).
  const epJ = slim ? 0.007 : 0.013;
  for (const s of [-1, 1]) {
    poser(g, geoPlaque(d + 0.002, h + 0.012, epJ, 0.014), m.blanc, s * (w / 2 + epJ / 2 - 0.002), yBas + h / 2, 0, 0, Math.PI / 2);
    if (faro) {
      const nb = Math.max(4, Math.floor(h / 0.09));
      const gTrou = new THREE.CircleGeometry(0.0045, 12);
      for (let i = 0; i < nb; i++) {
        for (const zz of [-d * 0.18, d * 0.18]) {
          const trou = new THREE.Mesh(gTrou, m.sombreDoux);
          trou.position.set(s * (w / 2 + epJ - 0.0015), yBas + 0.12 + (h - 0.24) * (i / Math.max(1, nb - 1)), zz);
          trou.rotation.y = (s * Math.PI) / 2;
          g.add(trou);
        }
      }
    }
  }

  for (const s of [-1, 1]) boite(g, m.grisClair, 0.035, 0.07, 0.05, s * w * 0.28, yBas + 0.16, -d / 2 - 0.028);
  robinetsCentraux(g, m, yBas - 0.03, 0.025, 0);
}

/** Lamella : tôle d'acier plissée, profil ondulé extrudé sur toute la hauteur. */
function radiateurLamella(g: THREE.Group, m: Mat, w: number, h: number, d: number): void {
  const yBas = Y0;
  const yHaut = Y0 + h;
  const n = Math.max(4, Math.round((w - 0.004) / 0.03));
  const pas = (w - 0.004) / n;
  const ep = 0.0026;
  const echant = Math.max(24, n * 8);
  const points: [number, number][] = [];
  for (let i = 0; i <= echant; i++) {
    const t = -w / 2 + (w * i) / echant;
    const z = (d / 2 - ep) * Math.cos((2 * Math.PI * (t + w / 2)) / pas);
    points.push([t, z]);
  }
  const shape = new THREE.Shape();
  shape.moveTo(points[0][0], points[0][1] - ep / 2);
  for (const [px, pz] of points) shape.lineTo(px, pz + ep / 2);
  for (let i = points.length - 1; i >= 0; i--) shape.lineTo(points[i][0], points[i][1] - ep / 2);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth: h, bevelEnabled: false, curveSegments: 4 });
  geo.rotateX(-Math.PI / 2);
  const tole = new THREE.Mesh(geo, m.blanc);
  tole.position.set(0, yBas, 0);
  tole.castShadow = true;
  tole.receiveShadow = true;
  g.add(tole);

  // Tôle de fond qui ferme l'arrière des plis.
  poser(g, geoPlaque(w - 0.006, h - 0.01, 0.005, 0.004), m.grisClair, 0, yBas + h / 2, -d / 2 + 0.014);
  // Chapeaux haut et bas et joues d'extrémité.
  poser(g, geoPlaque(w, d, 0.008, 0.01), m.blanc, 0, yHaut + 0.004, 0, -Math.PI / 2);
  poser(g, geoPlaque(w, d, 0.008, 0.01), m.blanc, 0, yBas, 0, -Math.PI / 2);
  for (const s of [-1, 1]) {
    poser(g, geoPlaque(d, h, 0.006, 0.008), m.blanc, s * (w / 2 + 0.001), yBas + h / 2, 0, 0, Math.PI / 2);
    boite(g, m.grisClair, 0.03, 0.06, 0.045, s * Math.min(w * 0.3, 0.3), yBas + 0.14, -d / 2 - 0.025);
  }
  robinetsLateraux(g, m, w, yBas + 0.03);
}

/** Chorus Décli’c : tubes plats décoratifs horizontaux (SH) ou verticaux (SV). */
function radiateurChorus(g: THREE.Group, m: Mat, w: number, h: number, d: number, tubes: number): void {
  const yBas = Y0;
  const yHaut = Y0 + h;
  const n = Math.max(3, tubes);
  const dT = Math.max(0.045, d);
  const horizontal = h <= 1.05;
  const lT = 0.019;
  if (horizontal) {
    const jeu = Math.max(0.012, (h - n * lT) / Math.max(1, n - 1));
    const total = n * lT + (n - 1) * jeu;
    const yDep = yBas + (h - total) / 2;
    for (let i = 0; i < n; i++) {
      const y = yDep + lT / 2 + i * (lT + jeu);
      poser(g, geoPlaque(w - 0.032, lT, dT, lT / 2 - 0.001), m.blanc, 0, y, 0);
    }
    // Collecteurs triangulaires aux extrémités.
    for (const s of [-1, 1]) {
      poser(g, geoPlaque(dT * 0.8, total + 0.02, 0.024, 0.009), m.blanc, s * (w / 2 - 0.01), yBas + h / 2, 0, 0, Math.PI / 2);
    }
  } else {
    const jeu = Math.max(0.012, (w - n * lT) / Math.max(1, n - 1));
    const total = n * lT + (n - 1) * jeu;
    for (let i = 0; i < n; i++) {
      const x = -total / 2 + lT / 2 + i * (lT + jeu);
      poser(g, geoPlaque(lT, h - 0.022, dT, lT / 2 - 0.001), m.blanc, x, yBas + h / 2, 0);
    }
    // Collecteurs horizontaux haut et bas.
    for (const s of [-1, 1]) {
      poser(g, geoPlaque(total + 0.012, dT * 0.8, 0.022, 0.009), m.blanc, 0, s > 0 ? yHaut - 0.011 : yBas + 0.011, 0, -Math.PI / 2);
    }
  }
  for (const s of [-1, 1]) boite(g, m.grisClair, 0.03, 0.055, 0.045, s * Math.min(w * 0.32, 0.28), yBas + h * 0.8, -dT / 2 - 0.024);
  robinetsCentraux(g, m, yBas - 0.03, 0.025, 0);
}

/** Sèche-serviettes Finimetal (Arborescence, Novella, Tahiti, Banga, Chorus Bains, Lemo, Sanaga…). */
function radiateurSdb(g: THREE.Group, m: Mat, w: number, h: number, d: number, modele: ModeleRadiateur): void {
  const yBas = Y0;
  const nom = (modele.nom ?? '').toLowerCase();
  const chrome = nom.includes('chrom');
  const mat = chrome ? m.chrome : m.blanc;
  const arbo = nom.includes('arborescence');
  const novella = nom.includes('novella');
  const banga = nom.includes('banga');
  const chorus = nom.includes('chorus');
  const courbe = nom.includes('cintr') || nom.includes('family');
  const dT = Math.max(d, arbo ? 0.062 : 0.05);
  const central = nom.includes('central');
  const en = (modele.energie ?? '').toLowerCase();
  const elec = en.startsWith('électr') || en.startsWith('electr');
  const mixte = en.startsWith('mixte');

  if (arbo) {
    // Arborescence : tubes plats 70 x 11 mm et collecteurs triangulaires 42 x 42 x 51 mm.
    for (const s of [-1, 1]) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, h, 3), mat);
      col.rotation.y = Math.PI + Math.PI / 6;
      col.position.set(s * (w / 2 - 0.036), yBas + h / 2, 0);
      col.castShadow = true;
      col.receiveShadow = true;
      g.add(col);
    }
    const n = Math.max(5, Math.min(26, Math.round(h / 0.08)));
    for (let i = 0; i < n; i++) {
      const y = yBas + 0.06 + ((h - 0.12) * i) / (n - 1);
      poser(g, geoPlaque(w - 0.075, 0.014, dT, 0.0065), mat, 0, y, 0);
    }
  } else if (novella) {
    // Novella : tubes elliptiques 42,3 x 14,2 mm et collecteurs en U 50 x 30 mm.
    for (const s of [-1, 1]) poser(g, geoPlaque(0.03, h, dT * 0.8, 0.01), mat, s * (w / 2 - 0.015), yBas + h / 2, 0);
    const n = Math.max(5, Math.min(30, Math.round(h / 0.07)));
    for (let i = 0; i < n; i++) {
      const y = yBas + 0.05 + ((h - 0.1) * i) / (n - 1);
      poser(g, geoPlaque(w - 0.058, 0.0155, 0.044, 0.0077), mat, 0, y, 0);
    }
  } else {
    // Tubes ronds Ø 22 mm et collecteurs en D 40 x 30 mm.
    for (const s of [-1, 1]) poser(g, geoPlaque(0.03, h, dT, 0.014), mat, s * (w / 2 - 0.015), yBas + h / 2, 0);
    const pas = chorus ? 0.058 : banga ? 0.086 : nom.includes('lemo') || nom.includes('sanaga') ? 0.072 : 0.094;
    const n = Math.max(4, Math.min(34, Math.round((h - 0.05) / pas) + 1));
    const x1 = -w / 2 + 0.033;
    const x2 = w / 2 - 0.033;
    const geoDroit = new THREE.CapsuleGeometry(0.011, Math.max(0.01, x2 - x1 - 0.002), 6, 16);
    for (let i = 0; i < n; i++) {
      const y = yBas + 0.03 + ((h - 0.06) * i) / (n - 1);
      if (courbe && i % 2 === 1) tubeCourbe(g, mat, x1, x2, y, 0.055, 0.011);
      else poser(g, geoDroit, mat, 0, y, 0, 0, 0, Math.PI / 2);
    }
  }

  // Module de commande : versions électrique et mixte.
  if (elec || mixte) {
    const mx = w / 2 - 0.045;
    const my = yBas + Math.min(0.42, h * 0.3);
    const zM = dT / 2 + 0.008;
    poser(g, geoPlaque(0.062, 0.11, 0.024, 0.008), m.blanc, mx, my, zM);
    poser(g, new THREE.TorusGeometry(0.017, 0.0035, 8, 24), m.gris, mx, my + 0.012, zM + 0.013);
    poser(g, new THREE.CircleGeometry(0.016, 20), m.ecran, mx, my + 0.012, zM + 0.0125);
    poser(g, new THREE.SphereGeometry(0.004, 10, 8), m.rouge, mx + 0.018, my - 0.035, zM + 0.013);
  }
  if (modele.soufflant) boite(g, m.sombreDoux, Math.min(0.3, w * 0.5), 0.045, 0.006, 0, yBas + 0.02, dT / 2 + 0.002);

  for (const s of [-1, 1]) boite(g, m.grisClair, 0.03, 0.06, 0.045, s * (w / 2 - 0.05), yBas + h * 0.82, -dT / 2 - 0.024);

  if (!elec) {
    if (central) {
      robinetsCentraux(g, m, yBas - 0.03, 0.025, 0);
    } else {
      // Raccordement en bout bas, sur les collecteurs.
      const xT = w / 2 - 0.022;
      const xRe = -(w / 2 - 0.022);
      teteThermostatique(g, m, xT, yBas - 0.035, 0, 'z', 1);
      retourRobinet(g, m, xRe, yBas - 0.035, 0, 'z', 1);
      tuyau(g, m, xT, 0, yBas - 0.045);
      tuyau(g, m, xRe, 0, yBas - 0.045);
      cylindre(g, m.chrome, 0.011, 0.055, xT, yBas - 0.004, 0);
      cylindre(g, m.chrome, 0.011, 0.055, xRe, yBas - 0.004, 0);
    }
  }
}

/** Construit le radiateur 3D complet, posé au sol (y = 0) et centré sur x = 0. */
export function construireRadiateur(modele: ModeleRadiateur, m: Mat): THREE.Group {
  const w = Math.max(0.18, modele.largeur);
  const h = Math.max(0.18, modele.hauteur);
  const d = Math.max(0.04, modele.profondeur ?? 0.1);
  const g = new THREE.Group();
  switch (modele.forme) {
    case 'lamella':
      radiateurLamella(g, m, w, h, d);
      break;
    case 'vert':
      radiateurVertical(g, m, w, h, d, modele.nom ?? '');
      break;
    case 'deco':
      radiateurChorus(g, m, w, h, d, modele.elements ?? Math.max(4, Math.round(Math.min(w, h) / 0.075)));
      break;
    case 'sdb':
      radiateurSdb(g, m, w, h, d, modele);
      break;
    default:
      radiateurPanneau(g, m, w, h, d, modele);
  }
  return g;
}
