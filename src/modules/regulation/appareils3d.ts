import * as THREE from 'three';
import { Atelier, type V3 } from '../pompes/outils3d';
import type { Appareil, SerieServo } from './donnees';
import { belimoLineaire, belimoRotatif, servo3D } from './servos3d';

/** Régulateurs, thermostats, sondes et moteurs de registre. Échelle : 1 = 100 mm, objets agrandis si besoin. */

const BLANC = 0xd6d9d7;
const GRIS = 0xb9bfc1;
const NOIR = 0x22262a;
type G = THREE.Object3D;

const afficheur = (a: Atelier, g: G, w: number, h: number, pos: V3, dessin: (x: CanvasRenderingContext2D, w: number, h: number) => void): void => a.ecran(g, w, h, pos, (x, lw, lh) => dessin(x, lw, lh));
const lcd = (grand: string, petit: string) => (x: CanvasRenderingContext2D, w: number, h: number): void => {
  x.fillStyle = '#c9d6c4'; x.fillRect(0, 0, w, h);
  x.fillStyle = '#1c2a22'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.font = `700 ${h * 0.5}px Arial`; x.fillText(grand, w / 2, h * 0.42);
  x.font = `600 ${h * 0.15}px Arial`; x.fillText(petit, w / 2, h * 0.82);
};
const grille = (a: Atelier, g: G, w: number, n: number, y: number, z: number): void => { for (let i = 0; i < n; i += 1) a.boite(g, [w, 0.022, 0.02], 0.008, a.mat(0xc4c9ca, 'plastique', false), [0, y + i * 0.055, z]); };
const gland = (a: Atelier, g: G, x: number, y: number, z: number, c = BLANC): void => { a.cyl(g, 0.1, 0.16, a.mat(c, 'plastique', false), [x, y - 0.08, z]); a.cyl(g, 0.07, 0.1, a.mat(c, 'plastique', false), [x, y - 0.2, z]); a.tube(g, [[x, y - 0.22, z], [x, y - 0.55, z], [x + 0.25, y - 0.9, z + 0.05], [x + 0.9, y - 1.0, z + 0.1]], 0.035, a.mat(0xd6d9da, 'caoutchouc', false), 24); };

/** Tronçon de tuyau ouvert à l'avant, pour montrer la sonde dans l'eau. */
function troncon(a: Atelier, r: number, L: number, y = 0, coupe = true): void {
  const m = a.mat(0x8a949e, 'metal');
  const geo = (R: number): THREE.BufferGeometry => new THREE.CylinderGeometry(R, R, L, 48, 1, true, coupe ? Math.PI * 0.32 : 0, coupe ? Math.PI * 1.36 : Math.PI * 2);
  for (const R of [r, r - 0.05]) a.mesh(a.racine, geo(R), m, [0, y, 0], [0, 0, -Math.PI / 2]);
  a.etiquette(a.racine, 'Eau du réseau', 'flux', [-L * 0.36, y - r * 0.2, r * 0.4]);
  const c = new THREE.LineCurve3(new THREE.Vector3(-L / 2 - 0.3, y, 0), new THREE.Vector3(L / 2 + 0.3, y, 0));
  a.eau(a.racine, c, () => r - 0.08, 6, 0xff7a4a);
  a.trajets.push({ courbe: c, rayon: () => r * 0.8, parent: a.racine, tete: 0, part: () => 1, couleur: (_, __, x) => { x.set(0xff7a4a); } });
}

const SERVO_DE = (ref: string): SerieServo => ref.startsWith('STA') ? 'STA' : ref.startsWith('STP') ? 'STP' : ref.startsWith('SFA') ? 'SFA' : ref.startsWith('GQD') ? 'G2' : ref.startsWith('GDB') ? 'G5' : ref.startsWith('SSA') ? 'SSA' : 'SSB1';

