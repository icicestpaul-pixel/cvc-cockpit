import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { Atelier, Etiquette, Temperatures } from './outils3d';

export type Mode3D = 'reel' | 'eau' | 'eclate' | 'film';
/** Objet à représenter : pompe, vanne motorisée, sonde... `cle` regroupe les silhouettes identiques pour les vignettes. */
export type Objet3D = { id: string; cle: string; /** Recul de la vignette, 1 par défaut. */ recul?: number; construire: () => Atelier; vue: (mode?: Exclude<Mode3D, 'film'>) => { a: number; b: number } };
export type Reglage3D = { objets: Objet3D[]; mode: Mode3D; q: number; h: number; vitesse: number; ouverture?: number; temperatures?: Temperatures };

const PAR_TRAJET = 110;
const ECHANTILLON = 320;
const doux = (x: number): number => x * x * (3 - 2 * x);

type Flux = { im: THREE.InstancedMesh; pos: THREE.Vector3[]; nor: THREE.Vector3[]; bin: THREE.Vector3[]; rot: THREE.Quaternion[]; ray: number[]; graine: [number, number, number][]; tete: number; phase: number; part?: (o: number) => number; couleur?: (t: number, o: number, c: THREE.Color) => void };
type Modele = { a: Atelier; flux: Flux[]; centre0: THREE.Vector3; r0: number; centre1: THREE.Vector3; r1: number; sol0: number; sol1: number; marche: boolean; tete: number };

function fabriquerFlux(a: Atelier): Flux[] {
  const n = a.trajets.length > 2 ? 70 : PAR_TRAJET;
  return a.trajets.map((t) => {
    const ray0 = t.rayon(0);
    const geo = new THREE.SphereGeometry(Math.max(0.022, Math.min(0.05, ray0 * 0.14)), 8, 6);
    geo.scale(1, 2.3, 1);
    const im = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ color: t.couleur ? 0xffffff : 0x8fdcff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }), n);
    im.frustumCulled = false;
    im.renderOrder = 6;
    im.visible = false;
    t.parent.add(im);
    const pos = t.courbe.getSpacedPoints(ECHANTILLON);
    const nor: THREE.Vector3[] = [];
    const bin: THREE.Vector3[] = [];
    const rot: THREE.Quaternion[] = [];
    const haut = new THREE.Vector3(0, 1, 0);
    let precedent = new THREE.Vector3(0.31, 0.87, 0.38).normalize();
    for (let i = 0; i <= ECHANTILLON; i += 1) {
      const tan = pos[Math.min(ECHANTILLON, i + 1)].clone().sub(pos[Math.max(0, i - 1)]).normalize();
      const u = precedent.clone().addScaledVector(tan, -precedent.dot(tan));
      if (u.lengthSq() < 1e-4) u.set(tan.z, tan.x, tan.y).cross(tan);
      u.normalize();
      precedent = u;
      nor.push(u);
      bin.push(new THREE.Vector3().crossVectors(tan, u));
      rot.push(new THREE.Quaternion().setFromUnitVectors(haut, tan));
    }
    const graine = Array.from({ length: n }, (_, i): [number, number, number] => [i / n + Math.random() * 0.006, Math.random() * 6.283, Math.sqrt(Math.random())]);
    const c = new THREE.Color();
    for (let i = 0; i < n; i += 1) im.setColorAt(i, c.setHSL(0.53 + Math.random() * 0.06, 1, 0.55 + Math.random() * 0.25));
    return { im, pos, nor, bin, rot, ray: pos.map((_, i) => t.rayon(i / ECHANTILLON)), graine, tete: t.tete, phase: 0, part: t.part, couleur: t.couleur };
  });
}

function placerPieces(a: Atelier, e: number): void {
  for (const p of a.pieces) {
    const x = doux(Math.max(0, Math.min(1, (e * 1.34 - p.retard))));
    p.g.position.copy(p.base).addScaledVector(p.dir, x);
  }
}

