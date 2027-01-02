import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { construireVanne3D, type Ancre, type Montage3D, type Params3D } from './vanne3dModel';
import './vannes3d.css';

export type Etiquette3D = { ancre: Ancre; code: string; texte: string };
type Props = { params: Params3D; etiquettes: Etiquette3D[] };

type Etat = {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  m: Montage3D | null;
  p: number; lecture: boolean;
  o: number; oVoulu: number;
  az: number; el: number; zoom: number;
  coupe: boolean; coupeK: number;
  touche: boolean; temps: number; w: number; h: number;
};

const calme = (): boolean => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
const DUREE = 5.2;

/** Montage animé de l'équipement : vue éclatée, serrage, ouverture, passage de l'eau. */
export default function Vanne3D({ params, etiquettes }: Props): JSX.Element {
  const canvas = useRef<HTMLCanvasElement>(null);
  const calque = useRef<HTMLDivElement>(null);
  const curseur = useRef<HTMLInputElement>(null);
  const etat = useRef<Etat | null>(null);
  const etiq = useRef(etiquettes);
  etiq.current = etiquettes;
  const [erreur, setErreur] = useState(false);
  const [ouvert, setOuvert] = useState(true);
  const [coupe, setCoupe] = useState(false);
  const mobile = params.forme !== 'filtre' && params.forme !== 'manchette';
  const auto = params.forme === 'clapet' || params.forme === 'double' || params.forme === 'simple';
  const montable = params.kit || params.montage === 'THREADED';

  useEffect(() => {
    const cv = canvas.current;
    if (!cv) return;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: 'high-performance' });
    } catch {
      setErreur(true);
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.localClippingEnabled = true;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const piece = new RoomEnvironment();
    const env = pmrem.fromScene(piece, 0.03);
    piece.dispose();
    pmrem.dispose();
    scene.environment = env.texture;
    scene.environmentIntensity = 0.75;
    const cle = new THREE.DirectionalLight(0xfff3e0, 2.4);
    cle.position.set(-1.8, 3, 2.6);
    cle.castShadow = true;
    cle.shadow.mapSize.set(1024, 1024);
    Object.assign(cle.shadow.camera, { left: -2.2, right: 2.2, top: 1.8, bottom: -1.8, near: 0.5, far: 9 });
    cle.shadow.bias = -0.0008;
    cle.shadow.normalBias = 0.01;
    scene.add(cle);
    const contre = new THREE.DirectionalLight(0x6fb6ff, 2);
    contre.position.set(2.5, 1.2, -3);
    scene.add(contre);
    const sol = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), new THREE.ShadowMaterial({ opacity: 0.38 }));
    sol.rotation.x = -Math.PI / 2;
    sol.receiveShadow = true;
    sol.name = 'sol';
    scene.add(sol);

    const s: Etat = {
      renderer, scene, camera: new THREE.PerspectiveCamera(28, 1, 0.1, 60), m: null,
      p: calme() ? 1 : 0, lecture: !calme(), o: calme() ? 1 : 0, oVoulu: 1, az: 0.62, el: 0.3, zoom: 1,
      coupe: false, coupeK: 0, touche: false, temps: 0, w: 0, h: 0,
    };
    etat.current = s;

    // ---------- Étiquettes : rangées en haut et en bas, sans chevauchement ----------
    const v = new THREE.Vector3();
    const placerEtiquettes = (): void => {
      const c = calque.current;
      if (!c || !s.m) return;
      const lignes = c.querySelectorAll('line');
      const points = c.querySelectorAll('circle');
      const boites = [...c.querySelectorAll<HTMLElement>('.v3d-etiquette')].map((el, i) => {
        const a = s.m?.ancres[etiq.current[i]?.ancre];
        if (!a) return null;
        v.copy(a).project(s.camera);
        return { el, i, x: ((v.x + 1) / 2) * s.w, y: ((1 - v.y) / 2) * s.h, w: el.offsetWidth, h: el.offsetHeight };
      }).filter((b): b is NonNullable<typeof b> => b !== null);
      const haut = boites.filter((b) => etiq.current[b.i].ancre === 'vanne' || etiq.current[b.i].ancre === 'bride');
      for (const [rang, estHaut] of [[haut, true], [boites.filter((b) => !haut.includes(b)), false]] as const) {
        rang.sort((a, b) => a.x - b.x);
        const total = rang.reduce((n, b) => n + b.w + 6, -6);
        const serre = total > s.w - 16;
        let bord = 8;
        rang.forEach((b, k) => {
          const x = serre ? (k % 2 ? s.w - 8 - b.w : 8) : Math.min(Math.max(b.x - b.w / 2, bord), s.w - 8 - rang.slice(k).reduce((n, z) => n + z.w + 6, -6));
          bord = x + b.w + 6;
          const etage = serre ? Math.floor(k / 2) : 0;
          const y = estHaut ? 8 + etage * (b.h + 6) : s.h - 8 - b.h - etage * (b.h + 6);
          b.el.style.transform = `translate(${x}px, ${y}px)`;
          const l = lignes[b.i];
          l?.setAttribute('x1', String(x + b.w / 2));
          l?.setAttribute('y1', String(estHaut ? y + b.h : y));
          l?.setAttribute('x2', String(b.x));
          l?.setAttribute('y2', String(b.y));
          points[b.i]?.setAttribute('cx', String(b.x));
          points[b.i]?.setAttribute('cy', String(b.y));
        });
      }
    };

    const dessiner = (): void => {
      const m = s.m;
      if (!m) return;
      const w = cv.clientWidth;
      const h = cv.clientHeight;
      if (w < 20 || h < 20) return;
      if (w !== s.w || h !== s.h) {
        s.w = w;
        s.h = h;
        renderer.setSize(w, h, false);
        s.camera.aspect = w / h;
        s.camera.updateProjectionMatrix();
      }
      m.poser(s.p, s.o, s.temps);
      // Cadrage : large en vue éclatée, serré une fois monté ; place gardée pour les étiquettes.
      const az = s.az * (1 - s.coupeK) + 0.3 * s.coupeK;
      const tan = Math.tan((s.camera.fov * Math.PI) / 360);
      const H = m.haut + m.bas;
      const demiL = m.demiLargeur(s.p) * Math.abs(Math.cos(az)) + 0.5 * Math.abs(Math.sin(az)) + 0.06;
      const utile = Math.max(0.5, 1 - 108 / h);
      const d = Math.max(demiL / tan / s.camera.aspect, (H / 2 + 0.05) / tan / utile) * s.zoom + 0.55;
      const cy = (m.haut - m.bas) / 2;
      s.camera.position.set(d * Math.sin(az) * Math.cos(s.el), cy + d * Math.sin(s.el), d * Math.cos(az) * Math.cos(s.el));
      s.camera.lookAt(0, cy, 0);
      sol.position.y = -m.bas - 0.02;
      renderer.render(scene, s.camera);
      placerEtiquettes();
    };

    let image = 0;
    let avant = 0;
    let enVue = false;
    const boucle = (ms: number): void => {
      image = requestAnimationFrame(boucle);
      const dt = Math.min(0.05, (ms - avant) / 1000);
      avant = ms;
      s.temps += dt;
      if (s.lecture) {
        s.p = Math.min(1, s.p + dt / DUREE);
        if (s.p >= 1) s.lecture = false;
        if (curseur.current) curseur.current.value = String(Math.round(s.p * 100));
      }
      const cible = s.p >= 1 ? s.oVoulu : 0;
      s.o += Math.sign(cible - s.o) * Math.min(Math.abs(cible - s.o), dt / 1.3);
      s.coupeK += ((s.coupe ? 1 : 0) - s.coupeK) * Math.min(1, dt * 4);
      if (!s.touche && !calme()) s.az = 0.62 + Math.sin(s.temps * 0.28) * 0.3;
      dessiner();
    };
    const animer = (): void => {
      cancelAnimationFrame(image);
      image = 0;
      if (enVue && !document.hidden) { avant = performance.now(); image = requestAnimationFrame(boucle); }
    };
    const io = new IntersectionObserver(([e]) => { enVue = e.isIntersecting; animer(); }, { threshold: 0.05 });
    io.observe(cv);
    document.addEventListener('visibilitychange', animer);

    const doigts = new Map<number, [number, number]>();
    let ecart = 0;
    const bas = (e: PointerEvent): void => { doigts.set(e.pointerId, [e.clientX, e.clientY]); ecart = 0; cv.setPointerCapture(e.pointerId); };
    const fin = (e: PointerEvent): void => { doigts.delete(e.pointerId); ecart = 0; };
    const bouge = (e: PointerEvent): void => {
      const d = doigts.get(e.pointerId);
      if (!d) return;
      const dx = e.clientX - d[0];
      const dy = e.clientY - d[1];
      doigts.set(e.pointerId, [e.clientX, e.clientY]);
      s.touche = true;
      if (doigts.size === 2) {
        const [a, b] = [...doigts.values()];
        const n = Math.hypot(a[0] - b[0], a[1] - b[1]);
        if (ecart) s.zoom = Math.max(0.45, Math.min(1.6, (s.zoom * ecart) / n));
        ecart = n;
      } else {
        s.az -= dx * 0.009;
        s.el = Math.max(-0.25, Math.min(1.35, s.el + dy * 0.008));
      }
    };
    const molette = (e: WheelEvent): void => {
      if (!e.ctrlKey) return;
      e.preventDefault();
      s.zoom = Math.max(0.45, Math.min(1.6, s.zoom * (1 + e.deltaY * 0.004)));
    };
    cv.addEventListener('pointerdown', bas);
    cv.addEventListener('pointermove', bouge);
    cv.addEventListener('pointerup', fin);
    cv.addEventListener('pointercancel', fin);
    cv.addEventListener('wheel', molette, { passive: false });

    return () => {
      cancelAnimationFrame(image);
      io.disconnect();
      document.removeEventListener('visibilitychange', animer);
      cv.removeEventListener('pointerdown', bas);
      cv.removeEventListener('pointermove', bouge);
      cv.removeEventListener('pointerup', fin);
      cv.removeEventListener('pointercancel', fin);
      cv.removeEventListener('wheel', molette);
      s.m?.liberer();
      etat.current = null;
      env.dispose();
      sol.geometry.dispose();
      sol.material.dispose();
      cle.shadow.map?.dispose();
      renderer.dispose();
    };
  }, []);

  const signature = JSON.stringify(params);
  useEffect(() => {
    const s = etat.current;
    if (!s) return;
    if (s.m) { s.scene.remove(s.m.groupe); s.m.liberer(); }
    s.m = construireVanne3D(params);
    s.m.couper(s.coupe);
    s.scene.add(s.m.groupe);
    if (!calme()) { s.p = montable ? 0 : 1; s.o = 0; s.lecture = montable; }
  }, [signature]);

  const rejouer = (): void => {
    const s = etat.current;
    if (s) { s.p = 0; s.o = 0; s.lecture = true; }
  };
  const glisser = (n: number): void => {
    const s = etat.current;
    if (s) { s.lecture = false; s.p = n / 100; }
  };
  const basculer = (): void => {
    const s = etat.current;
    if (!s) return;
    s.oVoulu = ouvert ? 0 : 1;
    s.lecture = false;
    s.p = 1;
    if (curseur.current) curseur.current.value = '100';
    setOuvert(!ouvert);
  };
  const voirCoupe = (): void => {
    const s = etat.current;
    if (!s) return;
    s.coupe = !coupe;
    s.m?.couper(!coupe);
    setCoupe(!coupe);
  };

  if (erreur) return <p className="v3d v3d-secours">La vue 3D n’est pas disponible sur cet appareil. Le kit ci-dessous reste complet.</p>;
  return (
    <div className="v3d">
      <div className="v3d-scene">
        <canvas ref={canvas} role="img" aria-label="Montage animé en 3D de l’équipement avec ses brides, joints et fixations" />
        <div className="v3d-etiquettes" ref={calque} aria-hidden="true">
          <svg>
            {etiquettes.map((e) => (
              <g key={e.ancre}><line /><circle r="3" /></g>
            ))}
          </svg>
          {etiquettes.map((e) => (
            <div key={e.ancre} className={`v3d-etiquette ${e.ancre === 'joint' ? 'rose' : ''}`}>
              <b>{e.code}</b>
              {e.texte}
            </div>
          ))}
        </div>
      </div>
      <div className="v3d-barre">
        {montable && (
          <label className="v3d-curseur">
            <span>Éclaté</span>
            <input ref={curseur} id="van-3d-montage" type="range" min={0} max={100} defaultValue={calme() ? 100 : 0} aria-label="Avancement du montage" onChange={(e) => glisser(Number(e.target.value))} />
            <span>Monté</span>
          </label>
        )}
        {montable && <button type="button" onClick={rejouer}>Rejouer le montage</button>}
        {mobile && <button type="button" onClick={basculer}>{auto ? (ouvert ? 'Arrêter l’eau' : 'Faire circuler l’eau') : ouvert ? 'Fermer' : 'Ouvrir'}</button>}
        <button type="button" aria-pressed={coupe} onClick={voirCoupe}>Vue en coupe</button>
      </div>
    </div>
  );
}
