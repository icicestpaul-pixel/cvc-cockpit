import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

export type TypeRadiateur = 'panneau' | 'lamella' | 'vert' | 'deco' | 'sdb';

export type Modele3D =
  | { type: 'varmax'; titre?: string }
  | { type: 'varfree'; titre?: string }
  | {
      type: 'radiateur';
      largeur: number;
      hauteur: number;
      profondeur?: number;
      titre?: string;
      /** Forme du radiateur : panneau (Reggane, T6, habillé), lamella (plissé), vert, déco (tubes), sdb (sèche-serviettes). */
      forme?: TypeRadiateur;
      /** Nombre de colonnes / tubes / panneaux pour les formes détaillées. */
      elements?: number;
      /** Type de panneau (10, 11, 21, 22, 33) pour les radiateurs à panneaux. */
      typePanneau?: string;
    };

type Props = { modele: Modele3D; onClose: () => void };

const MAT = () => ({
  blanc: new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4, metalness: 0.15 }),
  gris: new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.5, metalness: 0.25 }),
  navy: new THREE.MeshStandardMaterial({ color: 0x0f3b78, roughness: 0.35, metalness: 0.2 }),
  sombre: new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6, metalness: 0.2 }),
  acier: new THREE.MeshStandardMaterial({ color: 0xb8c2cc, roughness: 0.3, metalness: 0.8 }),
  ecran: new THREE.MeshStandardMaterial({ color: 0x0b1220, emissive: 0x3b82f6, emissiveIntensity: 0.8, roughness: 0.2 }),
  rouge: new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.5, metalness: 0.1 }),
  chrome: new THREE.MeshStandardMaterial({ color: 0xd7dde3, roughness: 0.12, metalness: 1 }),
  ailette: new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.45, metalness: 0.2 }),
});

function box(g: THREE.Group, m: THREE.Material, w: number, h: number, d: number, x: number, y: number, z: number): THREE.Mesh {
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

function modeleVarmax(m: ReturnType<typeof MAT>): THREE.Group {
  const g = new THREE.Group();
  box(g, m.sombre, 0.8, 0.08, 0.76, 0, 0.04, 0);
  box(g, m.blanc, 0.76, 1.62, 0.72, 0, 0.89, 0);
  box(g, m.navy, 0.7, 0.5, 0.02, 0, 1.4, 0.365);
  box(g, m.sombre, 0.7, 0.26, 0.03, 0, 0.97, 0.365);
  box(g, m.ecran, 0.2, 0.1, 0.006, 0, 0.97, 0.384);
  box(g, m.gris, 0.7, 0.62, 0.02, 0, 0.48, 0.365);
  box(g, m.sombre, 0.04, 0.14, 0.02, 0.3, 0.64, 0.38);
  tube(g, m.acier, 0.095, 0.5, 0, 1.95, -0.12);
  tube(g, m.sombre, 0.13, 0.06, 0, 2.21, -0.12);
  tube(g, m.acier, 0.03, 0.3, -0.22, 0.1, -0.4);
  tube(g, m.acier, 0.03, 0.3, 0.22, 0.1, -0.4);
  return g;
}

function modeleVarfree(m: ReturnType<typeof MAT>): THREE.Group {
  const g = new THREE.Group();
  box(g, m.gris, 0.9, 1.3, 0.03, 0, 0.85, -0.2);
  box(g, m.blanc, 0.62, 0.86, 0.36, 0, 0.95, 0);
  box(g, m.navy, 0.56, 0.3, 0.02, 0, 1.14, 0.185);
  box(g, m.sombre, 0.56, 0.18, 0.025, 0, 0.86, 0.185);
  box(g, m.ecran, 0.16, 0.08, 0.006, 0, 0.86, 0.201);
  box(g, m.gris, 0.56, 0.26, 0.015, 0, 0.62, 0.185);
  for (const x of [-0.2, -0.07, 0.07, 0.2]) tube(g, m.acier, 0.02, 0.3, x, 0.38, 0);
  tube(g, m.acier, 0.05, 0.22, 0, 0.3, -0.08);
  return g;
}

/** Ajoute la robinetterie (départ, retour, molette) sur le côté bas d'un radiateur. */
function robinetterie(g: THREE.Group, m: ReturnType<typeof MAT>, x: number, y: number, z: number): void {
  tube(g, m.acier, 0.014, 0.14, x, y, z);
  tube(g, m.acier, 0.014, 0.14, x + 0.05, y, z);
  const molette = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.022, 24), m.rouge);
  molette.rotation.z = Math.PI / 2;
  molette.position.set(x + 0.025, y + 0.01, z - 0.02);
  g.add(molette);
  const tete = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.09, 20), m.acier);
  tete.rotation.z = Math.PI / 2;
  tete.position.set(x - 0.02, y + 0.01, z - 0.02);
  g.add(tete);
}