function englober(a: Atelier): { c: THREE.Vector3; r: number; sol: number } {
  a.racine.updateMatrixWorld(true);
  const b = new THREE.Box3();
  const tmp = new THREE.Box3();
  a.racine.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh || (m.material as THREE.Material).blending === THREE.AdditiveBlending) return;
    b.union(tmp.setFromObject(m));
  });
  const s = b.getBoundingSphere(new THREE.Sphere());
  const taille = b.getSize(new THREE.Vector3());
  return { c: b.getCenter(new THREE.Vector3()), r: Math.min(s.radius, Math.max(taille.x, taille.y, taille.z) * 0.62), sol: b.min.y };
}

/** Éclairage de studio, commun à l'aperçu et aux vignettes. */
function eclairer(scene: THREE.Scene, renderer: THREE.WebGLRenderer): THREE.DirectionalLight {
  const pm = new THREE.PMREMGenerator(renderer);
  const piece = new RoomEnvironment();
  scene.environment = pm.fromScene(piece, 0.03).texture;
  scene.environmentIntensity = 0.62;
  piece.dispose();
  pm.dispose();
  const cle = new THREE.DirectionalLight(0xfff4e6, 2.5);
  cle.position.set(-0.6, 1, 0.9);
  scene.add(cle, cle.target);
  const contre = new THREE.DirectionalLight(0xcfe4ff, 1.5);
  contre.position.set(0.9, 0.7, -1);
  scene.add(contre);
  return cle;
}

const configurer = (r: THREE.WebGLRenderer): void => {
  r.toneMapping = THREE.ACESFilmicToneMapping;
  r.toneMappingExposure = 1.12;
};

/** Aperçu animé d'un ou deux objets. Une seule instance par canevas. */
export class Moteur3D {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(30, 1, 0.1, 200);
  private cle: THREE.DirectionalLight;
  private sol: THREE.Mesh;
  private modeles: Modele[] = [];
  private image = 0;
  private dernier = 0;
  private temps = 0;
  private filmT = 0;
  private visible = true;
  private aRedessiner = 3;
  private angle = { a: 0.5, b: 1.25, zoom: 1 };
  private voulu = { a: 0.5, b: 1.25, zoom: 1 };
  private centre = new THREE.Vector3();
  private rayon = 5;
  private e = 0;
  private x = 0;
  private libre = false;
  private calme: boolean;
  private balises: HTMLDivElement[] = [];
  private traits = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  private reglage: Reglage3D = { objets: [], mode: 'reel', q: 0, h: 0, vitesse: 1 };
  private cleModele = '';
  /** Ouverture affichée de la vanne, rejoint la consigne en douceur. */
  private o = 0.5;
  private nettoyage: (() => void)[] = [];
  /** Étape du film, pour la légende. */
  onEtape?: (m: Exclude<Mode3D, 'film'>) => void;
  private etape: Exclude<Mode3D, 'film'> = 'reel';

  constructor(private canevas: HTMLCanvasElement, private calque: HTMLDivElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas: canevas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    configurer(this.renderer);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.shadowMap.autoUpdate = false;
    this.cle = eclairer(this.scene, this.renderer);
    this.cle.castShadow = true;
    this.cle.shadow.mapSize.set(1024, 1024);
    this.cle.shadow.radius = 7;
    this.cle.shadow.bias = -0.0008;
    this.cle.shadow.normalBias = 0.03;
    this.sol = new THREE.Mesh(new THREE.CircleGeometry(60, 40), new THREE.ShadowMaterial({ opacity: 0.24 }));
    this.sol.rotation.x = -Math.PI / 2;
    this.sol.receiveShadow = true;
    this.scene.add(this.sol);
    this.calme = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    this.ecouter();
    this.boucle = this.boucle.bind(this);
    this.image = requestAnimationFrame(this.boucle);
  }

