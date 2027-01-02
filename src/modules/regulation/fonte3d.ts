import * as THREE from 'three';

/** Pièces de fonderie : volumes fondus les uns dans les autres, avec de vrais congés. */

export type Sdf = (x: number, y: number, z: number) => number;
type P = [number, number, number];

export const capsule = (a: P, b: P, r: number, r2 = r): Sdf => {
  const [dx, dy, dz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const l = dx * dx + dy * dy + dz * dz;
  return (x, y, z) => {
    const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy + (z - a[2]) * dz) / l));
    return Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t, z - a[2] - dz * t) - (r + (r2 - r) * t);
  };
};
/** Cylindre à bouts plats, arêtes arrondies de e. */
export const cylindre = (a: P, b: P, r: number, e = 0.03): Sdf => {
  const d: P = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const L = Math.hypot(...d);
  const n: P = [d[0] / L, d[1] / L, d[2] / L];
  const m: P = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
  return (x, y, z) => {
    const [px, py, pz] = [x - m[0], y - m[1], z - m[2]];
    const h = px * n[0] + py * n[1] + pz * n[2];
    const rad = Math.sqrt(Math.max(0, px * px + py * py + pz * pz - h * h));
    const [u, w] = [rad - r + e, Math.abs(h) - L / 2 + e];
    return Math.min(Math.max(u, w), 0) + Math.hypot(Math.max(u, 0), Math.max(w, 0)) - e;
  };
};
export const ellipsoide = (c: P, r: P): Sdf => (x, y, z) => {
  const [a, b, d] = [(x - c[0]) / r[0], (y - c[1]) / r[1], (z - c[2]) / r[2]];
  const k0 = Math.hypot(a, b, d);
  const k1 = Math.hypot(a / r[0], b / r[1], d / r[2]);
  return k1 < 1e-6 ? -Math.min(...r) : (k0 * (k0 - 1)) / k1;
};
export const bloc = (c: P, d: P, e = 0.05): Sdf => (x, y, z) => {
  const q = [Math.abs(x - c[0]) - d[0] / 2 + e, Math.abs(y - c[1]) - d[1] / 2 + e, Math.abs(z - c[2]) - d[2] / 2 + e];
  return Math.hypot(Math.max(q[0], 0), Math.max(q[1], 0), Math.max(q[2], 0)) + Math.min(Math.max(q[0], q[1], q[2]), 0) - e;
};
/** Union avec congé de rayon k. */
export const fondre = (k: number, ...f: Sdf[]): Sdf => (x, y, z) => {
  let d = f[0](x, y, z);
  for (let i = 1; i < f.length; i += 1) {
    const e = f[i](x, y, z);
    const h = Math.max(k - Math.abs(d - e), 0) / k;
    d = Math.min(d, e) - h * h * k * 0.25;
  }
  return d;
};
export const creuser = (corps: Sdf, ...trous: Sdf[]): Sdf => (x, y, z) => {
  let d = corps(x, y, z);
  for (const t of trous) d = Math.max(d, -t(x, y, z));
  return d;
};

const MEMOIRE = new Map<string, { p: Float32Array; n: Float32Array; i: Uint32Array }>();