/** Radiateur à panneaux (Reggane 3010, T6 3010) : façade plane, ailettes verticales, grille du haut. */
function radiateurPanneau(m: ReturnType<typeof MAT>, w: number, h: number, d: number, typePanneau?: string): THREE.Group {
  const g = new THREE.Group();
  const y0 = 0.12;
  const type = typePanneau || '22';
  const nombrePanneaux = Math.max(1, Number(type[0]) === 3 ? 2 : 1);
  // Plaques (panneaux) avec espace d'air entre elles.
  const epPlaque = d * (nombrePanneaux > 1 ? 0.28 : 0.45);
  const positions = nombrePanneaux > 1 ? [-(d * 0.22), d * 0.22] : [0];
  for (const z of positions) box(g, m.blanc, w, h, epPlaque, 0, y0 + h / 2, z);
  // Collecteurs profilés/ondulés sur les côtés avant.
  const nbConvex = Math.max(4, Math.round(w / 0.07));
  for (let i = 0; i < nbConvex; i++) {
    const x = -w / 2 + (w / nbConvex) * (i + 0.5);
    const largeur = Math.max(0.02, (w / nbConvex) * 0.72);
    // Ailettes verticales de la face avant : profil arrondi par une capsule verticale.
    const al = new THREE.Mesh(new THREE.CapsuleGeometry(largeur / 2, h - 0.1, 6, 14), m.ailette);
    al.scale.z = 0.36;
    al.position.set(x, y0 + h / 2, positions[positions.length - 1] + epPlaque / 2 + 0.004);
    g.add(al);
  }
  // Grille de convection en haut.
  box(g, m.gris, w * 0.94, 0.022, d * 0.82, 0, y0 + h + 0.011, 0);
  const nbFentes = Math.max(6, Math.round(w / 0.035));
  for (let i = 1; i < nbFentes; i++) {
    const x = -w / 2 + (w / nbFentes) * i;
    box(g, m.sombre, 0.006, 0.006, d * 0.72, x, y0 + h + 0.024, 0);
  }
  // Flancs et chanfreins arrondis.
  tube(g, m.blanc, 0.022, h, -w / 2 - 0.01, y0 + h / 2, 0);
  tube(g, m.blanc, 0.022, h, w / 2 + 0.01, y0 + h / 2, 0);
  // Pieds.
  box(g, m.gris, 0.025, 0.14, d * 0.55, -w * 0.33, 0.07, 0);
  box(g, m.gris, 0.025, 0.14, d * 0.55, w * 0.33, 0.07, 0);
  // Bouchons latéraux et robinetterie.
  tube(g, m.blanc, 0.028, 0.03, -w / 2 - 0.025, y0 + h * 0.85, 0).rotation.z = Math.PI / 2;
  tube(g, m.blanc, 0.028, 0.03, w / 2 + 0.025, y0 + h * 0.85, 0).rotation.z = Math.PI / 2;
  robinetterie(g, m, -w * 0.34, y0 + 0.02, -d / 2 - 0.02);
  return g;
}