  private ecouter(): void {
    const c = this.canevas;
    const on = <K extends keyof HTMLElementEventMap>(t: K, f: (e: HTMLElementEventMap[K]) => void, o?: AddEventListenerOptions): void => {
      c.addEventListener(t, f, o);
      this.nettoyage.push(() => c.removeEventListener(t, f, o));
    };
    const doigts = new Map<number, [number, number]>();
    let ecart = 0;
    const distance = (): number => {
      const [p, q] = [...doigts.values()];
      return Math.hypot(p[0] - q[0], p[1] - q[1]);
    };
    on('pointerdown', (e) => {
      doigts.set(e.pointerId, [e.clientX, e.clientY]);
      c.setPointerCapture(e.pointerId);
      if (doigts.size === 2) ecart = distance();
      this.libre = true;
    });
    on('pointermove', (e) => {
      const d = doigts.get(e.pointerId);
      if (!d) return;
      if (doigts.size === 1) {
        this.voulu.a -= (e.clientX - d[0]) * 0.0085;
        this.voulu.b = Math.max(0.25, Math.min(1.62, this.voulu.b - (e.clientY - d[1]) * 0.007));
      }
      doigts.set(e.pointerId, [e.clientX, e.clientY]);
      if (doigts.size === 2) {
        const n = distance();
        if (ecart > 0) this.zoomer(ecart / n);
        ecart = n;
      }
      this.aRedessiner = 3;
    });
    const fin = (e: PointerEvent): void => { doigts.delete(e.pointerId); };
    on('pointerup', fin);
    on('pointercancel', fin);
    on('wheel', (e) => {
      // Ctrl + molette ou pincement sur pavé : zoom ; sinon la page défile.
      if (!e.ctrlKey) return;
      e.preventDefault();
      this.zoomer(1 + e.deltaY * 0.004);
    }, { passive: false });
    const rendu = (): void => { this.aRedessiner = 3; this.renderer.shadowMap.needsUpdate = true; };
    c.addEventListener('webglcontextrestored', rendu);
    this.nettoyage.push(() => c.removeEventListener('webglcontextrestored', rendu));
    const io = new IntersectionObserver(([x]) => { this.visible = x.isIntersecting; this.aRedessiner = 3; });
    io.observe(c);
    const ro = new ResizeObserver(() => { this.aRedessiner = 3; });
    ro.observe(c);
    this.nettoyage.push(() => io.disconnect(), () => ro.disconnect());
  }

  zoomer(k: number): void {
    this.voulu.zoom = Math.max(0.35, Math.min(1.7, this.voulu.zoom * k));
    this.libre = true;
    this.aRedessiner = 3;
  }

  recentrer(): void {
    const p = this.reglage.objets[0];
    if (p) Object.assign(this.voulu, p.vue(), { zoom: 1 });
    this.libre = false;
    this.aRedessiner = 3;
  }

  regler(r: Reglage3D): void {
    const cle = r.objets.map((p) => p.id).join('+');
    const change = cle !== this.cleModele;
    const modeChange = r.mode !== this.reglage.mode;
    this.reglage = r;
    if (change) {
      this.cleModele = cle;
      this.construire();
    }
    if (modeChange || change) this.filmT = 0;
    this.ecrans();
    this.aRedessiner = 3;
  }

  private ecrans(): void {
    for (const m of this.modeles) m.a.ecrans.forEach((f) => f(this.reglage.q, this.reglage.h, true));
  }

  private construire(): void {
    for (const m of this.modeles) {
      this.scene.remove(m.a.racine);
      m.a.dispose();
    }
    // Le produit s'affiche directement en place, sans montage : éclaté seulement si cette vue est choisie.
    this.e = this.reglage.mode === 'eclate' ? 1 : 0;
    this.o = this.reglage.ouverture ?? 0.5;
    this.modeles = this.reglage.objets.map((p) => {
      const a = p.construire();
      a.ouvrir?.(this.o);
      placerPieces(a, 1);
      const u = englober(a);
      placerPieces(a, 0);
      const s = englober(a);
      if (this.e) placerPieces(a, this.e);
      this.scene.add(a.racine);
      return { a, flux: fabriquerFlux(a), centre0: s.c, r0: s.r, centre1: u.c, r1: u.r, sol0: s.sol, sol1: u.sol, marche: true, tete: 0 };
    });
    if (this.modeles.length === 2) {
      const [g, d] = this.modeles;
      const demi = (g.r0 + d.r0) * 0.46;
      // Alignées au sol, l'une à côté de l'autre, à la même échelle.
      g.a.racine.position.set(-demi, 0, 0);
      d.a.racine.position.set(demi, g.sol0 - d.sol0, 0);
    }
    this.traits.setAttribute('class', 'pmp-traits');
    this.calque.replaceChildren(this.traits);
    this.balises = this.modeles.flatMap((m, i) =>
      m.a.etiquettes.map((x) => {
        const b = document.createElement('div');
        b.className = `pmp-balise pmp-balise-${x.mode}`;
        b.textContent = x.texte;
        // En comparaison, les repères ne sont posés que sur le premier modèle.
        b.hidden = i > 0;
        this.calque.append(b);
        return b;
      }),
    );
    this.recentrer();
    Object.assign(this.angle, this.voulu);
    this.cadrer(1);
    this.renderer.shadowMap.needsUpdate = true;
  }

