import * as THREE from 'three';
import { boite, geoPlaque, poser } from './base3d';

/** Texture parquet : lames de bois avec joints et veines. */
function textureParquet(repX: number, repZ: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#a87c53';
  ctx.fillRect(0, 0, 512, 512);
  const rang = 8;
  const hp = 512 / rang;
  for (let r = 0; r < rang; r++) {
    const teinte = 0.93 + ((r * 37) % 11) / 100;
    ctx.fillStyle = `rgb(${Math.round(172 * teinte)}, ${Math.round(128 * teinte)}, ${Math.round(86 * teinte)})`;
    ctx.fillRect(0, r * hp, 512, hp);
    ctx.globalAlpha = 0.09;
    ctx.strokeStyle = '#5d3c1e';
    ctx.lineWidth = 1;
    for (let v = 0; v < 6; v++) {
      const yy = r * hp + 4 + ((v * 13 + r * 7) % (hp - 8));
      ctx.beginPath();
      ctx.moveTo(0, yy);
      ctx.bezierCurveTo(170, yy + 3, 330, yy - 3, 512, yy + 1);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = 'rgba(70,45,22,0.5)';
    ctx.fillRect(0, r * hp, 512, 1.5);
    const joint = (r * 197 + 63) % 512;
    ctx.fillRect(joint, r * hp, 1.5, hp);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repX, repZ);
  t.anisotropy = 8;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Ciel vu par la fenêtre : dégradé bleu vers blanc chaud. */
function textureCiel(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#8ec5e8');
  grad.addColorStop(0.62, '#cfe6f4');
  grad.addColorStop(1, '#f4efe2');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 256);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Panneau de rideau ondulé. */
function rideau(g: THREE.Object3D, mat: THREE.Material, x: number, yTop: number, yBas: number, largeur: number, z: number): void {
  const h = yTop - yBas;
  const geo = new THREE.PlaneGeometry(largeur, h, 28, 1);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const px = pos.getX(i);
    const pli = Math.sin((px / largeur) * Math.PI * 7) * 0.022 + Math.sin((px / largeur) * 13) * 0.008;
    pos.setZ(i, pli);
  }
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(x, (yTop + yBas) / 2, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  g.add(mesh);
}

/**
 * Décor de pièce autour du radiateur : mur avec fenêtre, parquet, plinthes, tapis,
 * rideaux, tableau, plante et table d'appoint. Le mur est à z = -(d/2 + 0.055).
 */
export function construirePiece(g: THREE.Object3D, wRad: number, yHaut: number, d: number, L = 4.8): void {
  const H = 2.72;
  const zMur = -(d / 2 + 0.055);
  const profSol = 4.4;
  const zSol = zMur + profSol / 2;

  const murMat = new THREE.MeshStandardMaterial({ color: 0xd2c7b6, roughness: 0.96 });
  const murCote = new THREE.MeshStandardMaterial({ color: 0xc8bcab, roughness: 0.96 });
  const blancBois = new THREE.MeshStandardMaterial({ color: 0xf6f4ef, roughness: 0.5, metalness: 0.05 });

  // Position de la fenêtre : au-dessus du radiateur, sinon sur le côté droit.
  let winX = 0;
  let winSill = 0;
  let winW = 0;
  let winH = 0;
  let fenetreDessus = false;
  const sillSup = yHaut + 0.28;
  if (sillSup + 0.75 <= H - 0.1) {
    fenetreDessus = true;
    winSill = sillSup;
    winH = Math.min(1.25, H - 0.1 - sillSup);
    winW = Math.min(1.6, Math.max(0.9, wRad + 0.35));
  } else {
    winX = 1.45;
    winSill = 0.95;
    winH = 1.25;
    winW = 0.85;
  }

  // Mur du fond percé de la fenêtre.
  const forme = new THREE.Shape();
  forme.moveTo(-L / 2, 0);
  forme.lineTo(L / 2, 0);
  forme.lineTo(L / 2, H);
  forme.lineTo(-L / 2, H);
  forme.closePath();
  const trou = new THREE.Path();
  trou.moveTo(winX - winW / 2, winSill);
  trou.lineTo(winX + winW / 2, winSill);
  trou.lineTo(winX + winW / 2, winSill + winH);
  trou.lineTo(winX - winW / 2, winSill + winH);
  trou.closePath();
  forme.holes.push(trou);
  const mur = new THREE.Mesh(new THREE.ShapeGeometry(forme), murMat);
  mur.position.z = zMur;
  mur.receiveShadow = true;
  g.add(mur);

  // Ciel derrière la fenêtre.
  const ciel = new THREE.Mesh(new THREE.PlaneGeometry(winW + 1.8, winH + 1.8), new THREE.MeshBasicMaterial({ map: textureCiel() }));
  ciel.position.set(winX, winSill + winH / 2, zMur - 0.9);
  g.add(ciel);

  // Parquet.
  const sol = new THREE.Mesh(
    new THREE.PlaneGeometry(L, profSol),
    new THREE.MeshStandardMaterial({ map: textureParquet(L / 1.6, profSol / 1.4), roughness: 0.58, metalness: 0.02 }),
  );
  sol.rotation.x = -Math.PI / 2;
  sol.position.set(0, 0, zSol);
  sol.receiveShadow = true;
  g.add(sol);

  // Murs latéraux, plafond, plinthes.
  for (const s of [-1, 1]) {
    const lat = new THREE.Mesh(new THREE.PlaneGeometry(profSol, H), murCote);
    lat.rotation.y = s > 0 ? -Math.PI / 2 : Math.PI / 2;
    lat.position.set((s * L) / 2, H / 2, zSol);
    lat.receiveShadow = true;
    g.add(lat);
    boite(g, blancBois, 0.018, 0.11, profSol, s * (L / 2 - 0.009), 0.055, zSol);
  }
  const plafond = new THREE.Mesh(new THREE.PlaneGeometry(L, profSol), new THREE.MeshStandardMaterial({ color: 0xe9e4dc, roughness: 0.95 }));
  plafond.rotation.x = Math.PI / 2;
  plafond.position.set(0, H, zSol);
  g.add(plafond);
  boite(g, blancBois, L, 0.11, 0.018, 0, 0.055, zMur + 0.009);

  // Cadre de fenêtre, vitrage, petits bois et appui.
  const zCadre = zMur - 0.02;
  boite(g, blancBois, winW, 0.06, 0.11, winX, winSill + winH - 0.03, zCadre);
  boite(g, blancBois, winW, 0.06, 0.11, winX, winSill + 0.03, zCadre);
  boite(g, blancBois, 0.06, winH, 0.11, winX - winW / 2 + 0.03, winSill + winH / 2, zCadre);
  boite(g, blancBois, 0.06, winH, 0.11, winX + winW / 2 - 0.03, winSill + winH / 2, zCadre);
  const verre = new THREE.Mesh(
    new THREE.PlaneGeometry(winW - 0.1, winH - 0.1),
    new THREE.MeshStandardMaterial({ color: 0xcfe6f5, roughness: 0.04, metalness: 0.1, transparent: true, opacity: 0.22 }),
  );
  verre.position.set(winX, winSill + winH / 2, zMur - 0.04);
  g.add(verre);
  boite(g, blancBois, 0.028, winH - 0.1, 0.035, winX, winSill + winH / 2, zMur - 0.02);
  boite(g, blancBois, winW - 0.1, 0.028, 0.035, winX, winSill + winH / 2, zMur - 0.02);
  boite(g, blancBois, winW + 0.14, 0.032, 0.15, winX, winSill - 0.005, zMur + 0.035);

  // Rideaux et tringle si la fenêtre est au-dessus du radiateur.
  if (fenetreDessus) {
    const matTissu = new THREE.MeshStandardMaterial({ color: 0xf0e5d2, roughness: 0.95 });
    const yTop = winSill + winH + 0.16;
    const tringle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.011, 0.011, winW + 0.14, 16),
      new THREE.MeshStandardMaterial({ color: 0x9a8a76, roughness: 0.4, metalness: 0.4 }),
    );
    tringle.rotation.z = Math.PI / 2;
    tringle.position.set(winX, yTop, zMur + 0.085);
    g.add(tringle);
    for (const s of [-1, 1]) rideau(g, matTissu, winX + s * (winW / 2 + 0.135), yTop - 0.01, 0.025, 0.32, zMur + 0.09);
  }

  // Tapis devant le radiateur.
  const tapis1 = new THREE.MeshStandardMaterial({ color: 0xcbbda7, roughness: 0.98 });
  const tapis2 = new THREE.MeshStandardMaterial({ color: 0xb7a58b, roughness: 0.98 });
  poser(g, geoPlaque(2.0, 1.3, 0.008, 0.1), tapis1, 0.1, 0.005, zMur + 0.95, -Math.PI / 2, 0, 0);
  poser(g, geoPlaque(1.78, 1.08, 0.01, 0.08), tapis2, 0.1, 0.007, zMur + 0.95, -Math.PI / 2, 0, 0);

  // Tableau décoratif sur le mur.
  const xPic = fenetreDessus ? (winW / 2 + 0.78 <= 2.1 ? winW / 2 + 0.78 : -(winW / 2 + 0.78)) : -(winW / 2 + 0.95);
  if (Math.abs(xPic) + 0.3 < L / 2) {
    poser(g, geoPlaque(0.46, 0.6, 0.03, 0.008), new THREE.MeshStandardMaterial({ color: 0xa9794f, roughness: 0.55, metalness: 0.05 }), xPic, 1.62, zMur + 0.017);
    poser(g, geoPlaque(0.38, 0.52, 0.012, 0.004), new THREE.MeshStandardMaterial({ color: 0xf4efe4, roughness: 0.9 }), xPic, 1.62, zMur + 0.034);
    poser(g, new THREE.CircleGeometry(0.085, 32), new THREE.MeshStandardMaterial({ color: 0xc47a54, roughness: 0.85 }), xPic - 0.04, 1.68, zMur + 0.042);
    poser(g, new THREE.CircleGeometry(0.065, 32), new THREE.MeshStandardMaterial({ color: 0x7f9678, roughness: 0.85 }), xPic + 0.06, 1.55, zMur + 0.042);
  }

  // Plante en pot à gauche.
  const px = -1.55;
  const pz = zMur + 0.42;
  poser(g, new THREE.CylinderGeometry(0.145, 0.11, 0.26, 28), new THREE.MeshStandardMaterial({ color: 0xd8cfc2, roughness: 0.85 }), px, 0.13, pz);
  poser(g, new THREE.CylinderGeometry(0.135, 0.135, 0.02, 24), new THREE.MeshStandardMaterial({ color: 0x4a3628, roughness: 1 }), px, 0.255, pz);
  const tigeMat = new THREE.MeshStandardMaterial({ color: 0x5c6b3f, roughness: 0.85 });
  const feuille = new THREE.SphereGeometry(1, 14, 10);
  const verts = [0x4e7a4c, 0x5c8a55, 0x446b43];
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    const haut = 0.52 + (i % 3) * 0.14;
    const tige = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.007, haut - 0.25, 8), tigeMat);
    tige.position.set(px + Math.cos(a) * 0.03, 0.25 + (haut - 0.25) / 2, pz + Math.sin(a) * 0.03);
    tige.rotation.z = Math.cos(a) * 0.18;
    tige.rotation.x = -Math.sin(a) * 0.18;
    g.add(tige);
    const f = new THREE.Mesh(feuille, new THREE.MeshStandardMaterial({ color: verts[i % 3], roughness: 0.7 }));
    const r = 0.17 + (i % 2) * 0.04;
    f.scale.set(r, 0.012, r * 1.35);
    f.position.set(px + Math.cos(a) * (0.1 + (i % 2) * 0.03), haut, pz + Math.sin(a) * (0.1 + (i % 2) * 0.03));
    f.rotation.y = -a + Math.PI / 2;
    f.rotation.x = 0.35 + (i % 3) * 0.12;
    f.castShadow = true;
    g.add(f);
  }

  // Table d'appoint en bois à droite, avec livres et tasse.
  const tx = 1.48;
  const tz = zMur + 0.52;
  const bois = new THREE.MeshStandardMaterial({ color: 0xc39a6b, roughness: 0.55, metalness: 0.03 });
  for (const [dx, dz] of [[-0.16, -0.14], [0.16, -0.14], [-0.16, 0.14], [0.16, 0.14]] as [number, number][]) {
    poser(g, new THREE.CylinderGeometry(0.017, 0.014, 0.44, 14), bois, tx + dx, 0.22, tz + dz);
  }
  poser(g, new THREE.CylinderGeometry(0.24, 0.24, 0.028, 36), bois, tx, 0.454, tz);
  boite(g, new THREE.MeshStandardMaterial({ color: 0x51687e, roughness: 0.8 }), 0.21, 0.03, 0.15, tx - 0.04, 0.483, tz + 0.02, 0, 0.25, 0);
  boite(g, new THREE.MeshStandardMaterial({ color: 0xb86c4c, roughness: 0.8 }), 0.19, 0.026, 0.135, tx - 0.03, 0.511, tz + 0.02, 0, -0.15, 0);
  const ceram = new THREE.MeshStandardMaterial({ color: 0xf1ece2, roughness: 0.35 });
  poser(g, new THREE.CylinderGeometry(0.036, 0.032, 0.075, 24), ceram, tx + 0.12, 0.506, tz - 0.07);
  poser(g, new THREE.TorusGeometry(0.024, 0.006, 8, 16, Math.PI), ceram, tx + 0.155, 0.506, tz - 0.07, 0, 0, -Math.PI / 2);
}