/** Lamella : radiateur plissé en acier, éléments verticaux arrondis, profondeur 65/95/120 mm. */
function radiateurLamella(m: ReturnType<typeof MAT>, w: number, h: number, d: number): THREE.Group {
  const g = new THREE.Group();
  const y0 = 0.12;
  // Nombre d'éléments : longueur hors tout = 30 x N + 4 mm.
  const n = Math.max(4, Math.round((w - 0.004) / 0.03));
  const largeurElem = (w - 0.004) / n;
  // Cadre arrière discret (fond plissé).
  box(g, m.gris, w * 0.97, h * 0.96, d * 0.25, 0, y0 + h / 2, -d * 0.36);
  for (let i = 0; i < n; i++) {
    const x = -w / 2 + 0.002 + largeurElem * (i + 0.5);
    // Chaque élément est une lame verticale plissée vue de face.
    const lame = new THREE.Mesh(new THREE.CapsuleGeometry(largeurElem * 0.44, h - 0.02, 6, 14), m.blanc);
    lame.scale.z = Math.max(0.28, d / (largeurElem * 0.9));
    lame.position.set(x, y0 + h / 2, 0);
    g.add(lame);
    // Creux de pliage entre deux éléments.
    if (i < n - 1) {
      box(g, m.gris, largeurElem * 0.18, h * 0.92, d * 0.35, x + largeurElem / 2, y0 + h / 2, d * 0.16);
    }
  }
  // Collecteur supérieur et inférieur (profilés en acier plié).
  box(g, m.blanc, w, 0.028, d * 0.72, 0, y0 + h + 0.014, -d * 0.05);
  box(g, m.blanc, w, 0.028, d * 0.72, 0, y0 + 0.014, -d * 0.05);
  // Bouchon purgeur en haut à gauche, bouchon plein en bas à droite.
  tube(g, m.acier, 0.014, 0.035, -w / 2 + 0.04, y0 + h + 0.04, 0);
  tube(g, m.acier, 0.014, 0.035, w / 2 - 0.04, y0 + 0.01, 0);
  // Robinetterie latérale 15/21.
  robinetterie(g, m, -w / 2 + 0.02, y0 + 0.03, -d / 2 - 0.02);
  return g;
}

/** Radiateur vertical (Faro, Kos, Vertical VRP) : colonnes verticales et raccordement central entraxe 50. */
function radiateurVertical(m: ReturnType<typeof MAT>, w: number, h: number, d: number): THREE.Group {
  const g = new THREE.Group();
  const y0 = 0.12;
  // Nombre de colonnes : largeur 300 à 750 mm, entraxe environ 45 mm.
  const n = Math.max(3, Math.round(w / 0.052));
  const pas = w / n;
  for (let i = 0; i < n; i++) {
    const x = -w / 2 + pas * (i + 0.5);
    // Colonne ovale : cylindre vertical aplati.
    const col = new THREE.Mesh(new THREE.CapsuleGeometry(pas * 0.36, h - pas * 0.72, 6, 16), m.blanc);
    col.scale.z = Math.max(0.35, d / (pas * 0.9));
    col.position.set(x, y0 + h / 2, 0);
    g.add(col);
    // Espace d'air sombre entre les colonnes.
    if (i < n - 1) box(g, m.sombre, pas * 0.1, h * 0.9, d * 0.3, x + pas / 2, y0 + h / 2, 0);
  }
  // Collecteurs horizontaux haut et bas.
  for (const y of [y0 + h * 0.06, y0 + h * 0.94]) {
    const col = new THREE.Mesh(new THREE.CapsuleGeometry(pas * 0.28, w - pas * 0.56, 6, 16), m.blanc);
    col.rotation.z = Math.PI / 2;
    col.scale.z = 0.7;
    col.position.set(0, y, 0);
    g.add(col);
  }
  // Raccordement central entraxe 50 mm en bas.
  tube(g, m.acier, 0.014, 0.05, -0.025, y0 - 0.01, 0);
  tube(g, m.acier, 0.014, 0.05, 0.025, y0 - 0.01, 0);
  robinetterie(g, m, -0.09, y0 - 0.02, -d / 2);
  return g;
}

