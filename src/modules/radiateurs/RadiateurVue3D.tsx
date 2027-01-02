import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { CAMERAS, construireRadiateur3D, creerDecor, type Foyer, type Params3D, type VueCamera } from './radiateur3d';

type Props = {
  params: Params3D;
  /** Vue demandée : cliquer deux fois le même bouton renvoie la caméra grâce à n. */
  vue: { v: VueCamera; n: number };
  onErreur?: (message: string) => void;
};

type Etat = {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  groupe: THREE.Group;
  camera: THREE.PerspectiveCamera;
  a: number; b: number; r: number;
  L: number; H: number; y: number; rob: boolean; foyer?: Foyer; cible: boolean;
  w: number; hp: number;
};

/** Aperçu 3D d'un radiateur : mur, parquet, cotes, robinetterie et fixations. */
export default function RadiateurVue3D({ params, vue, onErreur }: Props): JSX.Element {
  const canvas = useRef<HTMLCanvasElement>(null);
  const etat = useRef<Etat | null>(null);
  const paramsRef = useRef(params);
  paramsRef.current = params;

  const dessiner = (): void => {
    const t = etat.current;
    if (!t) return;
    const w = t.renderer.domElement.clientWidth, h = t.renderer.domElement.clientHeight;
    if (w < 20 || h < 20) return;
    if (t.w !== w || t.hp !== h) {
      t.w = w;
      t.hp = h;
      t.renderer.setSize(w, h, false);
      t.camera.aspect = w / h;
      t.camera.updateProjectionMatrix();
    }
    const demi = Math.tan((16 * Math.PI) / 180);
    const f = t.cible ? t.foyer : undefined;
    // Gros plan sur les robinets : les étiquettes de cotes cacheraient les pièces.
    for (const o of t.groupe.children) if (o.userData.cote) o.visible = !f;
    const R = f ? f.taille / 2 / demi / Math.min(1, t.camera.aspect) * (t.r / CAMERAS.ROB.r) : (Math.max((t.H + 0.42) / 2 / demi, ((t.rob ? 0 : t.L) + 0.5) / 2 / demi / t.camera.aspect) + 0.25) * t.r;
    const cx = f ? f.x : t.rob ? -t.L / 2 : 0;
    const cy = f ? f.y : t.y + t.H * 0.46;
    t.camera.position.set(
      cx + R * Math.sin(t.b) * Math.sin(t.a),
      Math.max(0.05, cy + R * Math.cos(t.b)),
      0.08 + R * Math.sin(t.b) * Math.cos(t.a),
    );
    t.camera.lookAt(cx, cy, 0.08);
    t.renderer.render(t.scene, t.camera);
  };

  useEffect(() => {
    const cv = canvas.current;
    if (!cv) return;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, preserveDrawingBuffer: true });
    } catch (e) {
      onErreur?.(e instanceof Error ? e.message : String(e));
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b1322);
    scene.add(new THREE.HemisphereLight(0xffffff, 0x5b6472, 0.95));
    const cle = new THREE.DirectionalLight(0xfff6e8, 2.3);
    cle.position.set(-2.4, 3.2, 2.6);
    cle.castShadow = true;
    cle.shadow.mapSize.set(2048, 2048);
    Object.assign(cle.shadow.camera, { left: -2.4, right: 2.4, top: 2.4, bottom: -1.6, near: 0.1, far: 12 });
    cle.shadow.bias = -0.0006;
    cle.shadow.normalBias = 0.004;
    scene.add(cle);
    const dos = new THREE.DirectionalLight(0xdbeafe, 1.1);
    dos.position.set(1.5, 2, -3);
    scene.add(dos);
    scene.add(creerDecor());
    const groupe = new THREE.Group();
    scene.add(groupe);
    const camera = new THREE.PerspectiveCamera(32, 1, 0.05, 40);
    const t: Etat = { renderer, scene, groupe, camera, a: CAMERAS.FACE.a, b: CAMERAS.FACE.b, r: CAMERAS.FACE.r, L: 1, H: 0.6, y: 0.4, rob: false, cible: false, w: 0, hp: 0 };
    etat.current = t;
    const dimensions = construireRadiateur3D(groupe, paramsRef.current);
    Object.assign(t, dimensions, { y: dimensions.y0 });
    dessiner();

    const lisible = { w: 0, h: 0 };
    const ro = new ResizeObserver(() => {
      const w = cv.clientWidth, h = cv.clientHeight;
      if (w !== lisible.w || h !== lisible.h) {
        lisible.w = w;
        lisible.h = h;
        dessiner();
      }
    });
    ro.observe(cv);

    let dernier: [number, number] | null = null;
    const bas = (e: PointerEvent): void => {
      dernier = [e.clientX, e.clientY];
      cv.setPointerCapture(e.pointerId);
    };
    const fin = (): void => { dernier = null; };
    const bouge = (e: PointerEvent): void => {
      if (!dernier || !etat.current) return;
      const s = etat.current;
      s.a -= (e.clientX - dernier[0]) * 0.01;
      s.b = Math.max(0.35, Math.min(1.53, s.b - (e.clientY - dernier[1]) * 0.01));
      dernier = [e.clientX, e.clientY];
      dessiner();
    };
    const molette = (e: WheelEvent): void => {
      e.preventDefault();
      if (!etat.current) return;
      etat.current.r = Math.max(0.35, Math.min(2, etat.current.r + e.deltaY * 0.0008));
      dessiner();
    };
    cv.style.touchAction = 'none';
    cv.addEventListener('pointerdown', bas);
    cv.addEventListener('pointerup', fin);
    cv.addEventListener('pointercancel', fin);
    cv.addEventListener('pointermove', bouge);
    cv.addEventListener('wheel', molette, { passive: false });

    return () => {
      ro.disconnect();
      cv.removeEventListener('pointerdown', bas);
      cv.removeEventListener('pointerup', fin);
      cv.removeEventListener('pointercancel', fin);
      cv.removeEventListener('pointermove', bouge);
      cv.removeEventListener('wheel', molette);
      etat.current = null;
      scene.traverse((o) => {
        const m = o as THREE.Mesh;
        if (m.geometry) m.geometry.dispose();
        const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
        for (const mat of mats) {
          const mm = mat as THREE.MeshStandardMaterial;
          if (mm.map) mm.map.dispose();
          mat.dispose();
        }
      });
      renderer.dispose();
    };
  }, []);

  const cle = JSON.stringify(params);
  useEffect(() => {
    const t = etat.current;
    if (!t) return;
    const d = construireRadiateur3D(t.groupe, paramsRef.current);
    Object.assign(t, d, { y: d.y0 });
    dessiner();
  }, [cle]);

  useEffect(() => {
    const t = etat.current;
    if (!t) return;
    const c = CAMERAS[vue.v];
    t.a = c.a;
    t.b = c.b;
    t.r = c.r;
    t.cible = vue.v === 'ROB' && Boolean(t.foyer);
    if (t.cible && t.foyer) t.a = t.foyer.a;
    dessiner();
  }, [vue.v, vue.n]);

  return (
    <div className="radx-canvas-wrap">
      <canvas ref={canvas} className="radx-canvas" aria-label="Aperçu 3D du radiateur" />
    </div>
  );
}