  private cadrer(k: number): void {
    const e = doux(this.e);
    const c = new THREE.Vector3();
    let r = 1;
    let sol = 0;
    if (this.modeles.length === 1) {
      const m = this.modeles[0];
      c.lerpVectors(m.centre0, m.centre1, e);
      r = m.r0 + (m.r1 - m.r0) * e;
      sol = m.sol0 + (m.sol1 - m.sol0) * e;
    } else if (this.modeles.length === 2) {
      const [g, d] = this.modeles;
      const yc = (m: Modele): number => m.a.racine.position.y + m.centre0.y + (m.centre1.y - m.centre0.y) * e;
      c.set((g.centre0.x + d.centre0.x) / 2 + (d.r0 - g.r0) * 0.23, (yc(g) + yc(d)) / 2, 0);
      r = Math.max(g.r0, d.r0) * (1.55 + e * 0.9);
      sol = g.sol0 + (Math.min(g.sol1, d.sol1) - g.sol0) * e;
    }
    this.centre.lerp(c, k);
    this.rayon += (r - this.rayon) * k;
    this.sol.position.y = sol - 0.02;
  }

  private boucle(t: number): void {
    this.image = requestAnimationFrame(this.boucle);
    const dt = Math.min(0.05, (t - this.dernier) / 1000 || 0.016);
    this.dernier = t;
    if (!this.visible || document.hidden || this.modeles.length === 0) return;
    this.avancer(dt);
  }

  /** Fait avancer la scène de dt secondes et dessine si nécessaire. */
  avancer(dt: number, montrer = true): void {
    const { mode, vitesse } = this.reglage;
    let m: Exclude<Mode3D, 'film'> = mode === 'film' ? 'reel' : mode;
    if (mode === 'film') {
      this.filmT = (this.filmT + dt) % 21;
      m = this.filmT < 3 ? 'reel' : this.filmT < 11 ? 'eau' : this.filmT < 18 ? 'eclate' : 'reel';
    }
    if (m !== this.etape) {
      this.etape = m;
      const p0 = this.reglage.objets[0];
      if (p0) {
        // Chemin le plus court vers le nouvel angle.
        const cible = p0.vue(m);
        const tour = Math.PI * 2;
        const ecart = (((cible.a - this.voulu.a) % tour) + tour * 1.5) % tour - Math.PI;
        this.voulu.a += ecart;
        this.voulu.b = cible.b;
      }
      this.onEtape?.(m);
    }
    const ve = m === 'eclate' ? 1 : 0;
    const vx = m === 'eau' ? 1 : 0;
    const k = 1 - Math.exp(-dt * 3.2);
    const e0 = this.e;
    this.e += Math.sign(ve - this.e) * Math.min(Math.abs(ve - this.e), dt * 0.62);
    this.x += (vx - this.x) * k;
    if (Math.abs(vx - this.x) < 0.004) this.x = vx;
    const bougePieces = this.e !== e0;
    // Vanne : suit la consigne ; le film la fait ouvrir et fermer.
    const vo = mode === 'film' && !this.calme ? 0.5 - 0.5 * Math.cos(this.filmT * 0.75) : this.reglage.ouverture ?? 0.5;
    const o0 = this.o;
    this.o += Math.sign(vo - this.o) * Math.min(Math.abs(vo - this.o), dt * 0.7);
    const regle = this.o !== o0;
    if (regle) for (const n of this.modeles) n.a.ouvrir?.(this.o);
    const fosse = this.modeles.some((n) => n.a.cycle);
    // Le produit reste immobile ; seul le film le fait tourner.
    const tourne = mode === 'film' && !this.libre && !this.calme;
    if (tourne) this.voulu.a += dt * 0.24;
    const glisse = Math.abs(this.voulu.a - this.angle.a) + Math.abs(this.voulu.b - this.angle.b) + Math.abs(this.voulu.zoom - this.angle.zoom) > 0.0008;
    const anime = regle || bougePieces || this.x > 0 || vx > 0 || ve > 0 || fosse || glisse || tourne || mode === 'film';
    if (!anime && this.aRedessiner <= 0) return;
    this.aRedessiner -= 1;
    this.temps += dt;
    const kc = 1 - Math.exp(-dt * 7);
    this.angle.a += (this.voulu.a - this.angle.a) * kc;
    this.angle.b += (this.voulu.b - this.angle.b) * kc;
    this.angle.zoom += (this.voulu.zoom - this.angle.zoom) * kc;
    if (bougePieces) {
      for (const n of this.modeles) placerPieces(n.a, this.e);
      this.renderer.shadowMap.needsUpdate = true;
    }
    for (const n of this.modeles) this.animer(n, dt, vitesse);
    this.cadrer(1 - Math.exp(-dt * 4));
    if (montrer) this.dessiner();
  }

