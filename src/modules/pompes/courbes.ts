import type { Point, Pompe } from './donnees';

/** Débit maximal tracé (m³/h). */
export function debitMax(p: Pompe): number {
  const c = p.courbe;
  return 'pts' in c ? c.pts[c.pts.length - 1][0] : c.q * c.fin;
}

/** Hauteur à débit nul (m). */
export function hauteurMax(p: Pompe): number {
  const c = p.courbe;
  return 'pts' in c ? c.pts[0][1] : c.h;
}

/** Interpolation d'Hermite monotone (Fritsch-Carlson) : pas de bosse entre deux points relevés. */
function interpoler(pts: Point[], q: number): number {
  const n = pts.length;
  let i = 0;
  while (i < n - 2 && q > pts[i + 1][0]) i += 1;
  const pente = (k: number): number => (pts[k + 1][1] - pts[k][1]) / (pts[k + 1][0] - pts[k][0]);
  const tangente = (k: number): number => {
    if (k === 0) return pente(0);
    if (k === n - 1) return pente(n - 2);
    const a = pente(k - 1);
    const b = pente(k);
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
  };
  const dx = pts[i + 1][0] - pts[i][0];
  const t = (q - pts[i][0]) / dx;
  const t2 = t * t;
  const t3 = t2 * t;
  return (
    (2 * t3 - 3 * t2 + 1) * pts[i][1] + (t3 - 2 * t2 + t) * dx * tangente(i) +
    (-2 * t3 + 3 * t2) * pts[i + 1][1] + (t3 - t2) * dx * tangente(i + 1)
  );
}

/** Hauteur disponible (m) au débit q (m³/h) ; undefined au-delà de la courbe. */
export function hauteur(p: Pompe, q: number): number | undefined {
  const c = p.courbe;
  if (q < 0 || q > debitMax(p) + 1e-6) return undefined;
  if ('pts' in c) return q <= c.pts[0][0] ? c.pts[0][1] : interpoler(c.pts, q);
  return c.h * (1 - (q / c.q) ** c.k);
}

/** Point de puissance hydraulique maximale : proposé par défaut comme point de fonctionnement. */
export function pointReference(p: Pompe): { q: number; h: number } {
  const fin = debitMax(p);
  let q = fin / 2;
  let best = 0;
  for (let i = 1; i <= 60; i += 1) {
    const x = (fin * i) / 60;
    const y = (hauteur(p, x) ?? 0) * x;
    if (y > best) {
      best = y;
      q = x;
    }
  }
  const pas = q < 10 ? 10 : q < 100 ? 2 : 0.2;
  const qa = Math.min(Math.round(q * pas), Math.floor(fin * pas)) / pas;
  return { q: qa, h: Math.floor((hauteur(p, qa) ?? 0) * 10) / 10 };
}

/** Courbe du réseau passant par le point demandé : H = Hgéo + K·Q². */
export function hauteurReseau(point: { q: number; h: number }, hgeo: number, q: number): number {
  const base = Math.min(hgeo, point.h);
  return point.q > 0 ? base + (point.h - base) * (q / point.q) ** 2 : base;
}

/** Intersection de la courbe de la pompe avec le réseau (pompe à pleine vitesse). */
export function pointReel(p: Pompe, point: { q: number; h: number }, hgeo: number): { q: number; h: number } | undefined {
  const ecart = (q: number): number => (hauteur(p, q) ?? 0) - hauteurReseau(point, hgeo, q);
  let a = 0;
  let b = debitMax(p);
  if (ecart(a) <= 0) return undefined;
  if (ecart(b) > 0) return undefined;
  for (let i = 0; i < 40; i += 1) {
    const m = (a + b) / 2;
    if (ecart(m) > 0) a = m;
    else b = m;
  }
  return { q: a, h: hauteur(p, a) ?? 0 };
}

export const LIBELLE_FIAB: Record<Pompe['fiab'], [string, string]> = {
  catalogue: ['Courbe du catalogue', 'Relevée sur le graphique imprimé du Catalogue Chauffage Collectif 2026-2027.'],
  constructeur: ['Débit et hauteur constructeur', 'Débit et hauteur maxi publiés par le fabricant ; la forme entre les deux est interpolée.'],
  estimee: ['Courbe estimée', 'Calculée d’après la taille, la puissance ou un modèle voisin : à confirmer sur la fiche du fabricant avant commande.'],
};
