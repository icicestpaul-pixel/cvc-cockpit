import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

export type Modele3D =
  | { type: 'varmax'; titre?: string }
  | { type: 'varfree'; titre?: string }
  | { type: 'radiateur'; largeur: number; hauteur: number; profondeur?: number; titre?: string };

type Props = { modele: Modele3D; onClose: () => void };

const MAT = () => ({
  blanc: new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4, metalness: 0.15 }),
  gris: new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.5, metalness: 0.25 }),
  navy: new THREE.MeshStandardMaterial({ color: 0x0f3b78, roughness: 0.35, metalness: 0.2 }),
  sombre: new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6, metalness: 0.2 }),
  acier: new THREE.MeshStandardMaterial({ color: 0xb8c2cc, roughness: 0.3, metalness: 0.8 }),
  ecran: new THREE.MeshStandardMaterial({ color: 0x0b1220, emissive: 0x3b82f6, emissiveIntensity: 0.8, roughness: 0.2 }),
  rouge: new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.5, metalness: 0.1 }),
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
  // Socle et corps d'une chaudière sol.
  box(g, m.sombre, 0.8, 0.08, 0.76, 0, 0.04, 0);
  box(g, m.blanc, 0.76, 1.62, 0.72, 0, 0.89, 0);
  // Façade et bandeau de commande.
  box(g, m.navy, 0.7, 0.5, 0.02, 0, 1.4, 0.365);
  box(g, m.sombre, 0.7, 0.26, 0.03, 0, 0.97, 0.365);
  box(g, m.ecran, 0.2, 0.1, 0.006, 0, 0.97, 0.384);
  box(g, m.gris, 0.7, 0.62, 0.02, 0, 0.48, 0.365);
  box(g, m.sombre, 0.04, 0.14, 0.02, 0.3, 0.64, 0.38);
  // Ventouse en toiture.
  tube(g, m.acier, 0.095, 0.5, 0, 1.95, -0.12);
  tube(g, m.sombre, 0.13, 0.06, 0, 2.21, -0.12);
  // Tuyauteries hydrauliques.
  tube(g, m.acier, 0.03, 0.3, -0.22, 0.1, -0.4);
  tube(g, m.acier, 0.03, 0.3, 0.22, 0.1, -0.4);
  return g;
}

function modeleVarfree(m: ReturnType<typeof MAT>): THREE.Group {
  const g = new THREE.Group();
  // Cadre mural et corps d'une chaudière murale.
  box(g, m.gris, 0.9, 1.3, 0.03, 0, 0.85, -0.2);
  box(g, m.blanc, 0.62, 0.86, 0.36, 0, 0.95, 0);
  box(g, m.navy, 0.56, 0.3, 0.02, 0, 1.14, 0.185);
  box(g, m.sombre, 0.56, 0.18, 0.025, 0, 0.86, 0.185);
  box(g, m.ecran, 0.16, 0.08, 0.006, 0, 0.86, 0.201);
  box(g, m.gris, 0.56, 0.26, 0.015, 0, 0.62, 0.185);
  // Départs hydrauliques sous l'appareil.
  for (const x of [-0.2, -0.07, 0.07, 0.2]) tube(g, m.acier, 0.02, 0.3, x, 0.38, 0);
  tube(g, m.acier, 0.05, 0.22, 0, 0.3, -0.08);
  return g;
}

function modeleRadiateur(m: ReturnType<typeof MAT>, largeur: number, hauteur: number, profondeur: number): THREE.Group {
  const g = new THREE.Group();
  const w = Math.max(0.2, largeur);
  const h = Math.max(0.2, hauteur);
  const d = Math.max(0.05, profondeur);
  const y0 = 0.12;
  // Corps du radiateur.
  box(g, m.blanc, w, h, d, 0, y0 + h / 2, 0);
  // Ailettes verticales sur la face avant.
  const n = Math.max(4, Math.round(w / 0.055));
  for (let i = 0; i < n; i++) {
    const x = -w / 2 + (w / n) * (i + 0.5);
    box(g, m.gris, Math.max(0.012, (w / n) * 0.35), h - 0.06, 0.012, x, y0 + h / 2, d / 2 + 0.006);
  }
  // Grille supérieure.
  box(g, m.gris, w, 0.025, d + 0.012, 0, y0 + h + 0.012, 0);
  // Collecteurs latéraux et bouchons.
  tube(g, m.blanc, 0.035, h, -w / 2 - 0.035, y0 + h / 2, 0);
  tube(g, m.blanc, 0.035, h, w / 2 + 0.035, y0 + h / 2, 0);
  // Pieds.
  box(g, m.gris, 0.03, 0.14, d * 0.7, -w * 0.32, 0.07, 0);
  box(g, m.gris, 0.03, 0.14, d * 0.7, w * 0.32, 0.07, 0);
  // Robinetterie : départ et retour avec molette.
  tube(g, m.acier, 0.014, 0.16, -w * 0.3, y0 + 0.02, -d / 2 - 0.03);
  tube(g, m.acier, 0.014, 0.16, -w * 0.3 + 0.08, y0 + 0.02, -d / 2 - 0.03);
  const molette = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.025, 24), m.rouge);
  molette.rotation.z = Math.PI / 2;
  molette.position.set(-w * 0.3 + 0.05, y0 + 0.02, -d / 2 - 0.06);
  g.add(molette);
  return g;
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

    scene.add(new THREE.HemisphereLight(0xffffff, 0x94a3b8, 1.4));
    const key = new THREE.DirectionalLight(0xffffff, 2.4);
    key.position.set(3, 5, 4);
    scene.add(key);
    const fill = new THREE.DirectionalLight(0xffffff, 0.9);
    fill.position.set(-4, 2, -3);
    scene.add(fill);

    const m = MAT();
    let g: THREE.Group;
    if (modele.type === 'varmax') g = modeleVarmax(m);
    else if (modele.type === 'varfree') g = modeleVarfree(m);
    else g = modeleRadiateur(m, modele.largeur, modele.hauteur, modele.profondeur ?? 0.1);
    scene.add(g);

    // Sol discret.
    const boite = new THREE.Box3().setFromObject(g);
    const sol = new THREE.Mesh(
      new THREE.CircleGeometry(4, 48),
      new THREE.MeshStandardMaterial({ color: 0xdfe7f0, roughness: 0.95 }),
    );
    sol.rotation.x = -Math.PI / 2;
    sol.position.y = boite.min.y;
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
