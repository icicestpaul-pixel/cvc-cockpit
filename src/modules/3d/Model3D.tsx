import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { creerMateriaux } from './base3d';
import { construireRadiateur, Y0, type ModeleRadiateur, type TypeRadiateur } from './radiateurs3d';
import { construirePiece } from './piece3d';
import { construireChaufferies, legendesChaudiere, type OptionsChaudiere } from './chaudieres3d';

export type { TypeRadiateur, OptionsChaudiere };

export type Modele3D =
  | { type: 'varmax'; titre?: string; options?: OptionsChaudiere }
  | { type: 'varfree'; titre?: string; options?: OptionsChaudiere }
  | ModeleRadiateur;

/** Monte la scène (rendu, lumières, caméra, contrôles) dans un conteneur. Retourne la fonction de nettoyage. */
function creerSession(el: HTMLElement, modele: Modele3D, hauteur?: number): () => void {
  const largeur = el.clientWidth || 640;
  const haut = el.clientHeight || hauteur || 420;
  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  } catch {
    el.textContent = 'Affichage 3D indisponible sur cet appareil.';
    return () => {};
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(largeur, haut);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.98;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  el.appendChild(renderer.domElement);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const envSrc = new RoomEnvironment();
  const env = pmrem.fromScene(envSrc, 0.04).texture;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#dfe9f2');
  scene.environment = env;
  scene.environmentIntensity = 0.45;

  const camera = new THREE.PerspectiveCamera(34, largeur / haut, 0.05, 60);
  const racine = new THREE.Group();
  scene.add(racine);
  const m = creerMateriaux();
  const estRadiateur = modele.type === 'radiateur';
  const estChaufferie = modele.type === 'varmax' || modele.type === 'varfree';
  let cible = new THREE.Vector3(0, 0.5, 0);
  let dist = 3;

  if (modele.type === 'radiateur') {
    const w = Math.max(0.18, modele.largeur);
    const h = Math.max(0.18, modele.hauteur);
    const d = Math.max(0.04, modele.profondeur ?? 0.1);
    // Cadrage serré sur le radiateur : environ la moitié de la hauteur de la vue,
    // avec un peu de sol, de mur et de fenêtre autour.
    cible = new THREE.Vector3(0, Math.min(1.45, Math.max(0.55, Y0 + h / 2 + 0.03)), 0);
    const demiV = Math.tan((camera.fov * Math.PI) / 360);
    const dY = (h * 1.45 + 0.5) / (2 * demiV);
    const dX = (w * 1.6 + 0.6) / (2 * demiV * camera.aspect);
    dist = Math.min(4.4, Math.max(1.0, dY, dX));
    // Le mur s'étend au moins jusqu'aux bords de la vue pour ne jamais montrer de vide.
    const largeurVue = 2 * dist * demiV * camera.aspect;
    racine.add(construireRadiateur(modele, m));
    construirePiece(racine, w, Y0 + h, d, Math.max(5.2, largeurVue + 0.8));

    scene.add(new THREE.HemisphereLight(0xffffff, 0xb9a794, 0.7));
    const zMur = -(d / 2 + 0.055);
    const soleil = new THREE.DirectionalLight(0xfff0dc, 2.4);
    soleil.position.set(-0.9, 3.0, zMur - 2.2);
    soleil.target.position.set(0.7, 0.15, 1.3);
    soleil.castShadow = true;
    soleil.shadow.mapSize.set(2048, 2048);
    soleil.shadow.camera.near = 0.2;
    soleil.shadow.camera.far = 12;
    soleil.shadow.camera.left = -3.4;
    soleil.shadow.camera.right = 3.4;
    soleil.shadow.camera.top = 3.4;
    soleil.shadow.camera.bottom = -2.4;
    soleil.shadow.bias = -0.0006;
    soleil.shadow.normalBias = 0.025;
    scene.add(soleil, soleil.target);
    const appoint = new THREE.DirectionalLight(0xfff7ee, 0.8);
    appoint.position.set(2.2, 2.4, 3.4);
    scene.add(appoint);
    const reflet = new THREE.DirectionalLight(0xeaf1ff, 0.45);
    reflet.position.set(-3.0, 1.6, 2.2);
    scene.add(reflet);
  } else {
    // Chaufferie : chaudières (cascade), fumisterie, pack hydraulique et décor.
    const res = construireChaufferies(m, modele.type, modele.options);
    racine.add(res.groupe);
    scene.background = new THREE.Color('#dde3ea');
    scene.environmentIntensity = 0.55;
    scene.add(new THREE.HemisphereLight(0xffffff, 0x8a94a3, 0.75));
    const key = new THREE.DirectionalLight(0xffffff, 2.4);
    key.position.set(3.2, 5.2, 4.2);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.camera.near = 0.5;
    key.shadow.camera.far = 25;
    key.shadow.camera.left = -6;
    key.shadow.camera.right = 6;
    key.shadow.camera.top = 6;
    key.shadow.camera.bottom = -4;
    key.shadow.bias = -0.0004;
    key.shadow.radius = 4;
    scene.add(key);
    const fill = new THREE.DirectionalLight(0xeaf2ff, 0.7);
    fill.position.set(-4.5, 3, 2);
    scene.add(fill);
    const dessus = new THREE.DirectionalLight(0xffffff, 0.55);
    dessus.position.set(0, 6, -2);
    scene.add(dessus);
    // Ombres portées : tous les volumes sauf les plans lumineux (écrans, LED, voyants).
    racine.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      const lumineux = mesh.material instanceof THREE.MeshBasicMaterial;
      mesh.castShadow = !lumineux;
      mesh.receiveShadow = !lumineux;
    });
    const boite3 = new THREE.Box3();
    for (const c of res.cadres) boite3.union(new THREE.Box3().setFromObject(c));
    cible = boite3.getCenter(new THREE.Vector3());
    const taille = boite3.getSize(new THREE.Vector3());
    const rayon = Math.max(taille.x * 0.56, taille.y * 0.55, taille.z * 0.56);
    dist = (rayon / Math.tan((camera.fov * Math.PI) / 360)) * 0.98 + 0.25;
  }

  if (estChaufferie) {
    // Vue trois quarts depuis l'avant du local.
    const az = 0.55;
    const elv = 0.22;
    camera.position.set(
      cible.x + Math.sin(az) * Math.cos(elv) * dist,
      cible.y + Math.sin(elv) * dist,
      cible.z + Math.cos(az) * Math.cos(elv) * dist,
    );
  } else {
    const dir = new THREE.Vector3(0.5, 0.2, 0.84).normalize();
    camera.position.copy(cible).addScaledVector(dir, dist);
  }
  camera.lookAt(cible);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.copy(cible);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.enablePan = false;
  controls.autoRotate = estRadiateur;
  controls.autoRotateSpeed = estRadiateur ? 0.55 : 0;
  controls.minDistance = dist * 0.45;
  controls.maxDistance = dist * 1.9;
  if (estRadiateur) {
    controls.minAzimuthAngle = -1.02;
    controls.maxAzimuthAngle = 1.02;
    controls.minPolarAngle = 0.95;
    controls.maxPolarAngle = 1.5;
  }
  if (estChaufferie) {
    // La caméra reste face au local, sans passer derrière le mur.
    controls.minAzimuthAngle = -1.25;
    controls.maxAzimuthAngle = 1.25;
    controls.minPolarAngle = 0.55;
    controls.maxPolarAngle = 1.52;
  }
  controls.update();

  const ro = new ResizeObserver(() => {
    const nw = el.clientWidth || largeur;
    const nh = el.clientHeight || haut;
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
    racine.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (mesh.geometry) mesh.geometry.dispose();
      const mats = Array.isArray(mesh.material) ? mesh.material : mesh.material ? [mesh.material] : [];
      for (const mat of mats) {
        for (const val of Object.values(mat)) {
          if (val instanceof THREE.Texture) val.dispose();
        }
        mat.dispose();
      }
    });
    env.dispose();
    pmrem.dispose();
    (envSrc as unknown as { dispose?: () => void }).dispose?.();
    renderer.dispose();
    if (renderer.domElement.parentNode === el) el.removeChild(renderer.domElement);
  };
}