/** Chorus Décli’c : radiateur décoratif tubulaire. */
function radiateurDeco(m: ReturnType<typeof MAT>, w: number, h: number, d: number, tubes?: number): THREE.Group {
  const g = new THREE.Group();
  const y0 = 0.12;
  const n = Math.max(4, tubes || Math.round(w / 0.075));
  const pas = w / n;
  for (let i = 0; i < n; i++) {
    const x = -w / 2 + pas * (i + 0.5);
    tube(g, m.blanc, Math.min(pas * 0.22, 0.02), h, x, y0 + h / 2, 0);
  }
  // Tubes horizontaux haut et bas qui relient les tubes verticaux.
  for (const y of [y0 + h * 0.08, y0 + h * 0.92]) {
    const t = new THREE.Mesh(new THREE.CapsuleGeometry(Math.min(pas * 0.18, 0.016), w - 0.02, 6, 16), m.blanc);
    t.rotation.z = Math.PI / 2;
    t.position.set(0, y, 0);
    g.add(t);
  }
  // Fixations murales (barrettes à l'arrière).
  box(g, m.gris, 0.02, h * 0.2, 0.03, -w * 0.3, y0 + h * 0.75, -d / 2 - 0.01);
  box(g, m.gris, 0.02, h * 0.2, 0.03, w * 0.3, y0 + h * 0.75, -d / 2 - 0.01);
  robinetterie(g, m, -w * 0.32, y0 + 0.03, -d / 2 - 0.015);
  return g;
}

/** Sèche-serviettes (Tahiti, Banga, Novella, Chorus Bains…) : échelle de tubes verticaux avec barres horizontales. */
function secheServiette(m: ReturnType<typeof MAT>, w: number, h: number, d: number): THREE.Group {
  const g = new THREE.Group();
  const y0 = 0.12;
  // Montants verticaux (collecteurs).
  tube(g, m.blanc, 0.018, h, -w / 2 + 0.015, y0 + h / 2, 0);
  tube(g, m.blanc, 0.018, h, w / 2 - 0.015, y0 + h / 2, 0);
  // Barres horizontales (environ tous les 8 cm selon la hauteur).
  const nbBarres = Math.max(4, Math.min(28, Math.round(h / 0.09)));
  for (let i = 0; i < nbBarres; i++) {
    const y = y0 + (h / (nbBarres - 1)) * i;
    const barreH = new THREE.Mesh(new THREE.CapsuleGeometry(0.013, Math.max(0.01, w - 0.06), 6, 16), m.blanc);
    barreH.rotation.z = Math.PI / 2;
    barreH.position.set(0, y, 0);
    g.add(barreH);
  }
  // Barres centrales verticales décoratives (selon la largeur).
  if (w >= 0.5) {
    for (const x of [-w * 0.18, w * 0.18]) {
      tube(g, m.blanc, 0.011, h * 0.86, x, y0 + h / 2, 0);
    }
  }
  // Raccordement central entraxe 50 ou latéral selon le modèle : on reste discret.
  tube(g, m.acier, 0.014, 0.06, -0.025, y0 - 0.015, 0);
  tube(g, m.acier, 0.014, 0.06, 0.025, y0 - 0.015, 0);
  const molette = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.02, 24), m.rouge);
  molette.rotation.x = Math.PI / 2;
  molette.position.set(-0.09, y0 + 0.04, d / 2 + 0.02);
  g.add(molette);
  tube(g, m.acier, 0.012, 0.1, -0.09, y0 + 0.04, d / 2);
  return g;
}

function modeleRadiateur(m: ReturnType<typeof MAT>, modele: Extract<Modele3D, { type: 'radiateur' }>): THREE.Group {
  const w = Math.max(0.18, modele.largeur);
  const h = Math.max(0.18, modele.hauteur);
  const d = Math.max(0.05, modele.profondeur ?? 0.1);
  switch (modele.forme) {
    case 'lamella':
      return radiateurLamella(m, w, h, d);
    case 'vert':
      return radiateurVertical(m, w, h, d);
    case 'deco':
      return radiateurDeco(m, w, h, d, modele.elements);
    case 'sdb':
      return secheServiette(m, w, h, d);
    default:
      return radiateurPanneau(m, w, h, d, modele.typePanneau);
  }
}