  private animer(n: Modele, dt: number, vitesse: number): void {
    const { a } = n;
    n.marche = a.cycle ? a.cycle(this.temps) : true;
    // Pompe double : permutation des têtes toutes les 7 secondes.
    n.tete = a.nbTetes > 1 ? Math.floor(this.temps / 7) % a.nbTetes : -1;
    const w = (this.x > 0.3 ? 7.5 : 2.4) * vitesse;
    for (const r of a.roues) if (n.marche && (n.tete < 0 || r.tete === n.tete)) r.o.rotation.y += r.sens * w * dt;
    const op = 1 - this.x * 0.87;
    for (const c of a.coques) {
      const verre = op < 0.985;
      if (c.transparent !== verre) {
        c.transparent = verre;
        c.depthWrite = !verre;
        c.needsUpdate = true;
      }
      c.opacity = op;
    }
    for (const c of a.imprimes) c.opacity = 1 - this.x * 0.72;
    for (const c of a.eaux) c.opacity = this.x * 0.2;
    const q = new THREE.Quaternion();
    const p = new THREE.Vector3();
    const s = new THREE.Vector3(1, 1, 1);
    const mat = new THREE.Matrix4();
    const teinte = new THREE.Color();
    for (const f of n.flux) {
      const actif = n.marche && (n.tete < 0 || f.tete === n.tete || a.nbTetes === 1);
      const m = f.im.material as THREE.MeshBasicMaterial;
      m.opacity += ((actif ? this.x : 0) * 0.95 - m.opacity) * Math.min(1, dt * 5);
      f.im.visible = m.opacity > 0.02 && this.e < 0.25;
      if (!f.im.visible) continue;
      const part = f.part ? f.part(this.o) : 1;
      if (actif) f.phase = (f.phase + dt * 0.17 * vitesse * (f.part ? 0.35 + 0.65 * part : 1)) % 1;
      if (part < 0.02) { f.im.visible = false; continue; }
      f.graine.forEach(([u, ang, ray], i) => {
        const t = ((u + f.phase) % 1) * ECHANTILLON;
        const k = Math.min(ECHANTILLON - 1, Math.floor(t));
        const r = ray * f.ray[k] * 0.92;
        const tour = ang + t * 0.02;
        p.lerpVectors(f.pos[k], f.pos[k + 1], t - k).addScaledVector(f.nor[k], Math.cos(tour) * r).addScaledVector(f.bin[k], Math.sin(tour) * r);
        const bord = Math.min(1, t / 14, (ECHANTILLON - t) / 14);
        // Débit réduit : moins de gouttes sur ce trajet.
        s.setScalar(part < 1 && ((i * 0.618) % 1) > part ? 0.0001 : Math.max(0.01, bord));
        if (f.couleur) { f.couleur(t / ECHANTILLON, this.o, teinte); f.im.setColorAt(i, teinte); }
        f.im.setMatrixAt(i, mat.compose(p, q.copy(f.rot[k]), s));
      });
      f.im.instanceMatrix.needsUpdate = true;
      if (f.couleur && f.im.instanceColor) f.im.instanceColor.needsUpdate = true;
    }
  }