/** Conteneur WebGL : la scène est reconstruite quand le modèle change. */
function Canvas3D({ modele, hauteur }: { modele: Modele3D; hauteur?: number }): JSX.Element {
  const mount = useRef<HTMLDivElement | null>(null);
  const cle = JSON.stringify(modele);
  useEffect(() => {
    const el = mount.current;
    if (!el) return;
    const m = JSON.parse(cle) as Modele3D;
    return creerSession(el, m, hauteur);
  }, [cle, hauteur]);
  return <div className="model3d-canvas" style={hauteur ? { height: hauteur } : undefined} ref={mount} />;
}

export function Model3DModal({ modele, onClose }: { modele: Modele3D; onClose: () => void }): JSX.Element {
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
  const chips = modele.type === 'varmax' || modele.type === 'varfree' ? legendesChaudiere(modele.options) : [];

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal modal-3d" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h2>{titre}</h2>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onClose}>
            Fermer
          </button>
        </div>
        {chips.length > 0 && (
          <div className="model3d-legend">
            {chips.map((c) => (
              <span className="model3d-chip" key={c}>
                {c}
              </span>
            ))}
          </div>
        )}
        <Canvas3D modele={modele} />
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
  return (
    <div className="vue3d">
      <Canvas3D modele={modele} hauteur={hauteur} />
      <p className="hint">Glisse pour tourner, molette pour zoomer.</p>
    </div>
  );
}