export function Model3DModal({ modele, onClose }: Props): JSX.Element {
  const mount = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = mount.current;
    if (!el) return;
    const w = el.clientWidth || 640;
    const h = el.clientHeight || 420;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h);
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#eef2f7');

    const camera = new THREE.PerspectiveCamera(38, w / h, 0.01, 100);

    scene.add(new THREE.HemisphereLight(0xffffff, 0x94a3b8, 1.45));
    const key = new THREE.DirectionalLight(0xffffff, 2.5);
    key.position.set(3, 5, 4);
    scene.add(key);
    const fill = new THREE.DirectionalLight(0xffffff, 0.9);
    fill.position.set(-4, 2, -3);
    scene.add(fill);
    const dessus = new THREE.DirectionalLight(0xffffff, 0.8);
    dessus.position.set(0, 6, -2);
    scene.add(dessus);

    const m = MAT();
    let g: THREE.Group;
    if (modele.type === 'varmax') g = modeleVarmax(m);
    else if (modele.type === 'varfree') g = modeleVarfree(m);
    else g = modeleRadiateur(m, modele);
    scene.add(g);

    // Sol discret et ombre douce.
    const boite = new THREE.Box3().setFromObject(g);
    const sol = new THREE.Mesh(
      new THREE.CircleGeometry(4, 48),
      new THREE.MeshStandardMaterial({ color: 0xdfe7f0, roughness: 0.95 }),
    );
    sol.rotation.x = -Math.PI / 2;
    sol.position.y = boite.min.y - 0.001;
    scene.add(sol);

    const centre = boite.getCenter(new THREE.Vector3());
    const taille = boite.getSize(new THREE.Vector3());
    const rayon = Math.max(taille.x, taille.y, taille.z) * 0.5;
    const dist = (rayon / Math.tan((camera.fov * Math.PI) / 360)) * 1.7 + 0.15;

    camera.position.set(centre.x + dist * 0.7, centre.y + dist * 0.35, centre.z + dist * 0.85);
    camera.lookAt(centre);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.copy(centre);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.autoRotate = true;
    controls.autoRotateSpeed = 1.4;
    controls.minDistance = dist * 0.35;
    controls.maxDistance = dist * 1.8;
    controls.update();

    const ro = new ResizeObserver(() => {
      const nw = el.clientWidth || w;
      const nh = el.clientHeight || h;
      renderer.setSize(nw, nh);
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
    });
    ro.observe(el);

    let raf = 0;
    const tick = (): void => {
      controls.update();
      renderer.render(scene, camera);
      raf = requestAnimationFrame(tick);
    };
    tick();

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      controls.dispose();
      g.traverse((o) => {
        const mesh = o as THREE.Mesh;
        if (mesh.geometry) mesh.geometry.dispose();
        const mat = mesh.material as THREE.Material | THREE.Material[] | undefined;
        if (Array.isArray(mat)) mat.forEach((x) => x.dispose());
        else if (mat) mat.dispose();
      });
      renderer.dispose();
      if (renderer.domElement.parentNode === el) el.removeChild(renderer.domElement);
    };
  }, [modele]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const titre =
    modele.titre ??
    (modele.type === 'varmax'
      ? 'Varmax 2 — chaudière sol'
      : modele.type === 'varfree'
        ? 'Varfree Evo — chaudière murale'
        : 'Radiateur Finimetal');

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal modal-3d" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h2>{titre}</h2>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onClose}>
            Fermer
          </button>
        </div>
        <div className="model3d-canvas" ref={mount} />
        <p className="hint">Glisse pour tourner, molette pour zoomer.</p>
      </div>
    </div>
  );
}