  private dessiner(): void {
    const c = this.canevas;
    const w = c.clientWidth;
    const h = c.clientHeight;
    if (w < 20 || h < 20) return;
    const taille = this.renderer.getSize(new THREE.Vector2());
    if (taille.x !== w || taille.y !== h) this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    const demi = Math.tan((15 * Math.PI) / 180) * Math.min(1, this.camera.aspect);
    const R = (this.rayon / demi) * 1.03 * this.angle.zoom * (w < 560 ? 1 + doux(this.e) * 0.3 : 1);
    const { a, b } = this.angle;
    this.camera.position.set(this.centre.x + R * Math.sin(b) * Math.sin(a), this.centre.y + R * Math.cos(b), this.centre.z + R * Math.sin(b) * Math.cos(a));
    this.camera.near = R * 0.05;
    this.camera.far = R * 4;
    this.camera.lookAt(this.centre);
    const d = this.rayon * 2.4;
    this.cle.position.copy(this.centre).add(new THREE.Vector3(-0.5, 1.5, 0.75).multiplyScalar(d));
    this.cle.target.position.copy(this.centre);
    const oc = this.cle.shadow.camera;
    Object.assign(oc, { left: -d * 0.62, right: d * 0.62, top: d * 0.62, bottom: -d * 0.62, near: 0.1, far: d * 4 });
    oc.updateProjectionMatrix();
    (this.sol.material as THREE.ShadowMaterial).opacity = 0.24 * (1 - this.x * 0.7);
    this.calque.parentElement?.style.setProperty('--nuit', this.x.toFixed(3));
    this.renderer.render(this.scene, this.camera);
    this.poserBalises(w, h);
  }

  private poserBalises(w: number, h: number): void {
    const p = new THREE.Vector3();
    const cotes: { b: HTMLDivElement; x: number; y: number; force: number }[][] = [[], []];
    let i = -1;
    for (const m of this.modeles) {
      for (const x of m.a.etiquettes as Etiquette[]) {
        i += 1;
        const b = this.balises[i];
        if (!b || b.hidden) continue;
        const force = x.mode === 'eclate' ? Math.max(0, (this.e - 0.72) / 0.28) : this.e < 0.1 ? Math.max(0, (this.x - 0.5) * 2) : 0;
        if (force <= 0.01) {
          b.style.opacity = '0';
          continue;
        }
        if (x.maj) {
          const t = x.maj(this.o, this.reglage.temperatures ?? { chaud: 80, retour: 50 });
          if (b.textContent !== t) b.textContent = t;
        }
        x.ancre.getWorldPosition(p).project(this.camera);
        const px = (p.x * 0.5 + 0.5) * w;
        const py = (-p.y * 0.5 + 0.5) * h;
        if (x.mode === 'flux') {
          const l = b.offsetWidth / 2 + 6;
          b.style.opacity = force.toFixed(2);
          b.style.transform = `translate(${Math.max(l, Math.min(w - l, px)).toFixed(1)}px, ${Math.max(18, Math.min(h - 18, py)).toFixed(1)}px) translate(-50%, -50%)`;
        } else cotes[px < w / 2 ? 0 : 1].push({ b, x: px, y: py, force });
      }
    }
    // Vue éclatée : étiquettes rangées dans les marges, reliées par un trait.
    while (Math.abs(cotes[0].length - cotes[1].length) > 2) {
      const [de, vers] = cotes[0].length > cotes[1].length ? [cotes[0], cotes[1]] : [cotes[1], cotes[0]];
      de.sort((u, z) => Math.abs(u.x - w / 2) - Math.abs(z.x - w / 2));
      vers.push(de.shift() as (typeof de)[number]);
    }
    const traits: string[] = [];
    cotes.forEach((liste, c) => {
      liste.sort((u, z) => u.y - z.y);
      const [haut, bas] = w < 560 ? [112, 62] : [66, 62];
      const pas = Math.min(34, (h - haut - bas) / Math.max(1, liste.length));
      let y = haut;
      liste.forEach((o, k) => {
        const reste = (liste.length - 1 - k) * pas;
        y = Math.max(y, Math.min(h - bas - reste, o.y));
        const l = o.b.offsetWidth;
        const bx = c === 0 ? 8 : w - 8 - l;
        o.b.style.opacity = o.force.toFixed(2);
        o.b.style.transform = `translate(${bx}px, ${y.toFixed(1)}px) translate(0, -50%)`;
        const dx = c === 0 ? bx + l : bx;
        traits.push(`<path d="M${dx} ${y.toFixed(1)}L${o.x.toFixed(1)} ${o.y.toFixed(1)}" opacity="${o.force.toFixed(2)}"/><circle cx="${o.x.toFixed(1)}" cy="${o.y.toFixed(1)}" r="2.6" opacity="${o.force.toFixed(2)}"/>`);
        y += pas;
      });
    });
    // Coordonnées numériques uniquement : aucun texte extérieur injecté.
    this.traits.innerHTML = traits.join('');
  }