/** Surface d'un volume (méthode « surface nets »), gardée en mémoire sous la clé donnée. */
export function couler(cle: string, f: Sdf, min: P, max: P, pas: number): THREE.BufferGeometry {
  let m = MEMOIRE.get(cle);
  if (!m) {
    const N = [0, 1, 2].map((k) => Math.ceil((max[k] - min[k]) / pas) + 1);
    const [nx, ny, nz] = N;
    const val = new Float32Array(nx * ny * nz);
    for (let k = 0, o = 0; k < nz; k += 1) for (let j = 0; j < ny; j += 1) for (let i = 0; i < nx; i += 1, o += 1) val[o] = f(min[0] + i * pas, min[1] + j * pas, min[2] + k * pas);
    const num = new Int32Array(nx * ny * nz).fill(-1);
    const pos: number[] = [];
    const idx: number[] = [];
    const at = (i: number, j: number, k: number): number => i + nx * (j + ny * k);
    for (let k = 0; k < nz - 1; k += 1) for (let j = 0; j < ny - 1; j += 1) for (let i = 0; i < nx - 1; i += 1) {
      let masque = 0;
      for (let c = 0; c < 8; c += 1) if (val[at(i + (c & 1), j + ((c >> 1) & 1), k + (c >> 2))] < 0) masque |= 1 << c;
      if (masque === 0 || masque === 255) continue;
      let [sx, sy, sz, n] = [0, 0, 0, 0];
      for (let c = 0; c < 8; c += 1) for (const b of [1, 2, 4]) {
        if (c & b || ((masque >> c) & 1) === ((masque >> (c | b)) & 1)) continue;
        const v0 = val[at(i + (c & 1), j + ((c >> 1) & 1), k + (c >> 2))];
        const v1 = val[at(i + ((c | b) & 1), j + (((c | b) >> 1) & 1), k + ((c | b) >> 2))];
        const t = v0 / (v0 - v1);
        sx += (c & 1) + (b === 1 ? t : 0); sy += ((c >> 1) & 1) + (b === 2 ? t : 0); sz += (c >> 2) + (b === 4 ? t : 0); n += 1;
      }
      num[at(i, j, k)] = pos.length / 3;
      pos.push(min[0] + (i + sx / n) * pas, min[1] + (j + sy / n) * pas, min[2] + (k + sz / n) * pas);
    }
    const quad = (a: number, b: number, c: number, d: number, sens: boolean): void => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (sens) idx.push(a, b, c, a, c, d); else idx.push(a, c, b, a, d, c); };
    for (let k = 1; k < nz - 1; k += 1) for (let j = 1; j < ny - 1; j += 1) for (let i = 1; i < nx - 1; i += 1) {
      const v0 = val[at(i, j, k)] < 0;
      if (v0 !== val[at(i + 1, j, k)] < 0) quad(num[at(i, j - 1, k - 1)], num[at(i, j, k - 1)], num[at(i, j, k)], num[at(i, j - 1, k)], v0);
      if (v0 !== val[at(i, j + 1, k)] < 0) quad(num[at(i - 1, j, k - 1)], num[at(i - 1, j, k)], num[at(i, j, k)], num[at(i, j, k - 1)], v0);
      if (v0 !== val[at(i, j, k + 1)] < 0) quad(num[at(i - 1, j - 1, k)], num[at(i, j - 1, k)], num[at(i, j, k)], num[at(i - 1, j, k)], v0);
    }
    // Recale les sommets sur la surface et prend la normale exacte du volume.
    const nor = new Float32Array(pos.length);
    const h = pas * 0.35;
    for (let s = 0; s < pos.length; s += 3) {
      for (let tour = 0; tour < 2; tour += 1) {
        const [x, y, z] = [pos[s], pos[s + 1], pos[s + 2]];
        const g = [f(x + h, y, z) - f(x - h, y, z), f(x, y + h, z) - f(x, y - h, z), f(x, y, z + h) - f(x, y, z - h)];
        const l = Math.hypot(g[0], g[1], g[2]) || 1;
        if (tour === 0) { const d = Math.max(-pas, Math.min(pas, f(x, y, z))) * 0.8; for (let q = 0; q < 3; q += 1) pos[s + q] -= (g[q] / l) * d; } else for (let q = 0; q < 3; q += 1) nor[s + q] = g[q] / l;
      }
    }
    m = { p: new Float32Array(pos), n: nor, i: new Uint32Array(idx) };
    if (MEMOIRE.size > 24) MEMOIRE.delete(MEMOIRE.keys().next().value as string);
    MEMOIRE.set(cle, m);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(m.p.slice(), 3));
  g.setAttribute('normal', new THREE.BufferAttribute(m.n.slice(), 3));
  // Dépliage simple, suffisant pour le grain de fonte.
  const uv = new Float32Array((m.p.length / 3) * 2);
  for (let s = 0, u = 0; s < m.p.length; s += 3, u += 2) {
    const [a, b, c] = [Math.abs(m.n[s]), Math.abs(m.n[s + 1]), Math.abs(m.n[s + 2])];
    uv[u] = (a > b && a > c ? m.p[s + 2] : m.p[s]) * 0.9;
    uv[u + 1] = (b > a && b > c ? m.p[s + 2] : m.p[s + 1]) * 0.9;
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setIndex(new THREE.BufferAttribute(m.i.slice(), 1));
  return g;
}

/** Prisme d'un contour (plan XZ), arêtes adoucies, avec dépouille : k = échelle en haut. */
export function prisme(contour: [number, number][], h: number, e = 0.03, k = 1, rayon = 0.08): THREE.BufferGeometry {
  const s = new THREE.Shape();
  const n = contour.length;
  for (let i = 0; i < n; i += 1) {
    const [p, c, q] = [contour[(i + n - 1) % n], contour[i], contour[(i + 1) % n]];
    const vers = (t: [number, number]): [number, number] => { const l = Math.hypot(t[0] - c[0], t[1] - c[1]); const r = Math.min(rayon, l * 0.45); return [c[0] + ((t[0] - c[0]) / l) * r, c[1] + ((t[1] - c[1]) / l) * r]; };
    const [d, f] = [vers(p), vers(q)];
    if (i === 0) s.moveTo(d[0], -d[1]); else s.lineTo(d[0], -d[1]);
    s.quadraticCurveTo(c[0], -c[1], f[0], -f[1]);
  }
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(0.001, h - 2 * e), bevelEnabled: true, bevelThickness: e, bevelSize: e, bevelOffset: -e, bevelSegments: 3, curveSegments: 6 });
  g.rotateX(-Math.PI / 2);
  g.translate(0, e, 0);
  const p = g.getAttribute('position');
  if (k !== 1) for (let i = 0; i < p.count; i += 1) { const t = 1 + (k - 1) * (p.getY(i) / h); p.setXYZ(i, p.getX(i) * t, p.getY(i), p.getZ(i) * t); }
  g.computeVertexNormals();
  return g;
}