export function Bouton3D({
  modele,
  label = 'Vue 3D',
  className = 'btn btn-ghost btn-sm',
}: {
  modele: Modele3D;
  label?: string;
  className?: string;
}): JSX.Element {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        className={className}
        onClick={(e) => {
          e.stopPropagation();
          setOpen(true);
        }}
        onKeyDown={(e) => e.stopPropagation()}
      >
        {label}
      </button>
      {open && <Model3DModal modele={modele} onClose={() => setOpen(false)} />}
    </>
  );
}

/** Visionneuse 3D intégrée dans le configurateur : se met à jour dès que le modèle change. */
export function Vue3D({
  modele,
  hauteur = 300,
}: {
  modele: Modele3D;
  hauteur?: number;
}): JSX.Element {
  const mount = useRef<HTMLDivElement | null>(null);
  const [echec, setEchec] = useState(false);

  useEffect(() => {
    const el = mount.current;
    if (!el) return;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      setEchec(true);
      return;
    }
    setEchec(false);
    const w = el.clientWidth || 480;
    const h = el.clientHeight || hauteur;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h);
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#eef2f7');
    const camera = new THREE.PerspectiveCamera(38, w / h, 0.01, 100);
    scene.add(new THREE.HemisphereLight(0xffffff, 0x94a3b8, 1.45));
    const key = new THREE.DirectionalLight(0xffffff, 2.5);
    key.position.set(3, 5, 4);
    scene.add(key);
    const fill = new THREE.DirectionalLight(0xffffff, 0.9);
    fill.position.set(-4, 2, -3);
    scene.add(fill);

    const m = MAT();
    let g: THREE.Group;
    if (modele.type === 'varmax') g = modeleVarmax(m);
    else if (modele.type === 'varfree') g = modeleVarfree(m);
    else g = modeleRadiateur(m, modele);
    scene.add(g);

    const boite = new THREE.Box3().setFromObject(g);
    const sol = new THREE.Mesh(
      new THREE.CircleGeometry(4, 48),
      new THREE.MeshStandardMaterial({ color: 0xdfe7f0, roughness: 0.95 }),
    );
    sol.rotation.x = -Math.PI / 2;
    sol.position.y = boite.min.y - 0.001;
    scene.add(sol);

    const centre = boite.getCenter(new THREE.Vector3());
    const taille = boite.getSize(new THREE.Vector3());
    const rayon = Math.max(taille.x, taille.y, taille.z) * 0.5;
    const dist = (rayon / Math.tan((camera.fov * Math.PI) / 360)) * 1.65 + 0.12;
    camera.position.set(centre.x + dist * 0.7, centre.y + dist * 0.35, centre.z + dist * 0.85);
    camera.lookAt(centre);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.copy(centre);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.autoRotate = true;
    controls.autoRotateSpeed = 1.2;
    controls.minDistance = dist * 0.35;
    controls.maxDistance = dist * 1.8;
    controls.update();

    const ro = new ResizeObserver(() => {
      const nw = el.clientWidth || w;
      const nh = el.clientHeight || h;
      renderer.setSize(nw, nh);
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
    });
    ro.observe(el);

    let raf = 0;
    const tick = (): void => {
      controls.update();
      renderer.render(scene, camera);
      raf = requestAnimationFrame(tick);
    };
    tick();

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      controls.dispose();
      g.traverse((o) => {
        const mesh = o as THREE.Mesh;
        if (mesh.geometry) mesh.geometry.dispose();
        const mat = mesh.material as THREE.Material | THREE.Material[] | undefined;
        if (Array.isArray(mat)) mat.forEach((x) => x.dispose());
        else if (mat) mat.dispose();
      });
      renderer.dispose();
      if (renderer.domElement.parentNode === el) el.removeChild(renderer.domElement);
    };
  }, [modele, hauteur]);

  return (
    <div className="vue3d">
      <div className="model3d-canvas" style={{ height: hauteur }} ref={mount} />
      {echec ? (
        <p className="hint">Affichage 3D indisponible sur cet appareil.</p>
      ) : (
        <p className="hint">Glisse pour tourner, molette pour zoomer.</p>
      )}
    </div>
  );
}