  dispose(): void {
    cancelAnimationFrame(this.image);
    this.nettoyage.forEach((f) => f());
    for (const m of this.modeles) m.a.dispose();
    this.scene.environment?.dispose();
    this.calque.replaceChildren();
    this.renderer.dispose();
  }
}

// ---------- Vignettes ----------

const VIGNETTES = new Map<string, string>();
let file: Promise<void> = Promise.resolve();
let atelier: { r: THREE.WebGLRenderer; s: THREE.Scene; c: THREE.PerspectiveCamera } | undefined;
let fermeture = 0;

export const vignetteConnue = (p: Objet3D): string | undefined => VIGNETTES.get(p.cle);

/** Petite image 3D d'un modèle, calculée une fois par silhouette, une à la fois. */
export function vignette(p: Objet3D): Promise<string> {
  const { cle } = p;
  const faite = VIGNETTES.get(cle);
  if (faite) return Promise.resolve(faite);
  const tache = file.then(async () => {
    if (VIGNETTES.has(cle)) return;
    await new Promise((ok) => setTimeout(ok, 16));
    if (!atelier) {
      const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
      r.setSize(300, 240, false);
      configurer(r);
      const s = new THREE.Scene();
      const cleL = eclairer(s, r);
      cleL.position.set(-6, 11, 9);
      atelier = { r, s, c: new THREE.PerspectiveCamera(28, 300 / 240, 0.1, 200) };
    }
    const { r, s, c } = atelier;
    const a = p.construire();
    a.ouvrir?.(0.5);
    a.ecrans.forEach((f) => f(6.2, 4.8, true));
    const b = englober(a);
    const v = p.vue();
    const R = (b.r / Math.tan((14 * Math.PI) / 180)) * 0.98 * (p.recul ?? 1);
    c.position.set(b.c.x + R * Math.sin(v.b) * Math.sin(v.a), b.c.y + R * Math.cos(v.b), b.c.z + R * Math.sin(v.b) * Math.cos(v.a));
    c.lookAt(b.c);
    s.add(a.racine);
    r.render(s, c);
    VIGNETTES.set(cle, r.domElement.toDataURL('image/webp', 0.86));
    s.remove(a.racine);
    a.dispose();
    window.clearTimeout(fermeture);
    fermeture = window.setTimeout(() => {
      atelier?.s.environment?.dispose();
      atelier?.r.dispose();
      atelier?.r.forceContextLoss();
      atelier = undefined;
    }, 4000);
  });
  file = tache.catch(() => undefined);
  return tache.then(() => VIGNETTES.get(cle) ?? '');
}
