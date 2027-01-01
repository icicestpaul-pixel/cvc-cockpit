import * as THREE from 'three';

/** Matériaux partagés des scènes 3D (ATLANTIC et FINIMETAL). */
export function creerMateriaux() {
  return {
    /** Blanc trafic RAL 9016, finition poudre époxy-polyester satinée. */
    blanc: new THREE.MeshStandardMaterial({ color: 0xf4f5f2, roughness: 0.34, metalness: 0.16 }),
    gris: new THREE.MeshStandardMaterial({ color: 0xc4ccd4, roughness: 0.45, metalness: 0.35 }),
    grisClair: new THREE.MeshStandardMaterial({ color: 0xdfe4e8, roughness: 0.5, metalness: 0.25 }),
    navy: new THREE.MeshStandardMaterial({ color: 0x0f3b78, roughness: 0.35, metalness: 0.2 }),
    sombre: new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6, metalness: 0.2 }),
    sombreDoux: new THREE.MeshStandardMaterial({ color: 0x8a949e, roughness: 0.7, metalness: 0.1 }),
    ombre: new THREE.MeshStandardMaterial({ color: 0xcfd5da, roughness: 0.65, metalness: 0.15 }),
    acier: new THREE.MeshStandardMaterial({ color: 0xb8c2cc, roughness: 0.3, metalness: 0.8 }),
    ecran: new THREE.MeshStandardMaterial({ color: 0x0b1220, emissive: 0x3b82f6, emissiveIntensity: 0.8, roughness: 0.2 }),
    rouge: new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.45, metalness: 0.1 }),
    chrome: new THREE.MeshStandardMaterial({ color: 0xd7dde3, roughness: 0.1, metalness: 1 }),
    ailette: new THREE.MeshStandardMaterial({ color: 0xdfe4e8, roughness: 0.5, metalness: 0.2 }),
  };
}

export type Mat = ReturnType<typeof creerMateriaux>;

/** Contour rectangulaire aux angles arrondis, centré. */
export function formeArrondie(w: number, h: number, r: number): THREE.Shape {
  const rr = Math.max(0.0005, Math.min(r, w / 2 - 0.0005, h / 2 - 0.0005));
  const s = new THREE.Shape();
  const x = -w / 2;
  const y = -h / 2;
  s.moveTo(x + rr, y);
  s.lineTo(x + w - rr, y);
  s.quadraticCurveTo(x + w, y, x + w, y + rr);
  s.lineTo(x + w, y + h - rr);
  s.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
  s.lineTo(x + rr, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - rr);
  s.lineTo(x, y + rr);
  s.quadraticCurveTo(x, y, x + rr, y);
  return s;
}

/** Plaque arrondie (w × h) extrudée sur une épaisseur ep, centrée en z. */
export function geoPlaque(w: number, h: number, ep: number, r: number): THREE.ExtrudeGeometry {
  const geo = new THREE.ExtrudeGeometry(formeArrondie(w, h, r), {
    depth: ep,
    bevelEnabled: true,
    bevelThickness: 0.0012,
    bevelSize: 0.0012,
    bevelSegments: 2,
    curveSegments: 6,
  });
  geo.translate(0, 0, -ep / 2);
  return geo;
}

export function poser(
  g: THREE.Object3D,
  geo: THREE.BufferGeometry,
  mat: THREE.Material,
  x: number,
  y: number,
  z: number,
  rx = 0,
  ry = 0,
  rz = 0,
): THREE.Mesh {
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(x, y, z);
  mesh.rotation.set(rx, ry, rz);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  g.add(mesh);
  return mesh;
}

export function boite(
  g: THREE.Object3D,
  mat: THREE.Material,
  w: number,
  h: number,
  d: number,
  x: number,
  y: number,
  z: number,
  rx = 0,
  ry = 0,
  rz = 0,
): THREE.Mesh {
  return poser(g, new THREE.BoxGeometry(w, h, d), mat, x, y, z, rx, ry, rz);
}

/*** Cylindre d'axe Y par défaut ; rx = PI/2 le couche sur Z, rz = PI/2 sur X. */
export function cylindre(
  g: THREE.Object3D,
  mat: THREE.Material,
  r: number,
  h: number,
  x: number,
  y: number,
  z: number,
  rx = 0,
  rz = 0,
  seg = 24,
): THREE.Mesh {
  return poser(g, new THREE.CylinderGeometry(r, r, h, seg), mat, x, y, z, rx, 0, rz);
}