export function construireAppareil(x: Appareil): Atelier {
  const a = new Atelier();
  const r = a.racine;
  const blanc = a.mat(BLANC, 'plastique', false);
  const gris = a.mat(GRIS, 'plastique', false);
  const noir = a.mat(NOIR, 'plastique', false);
  const marque = (g: G, p: V3, w = 0.34): void => { a.texte(g, x.marque === 'Belimo' ? 'BELIMO' : 'SIEMENS', w, 0.08, p, { encre: x.marque === 'Belimo' ? '#e8681a' : '#0f8f98' }); };
  switch (x.forme) {
    case 'rvl': {
      const s = a.piece(r, 'Socle et bornier', [0, 0, -1.3], 0, [0, -0.5, -0.5]);
      a.boite(s, [1.38, 1.38, 0.3], 0.05, a.mat(0x9aa2a8, 'plastique', false), [0, 0, -0.5]);
      for (let i = 0; i < 12; i += 1) a.boite(s, [0.08, 0.16, 0.06], 0.01, a.mat(0x1f7f4a, 'plastique', false), [-0.55 + i * 0.1, -0.5, -0.34]);
      const f = a.piece(r, 'Régulateur', [0, 0, 0], 0, [-0.5, 0.6, 0.1]);
      a.boite(f, [1.44, 1.44, 0.62], 0.06, a.mat(0xcdd1cf, 'plastique', false), [0, 0, -0.05]);
      a.boite(f, [1.3, 0.56, 0.05], 0.02, a.mat(0xb9c0c0, 'plastique', false), [0, 0.37, 0.27]);
      a.boite(f, [0.78, 0.4, 0.03], 0.015, noir, [-0.2, 0.38, 0.3]);
      afficheur(a, f, 0.7, 0.33, [-0.2, 0.38, 0.318], lcd('20,5°', 'CONFORT  •  LOI D’EAU'));
      marque(f, [0.45, 0.56, 0.3], 0.3);
      a.texte(f, x.ref, 0.34, 0.1, [0.46, 0.4, 0.3], { encre: '#2b3338' });
      for (let i = 0; i < 4; i += 1) a.boite(f, [0.17, 0.1, 0.05], 0.03, i === 0 ? a.mat(0x3a72c4, 'plastique', false) : gris, [-0.52 + i * 0.22, 0.0, 0.28]);
      const b = a.piece(r, 'Bouton de réglage', [0, 0, 1.0], 0.05, [0, -0.36, 0.4]);
      a.tour(b, [[0, 0.24], [0.28, 0.24], [0.3, 0.22], [0.3, 0.08], [0.33, 0]], a.mat(0xa9b1b4, 'plastique', false), [-0.3, -0.36, 0.26], [Math.PI / 2, 0, 0]);
      a.ailettes(b, 1, 0, 0.01, 0.01, 0, gris);
      a.boite(b, [0.03, 0.16, 0.02], 0.005, a.mat(0xd3202e, 'plastique', false), [-0.3, -0.24, 0.5]);
      for (let i = 0; i < 3; i += 1) { a.cyl(f, 0.055, 0.03, a.mat(i === 0 ? 0x39c06a : 0xd9dcdc, 'plastique', false), [0.28, -0.2 - i * 0.18, 0.27], 'z'); a.texte(f, ['POMPE M1', 'VANNE Y1', 'CHAUDIÈRE'][i], 0.32, 0.07, [0.52, -0.2 - i * 0.18, 0.268], { encre: '#3a4650', gras: 600 }); }
      break;
    }
    case 'synco': {
      const c = a.piece(r, 'Module sur rail DIN', [0, 0, 0], 0, [-0.6, 0.3, 0.2]);
      const L = x.ref.startsWith('OZW') ? 0.9 : 1.8;
      a.boite(c, [L, 0.9, 0.55], 0.04, a.mat(0xcbd0ce, 'plastique', false), [0, 0, 0]);
      a.boite(c, [L * 0.99, 0.45, 0.2], 0.04, a.mat(0xb7c0c4, 'plastique', false), [0, 0, 0.32]);
      for (const s of [-1, 1]) for (let i = 0; i < Math.round(L * 9); i += 1) a.boite(c, [0.085, 0.16, 0.1], 0.01, a.mat(s > 0 ? 0x2d66ad : 0x1f7f4a, 'plastique', false), [-L / 2 + 0.1 + i * ((L - 0.2) / (Math.round(L * 9) - 1)), s * 0.34, 0.28]);
      marque(c, [-L * 0.28, 0.1, 0.425]);
      a.texte(c, x.ref, L * 0.4, 0.1, [-L * 0.2, -0.08, 0.425], { encre: '#2b3338' });
      if (L > 1) { const o = a.piece(r, 'Appareil de service', [0, 0, 1], 0.05, [0.5, 0, 0.5]); a.boite(o, [0.9, 0.5, 0.12], 0.04, noir, [0.38, 0.02, 0.48]); afficheur(a, o, 0.56, 0.3, [0.28, 0.05, 0.545], lcd('52 °C', 'DÉPART CHAUFFAGE')); a.cyl(o, 0.1, 0.08, a.mat(0x3a72c4, 'plastique', false), [0.7, 0.03, 0.56], 'z'); } else for (let i = 0; i < 4; i += 1) a.cyl(c, 0.025, 0.03, a.mat(0x39c06a, 'plastique', false), [0.05 + i * 0.1, 0, 0.425], 'z');
      a.boite(a.piece(r, 'Rail DIN', [0, 0, -0.9], 0, [0.8, 0, -0.3]), [L + 0.8, 0.35, 0.05], 0.01, a.mat(0xd9dde0, 'metal', false), [0, 0, -0.3]);
      break;
    }
    case 'thermostat': case 'thermostatLarge': case 'rev': case 'recepteur': {
      const large = x.forme === 'thermostatLarge' || x.forme === 'rev';
      const [w, h] = large ? [1.35, 0.9] : [0.95, 1.1];
      const c = a.piece(r, 'Thermostat d’ambiance', [0, 0, 0.6], 0, [-w * 0.3, h * 0.4, 0.2]);
      a.boite(c, [w, h, 0.26], 0.11, blanc, [0, 0, 0.1]);
      a.boite(c, [w * 0.82, h * 0.5, 0.03], 0.015, noir, [0, h * 0.14, 0.225]);
      afficheur(a, c, w * 0.76, h * 0.44, [0, h * 0.14, 0.243], lcd('20,5°', /programmable|hebdo/i.test(x.nom) ? 'LU 08:30  CONFORT' : 'CHAUFFAGE'));
      marque(c, [0, -h * 0.2, 0.232]);
      for (let i = 0; i < 3; i += 1) a.cyl(c, 0.075, 0.05, i === 1 ? a.mat(0x3a72c4, 'plastique', false) : gris, [(i - 1) * 0.26, -h * 0.35, 0.235], 'z');
      const p = a.piece(r, 'Platine murale', [0, 0, -0.5], 0, [w * 0.3, -h * 0.3, -0.1]);
      a.boite(p, [w * 0.94, h * 0.94, 0.06], 0.03, gris, [0, 0, -0.06]);
      if (x.forme === 'recepteur' || x.forme === 'rev') { const q = a.piece(r, 'Récepteur radio', [0.6, 0, 0], 0, [w / 2 + 0.6, 0.3, 0.1]); a.boite(q, [0.75, 0.75, 0.3], 0.08, blanc, [w / 2 + 0.62, 0, 0.05]); for (let i = 0; i < 2; i += 1) a.cyl(q, 0.03, 0.03, a.mat(i ? 0x39c06a : 0xd3202e, 'plastique', false), [w / 2 + 0.5 + i * 0.22, -0.16, 0.205], 'z'); a.texte(q, 'RF', 0.24, 0.14, [w / 2 + 0.62, 0.14, 0.203], { encre: '#3a4650' }); }
      break;
    }
    case 'ambiance': {
      const c = a.piece(r, 'Sonde d’ambiance', [0, 0, 0.5], 0, [-0.3, 0.4, 0.2]);
      a.boite(c, [0.9, 1.0, 0.32], 0.07, blanc, [0, 0, 0.1]);
      grille(a, c, 0.66, 5, -0.44, 0.262);
      marque(c, [0, 0.34, 0.264]);
      a.texte(c, x.ref, 0.46, 0.1, [0, 0.02, 0.264], { encre: '#8a9297', gras: 600 });
      a.boite(a.piece(r, 'Platine murale', [0, 0, -0.5], 0, [0.3, -0.3, -0.1]), [0.84, 0.94, 0.05], 0.03, gris, [0, 0, -0.08]);
      break;
    }
    case 'applique': case 'condensation': {
      troncon(a, 0.32, 3.2, 0, false);
      const c = a.piece(r, x.forme === 'applique' ? 'Sonde d’applique' : 'Détecteur de condensation', [0, 1.0, 0], 0, [0, 0.8, 0.3]);
      a.boite(c, [0.62, 0.42, 0.62], 0.07, blanc, [0, 0.62, 0]);
      a.boite(c, [0.3, 0.08, 0.3], 0.02, a.mat(0xd1a548, 'laiton', false), [0, 0.37, 0]);
      marque(c, [0, 0.7, 0.314]);
      a.texte(c, x.ref, 0.42, 0.08, [0, 0.56, 0.314], { encre: '#3a4650', gras: 600 });
      const b = a.piece(r, 'Collier de fixation', [0, 0, 1.1], 0.05, [0.1, 0, 0.35]);
      a.tour(b, [[0.33, -0.05], [0.36, -0.05], [0.36, 0.05], [0.33, 0.05], [0.33, -0.05]], a.mat(0xd9dde0, 'metal', false), [0, 0, 0], [0, 0, Math.PI / 2]);
      a.cyl(c, 0.08, 0.16, blanc, [0.38, 0.6, 0], 'x');
      a.tube(c, [[0.45, 0.6, 0], [0.8, 0.6, 0], [1.1, 0.75, 0.1], [1.4, 1.2, 0.15]], 0.035, a.mat(0xd6d9da, 'caoutchouc', false), 24);
      break;
    }
    case 'plongeur': {
      troncon(a, 0.55, 3.2);
      const dg = a.piece(r, 'Doigt de gant inox', [0, 1.2, 0], 0, [0, 0, 0.1]);
      a.mesh(dg, new THREE.CylinderGeometry(0.2, 0.2, 0.16, 6), a.mat(0xd1a548, 'laiton', false), [0, 0.7, 0]);
      a.cyl(dg, 0.17, 0.18, a.mat(0xd1a548, 'laiton', false), [0, 0.57, 0]);
      a.tour(dg, [[0.075, 0.6], [0.075, -0.32], [0.05, -0.37], [0, -0.38]], a.mat(0xdfe3e6, 'inox', false));
      const c = a.piece(r, `Sonde ${x.ref}`, [0, 2.4, 0], 0.05, [-0.2, 1.3, 0.3]);
      a.cyl(c, 0.045, 1.0, a.mat(0xe8ebed, 'metal', false), [0, 0.35, 0]);
      a.cyl(c, 0.15, 0.3, blanc, [0, 0.92, 0]);
      a.boite(c, [0.62, 0.62, 0.72], 0.08, blanc, [0, 1.32, 0]);
      a.boite(c, [0.64, 0.05, 0.74], 0.02, gris, [0, 1.46, 0]);
      marque(c, [0, 1.3, 0.364]);
      a.texte(c, x.ref, 0.44, 0.08, [0, 1.15, 0.364], { encre: '#3a4650', gras: 600 });
      a.cyl(c, 0.09, 0.16, blanc, [0.38, 1.28, 0], 'x');
      a.tube(c, [[0.45, 1.28, 0], [0.8, 1.28, 0], [1.15, 1.05, 0.1], [1.35, 0.6, 0.15]], 0.035, a.mat(0xd6d9da, 'caoutchouc', false), 24);
      break;
    }
    case 'exterieure': {
      a.boite(a.piece(r, 'Mur extérieur, façade nord', [0, 0, -0.7], 0, [0.8, 0.8, -0.2]), [2.6, 2.4, 0.2], 0.02, a.mat(0xb9a68c, 'fonte', false), [0, 0, -0.25]);
      const c = a.piece(r, 'Sonde extérieure', [0, 0, 0.9], 0, [-0.2, 0.4, 0.3]);
      a.boite(c, [0.8, 0.92, 0.5], 0.09, blanc, [0, 0, 0.12]);
      a.boite(c, [0.66, 0.5, 0.04], 0.02, a.mat(0xc9cdcc, 'plastique', false), [0, 0.1, 0.36]);
      grille(a, c, 0.5, 3, -0.38, 0.37);
      marque(c, [0, 0.2, 0.384]);
      a.texte(c, x.ref, 0.42, 0.1, [0, 0.03, 0.384], { encre: '#3a4650', gras: 600 });
      gland(a, c, 0, -0.45, 0.1);
      break;
    }
    case 'gaine': {
      const t = a.mat(0xc2c8cc, 'metal');
      const p = a.piece(r, 'Paroi de gaine', [0, 0, -0.6], 0, [0.9, 0.8, 0]);
      a.boite(p, [2.6, 2.0, 0.03], 0.01, t, [0, 0, 0]);
      for (const y of [-0.5, 0.5]) a.boite(p, [2.6, 0.04, 0.05], 0.01, t, [0, y, 0]);
      const c = a.piece(r, `Sonde ${x.ref}`, [0, 0, 1], 0, [-0.2, 0.3, 0.5]);
      a.cyl(c, 0.28, 0.06, noir, [0, 0, 0.05], 'z');
      a.boite(c, [0.8, 0.8, 0.42], 0.09, blanc, [0, 0, 0.3]);
      marque(c, [0, 0.14, 0.514]);
      a.texte(c, x.ref, 0.56, 0.09, [0, -0.03, 0.514], { encre: '#3a4650', gras: 600 });
      a.cyl(c, 0.06, 1.3, a.mat(0xdfe3e6, 'inox', false), [0, 0, -0.65], 'z');
      a.cyl(c, 0.1, 0.34, blanc, [0, 0, -1.35], 'z');
      gland(a, c, 0.15, -0.4, 0.3);
      break;
    }
    case 'cable': {
      const c = a.mat(0xe3e6e5, 'caoutchouc', false);
      const pts: V3[] = Array.from({ length: 90 }, (_, i): V3 => { const t = i * 0.42; return [Math.cos(t) * (0.62 + (i % 15) * 0.004), -0.25 + i * 0.006, Math.sin(t) * 0.62]; });
      a.tube(a.piece(r, 'Câble', [0, 0, 0], 0, [-0.6, 0.1, 0]), [...pts, [-0.5, 0.35, 0.9], [0.4, 0.4, 1.0], [1.0, 0.42, 0.9]], 0.04, c, 520);
      const s = a.piece(r, 'Capteur sous gaine inox', [0.7, 0, 0], 0.05, [1.3, 0.45, 0.9]);
      a.cyl(s, 0.065, 0.62, a.mat(0xdfe3e6, 'inox', false), [1.3, 0.42, 0.86], 'x');
      a.cyl(s, 0.05, 0.2, noir, [0.95, 0.42, 0.89], 'x');
      a.boite(r, [0.5, 0.26, 0.02], 0.01, blanc, [0, 0.1, 0.72]);
      a.texte(r, x.ref, 0.44, 0.12, [0, 0.1, 0.735], { encre: '#2b3338' });
      break;
    }
    case 'pression': case 'pressostat': {
      const c = a.piece(r, x.forme === 'pression' ? 'Sonde de pression' : 'Pressostat', [0, 0, 0.5], 0, [-0.3, 0.3, 0.3]);
      a.tour(c, [[0, 0.5], [0.56, 0.5], [0.62, 0.44], [0.62, 0.06], [0.58, 0]], blanc, [0, 0, -0.1], [Math.PI / 2, 0, 0]);
      if (x.forme === 'pressostat') { a.mesh(c, new THREE.RingGeometry(0.16, 0.34, 40), a.mat(0xcbd0ce, 'plastique', false), [0, 0.06, 0.404]); a.cyl(c, 0.14, 0.1, a.mat(0x3a72c4, 'plastique', false), [0, 0.06, 0.44], 'z'); a.boite(c, [0.03, 0.14, 0.02], 0.005, noir, [0, 0.1, 0.495]); } else { a.boite(c, [0.66, 0.32, 0.03], 0.02, noir, [0, 0.12, 0.4]); afficheur(a, c, 0.6, 0.26, [0, 0.12, 0.418], lcd('250 Pa', 'PRESSION DIFFÉRENTIELLE')); }
      marque(c, [0, -0.2, 0.404]);
      a.texte(c, x.ref, 0.56, 0.08, [0, -0.33, 0.404], { encre: '#3a4650', gras: 600 });
      ([[-0.2, 0xd3202e, '+'], [0.2, 0x2f6fe0, '−']] as const).forEach(([p, t, s]) => {
        a.cyl(c, 0.05, 0.22, gris, [p, -0.7, 0.1]);
        a.tube(a.piece(r, p < 0 ? 'Prises de pression' : null, [0, -0.5, 0.4], 0.05, [p, -1, 0.1]), [[p, -0.68, 0.1], [p * 1.2, -1.1, 0.12], [p * 3.4, -1.35, 0.2], [p * 6, -1.3, 0.1]], 0.06, a.mat(t, 'caoutchouc', false), 30);
        a.texte(c, s, 0.12, 0.12, [p, -0.5, 0.41], { encre: '#3a4650' });
      });
      break;
    }
    case 'registre': case 'registreRessort': {
      const t = a.mat(0xc2c8cc, 'metal', false);
      const cadre = a.piece(r, 'Registre', [0, 0, 0], 0, [-1.2, 0.8, -0.8]);
      for (const y of [-1.05, 1.05]) a.boite(cadre, [2.3, 0.07, 0.6], 0.01, t, [-1.0, y, -0.9]);
      for (const xx of [-2.12, 0.12]) a.boite(cadre, [0.07, 2.1, 0.6], 0.01, t, [xx, 0, -0.9]);
      const lames = [-0.7, 0, 0.7].map((y) => { const g = new THREE.Group(); g.position.set(-1.0, y, -0.9); cadre.add(g); a.boite(g, [2.15, 0.66, 0.045], 0.02, t); a.cyl(g, 0.045, 2.3, a.mat(0xdfe3e6, 'inox', false), [0, 0, 0], 'x'); return g; });
      const m = a.piece(r, `Servomoteur ${x.ref}`, [1.0, 0, 0], 0.05, [0.9, 0.5, -0.6]);
      a.cyl(a.piece(r, 'Axe du registre', [0.5, 0, 0], 0.02, [0.3, 0, -0.8]), 0.06, 1.2, a.mat(0xdfe3e6, 'inox', false), [0.5, 0, -0.9], 'x');
      const g = new THREE.Group();
      g.rotation.set(0, 0, -Math.PI / 2);
      g.position.set(0.14, 0, -0.9);
      m.add(g);
      const d = belimoRotatif(a, g, x.ref, /^[SG]/.test(x.ref) ? 1.15 : 0.95);
      a.ouvrir = (o) => { lames.forEach((l) => { l.rotation.x = o * Math.PI * 0.48; }); d.bouger?.(o); };
      break;
    }
    case 'retrofit': { const g = a.piece(r, x.nom, [0, 0, 0], 0, [0, 1.5, 0.3]); const d = belimoLineaire(a, g, x.ref); a.ouvrir = (o) => d.bouger?.(o); break; }
    case 'contact': {
      const g = a.piece(r, 'Contact auxiliaire', [0, 0, 0], 0, [0, 0.3, 0.2]);
      a.boite(g, [0.85, 0.5, 0.6], 0.07, a.mat(0xe8681a, 'plastique', false), [0, 0, 0]);
      a.tour(g, [[0.12, -0.33], [0.26, -0.33], [0.26, 0.33], [0.12, 0.33], [0.12, -0.33]], noir, [0.1, 0, 0]);
      a.texte(g, 'BELIMO', 0.34, 0.1, [-0.2, 0.08, 0.303]);
      a.texte(g, x.ref, 0.3, 0.1, [-0.2, -0.08, 0.303]);
      a.tube(g, [[-0.42, -0.05, 0], [-0.8, -0.05, 0], [-1.1, -0.2, 0.1], [-1.3, -0.24, 0.3]], 0.05, noir, 24);
      break;
    }
    default: { const g = a.piece(r, `Servomoteur ${x.ref}`, [0, 0, 0], 0, [0, 0.8, 0.3]); const d = servo3D(a, g, SERVO_DE(x.ref), x.ref); a.ouvrir = (o) => d.bouger?.(o); }
  }
  return a;
}
export const vueAppareil = (x: Appareil): { a: number; b: number } => (x.forme === 'registre' || x.forme === 'registreRessort' ? { a: 0.7, b: 1.2 } : x.forme === 'gaine' ? { a: 0.75, b: 1.25 } : x.forme === 'plongeur' ? { a: 0.35, b: 1.3 } : { a: 0.42, b: 1.24 });