/** Tête thermostatique blanche sur corps de robinet chrome, dirigée vers +Z puis tournée. */
export function teteThermostatique(
  g: THREE.Object3D,
  m: Mat,
  x: number,
  y: number,
  z: number,
  dir: 'x' | 'z',
  signe: number,
): void {
  const grp = new THREE.Group();
  grp.position.set(x, y, z);
  if (dir === 'x') grp.rotation.y = (Math.PI / 2) * signe;
  else if (signe < 0) grp.rotation.y = Math.PI;
  const ajouter = (geo: THREE.BufferGeometry, mat: THREE.Material, lx: number, ly: number, lz: number, rx = 0): void => {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(lx, ly, lz);
    mesh.rotation.x = rx;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    grp.add(mesh);
  };
  // Écrou union côté radiateur (6 pans).
  ajouter(new THREE.CylinderGeometry(0.019, 0.019, 0.018, 6), m.chrome, 0, 0, 0.009, Math.PI / 2);
  // Corps chromé du robinet.
  ajouter(new THREE.CylinderGeometry(0.016, 0.016, 0.045, 20), m.chrome, 0, 0, 0.04, Math.PI / 2);
  // Collerette.
  ajouter(new THREE.CylinderGeometry(0.021, 0.021, 0.008, 24), m.chrome, 0, 0, 0.064, Math.PI / 2);
  // Tête thermostatique blanche.
  ajouter(new THREE.CapsuleGeometry(0.027, 0.03, 8, 20), m.blanc, 0, 0, 0.108, Math.PI / 2);
  // Bague crantée grise.
  ajouter(new THREE.TorusGeometry(0.0275, 0.0035, 8, 26), m.gris, 0, 0, 0.088);
  // Repère de température rouge.
  ajouter(new THREE.CylinderGeometry(0.006, 0.006, 0.004, 16), m.rouge, 0, 0.017, 0.1, Math.PI / 2);
  g.add(grp);
}

/** Robinet de retour (lockshield) chrome à bouchon blanc. */
export function retourRobinet(
  g: THREE.Object3D,
  m: Mat,
  x: number,
  y: number,
  z: number,
  dir: 'x' | 'z',
  signe: number,
): void {
  const grp = new THREE.Group();
  grp.position.set(x, y, z);
  if (dir === 'x') grp.rotation.y = (Math.PI / 2) * signe;
  else if (signe < 0) grp.rotation.y = Math.PI;
  const ajouter = (geo: THREE.BufferGeometry, mat: THREE.Material, lx: number, ly: number, lz: number, rx = 0): void => {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(lx, ly, lz);
    mesh.rotation.x = rx;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    grp.add(mesh);
  };
  ajouter(new THREE.CylinderGeometry(0.018, 0.018, 0.016, 6), m.chrome, 0, 0, 0.008, Math.PI / 2);
  ajouter(new THREE.CylinderGeometry(0.013, 0.013, 0.03, 20), m.chrome, 0, 0, 0.034, Math.PI / 2);
  ajouter(new THREE.TorusGeometry(0.0155, 0.0025, 8, 22), m.gris, 0, 0, 0.045);
  ajouter(new THREE.CapsuleGeometry(0.015, 0.018, 6, 18), m.blanc, 0, 0, 0.058, Math.PI / 2);
  g.add(grp);
}

/** Tube de départ chrome vertical avec rosace au sol. */
export function tuyau(g: THREE.Object3D, m: Mat, x: number, z: number, yHaut: number): void {
  const h = Math.max(0.02, yHaut - 0.006);
  cylindre(g, m.chrome, 0.008, h, x, 0.006 + h / 2, z);
  cylindre(g, m.chrome, 0.022, 0.009, x, 0.0045, z);
}

/** Départ et retour sous le radiateur, raccordement central entraxe 50 mm. */
export function robinetsCentraux(g: THREE.Object3D, m: Mat, y: number, ecart: number, z: number): void {
  teteThermostatique(g, m, ecart, y, z, 'z', 1);
  retourRobinet(g, m, -ecart, y, z, 'z', 1);
  tuyau(g, m, ecart, z, y - 0.01);
  tuyau(g, m, -ecart, z, y - 0.01);
}

/** Départs latéraux aux deux extrémités basses du radiateur. */
export function robinetsLateraux(g: THREE.Object3D, m: Mat, w: number, y: number): void {
  const xT = w / 2 + 0.012;
  const xR = -(w / 2 + 0.012);
  teteThermostatique(g, m, xT, y, 0, 'x', 1);
  retourRobinet(g, m, xR, y, 0, 'x', -1);
  cylindre(g, m.chrome, 0.011, 0.026, xT + 0.002, y, 0, 0, Math.PI / 2);
  cylindre(g, m.chrome, 0.011, 0.026, xR - 0.002, y, 0, 0, Math.PI / 2);
  tuyau(g, m, xT + 0.042, 0, y - 0.008);
  tuyau(g, m, xR - 0.042, 0, y - 0.008);
}

/** Tube horizontal cintré (sèche-serviettes), arrondi vers l'avant. */
export function tubeCourbe(g: THREE.Object3D, mat: THREE.Material, x1: number, x2: number, y: number, avancee: number, r: number): void {
  const courbe = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(x1, y, 0),
    new THREE.Vector3((x1 + x2) / 2, y, avancee * 2),
    new THREE.Vector3(x2, y, 0),
  );
  const mesh = new THREE.Mesh(new THREE.TubeGeometry(courbe, 24, r, 12, false), mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  g.add(mesh);
  for (const x of [x1, x2]) {
    const b = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), mat);
    b.position.set(x, y, 0);
    g.add(b);
  }
}
