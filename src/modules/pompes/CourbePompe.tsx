import { useEffect, useRef, useState } from 'react';
import type { Marque, Pompe } from './donnees';
import { LIBELLE_FIAB, debitMax, hauteur, hauteurMax, hauteurReseau } from './courbes';

type Props = {
  pompe: Pompe;
  equivalent?: Pompe;
  point: { q: number; h: number };
  hgeo: number;
  /** Absent : courbe en lecture seule. */
  onPoint?: (q: number, h: number) => void;
};

/** Une couleur par marque, quel que soit le modèle choisi en premier. */
export const COULEUR_MARQUE: Record<Marque, string> = { Wilo: '#00b894', Grundfos: '#257de0' };
const fr = (n: number, d = 1): string => n.toLocaleString('fr-FR', { maximumFractionDigits: d });

function pasRond(max: number, n: number): number {
  const brut = max / n;
  const p = 10 ** Math.floor(Math.log10(brut));
  return ([1, 2, 2.5, 5, 10].find((k) => k * p >= brut) ?? 10) * p;
}

/** Courbes hauteur / débit de la pompe et de son équivalent, avec le point demandé et le réseau. */
export default function CourbePompe({ pompe, equivalent, point, hgeo, onPoint }: Props): JSX.Element {
  const cadre = useRef<HTMLDivElement>(null);
  const [W, setW] = useState(640);
  const [vise, setVise] = useState<number | null>(null);
  useEffect(() => {
    if (!cadre.current) return;
    const ro = new ResizeObserver(([e]) => setW(Math.max(280, Math.round(e.contentRect.width))));
    ro.observe(cadre.current);
    return () => ro.disconnect();
  }, []);

  const pompes = equivalent ? [pompe, equivalent] : [pompe];
  const H = W < 480 ? 290 : 360;
  const m = { g: 44, d: 16, h: 26, b: 42 };
  const qBrut = Math.max(...pompes.map(debitMax), point.q) * 1.06;
  const hBrut = Math.max(...pompes.map(hauteurMax), point.h) * 1.12;
  const pq = pasRond(qBrut, W < 480 ? 4 : 7);
  const ph = pasRond(hBrut, 5);
  const qMax = Math.ceil(qBrut / pq) * pq;
  const hMax = Math.ceil(hBrut / ph) * ph;
  const X = (q: number): number => m.g + (q / qMax) * (W - m.g - m.d);
  const Y = (h: number): number => H - m.b - (h / hMax) * (H - m.h - m.b);

  const trace = (f: (q: number) => number | undefined, fin: number): string => {
    const pts: string[] = [];
    for (let i = 0; i <= 80; i += 1) {
      const q = (fin * i) / 80;
      const h = f(q);
      if (h !== undefined && h <= hMax) pts.push(`${X(q).toFixed(1)} ${Y(h).toFixed(1)}`);
    }
    return `M${pts.join('L')}`;
  };
  const graduations = (max: number, pas: number): number[] => Array.from({ length: Math.round(max / pas) + 1 }, (_, i) => Math.round(i * pas * 1000) / 1000);

  const lire = (e: React.PointerEvent | React.MouseEvent): [number, number] => {
    const r = (e.currentTarget as Element).getBoundingClientRect();
    const q = ((e.clientX - r.left - m.g) / (W - m.g - m.d)) * qMax;
    const h = ((H - m.b - (e.clientY - r.top)) / (H - m.h - m.b)) * hMax;
    return [Math.max(0, Math.min(qMax, q)), Math.max(0, Math.min(hMax, h))];
  };

  // Noms posés sur les courbes, écartés s'ils se touchent.
  const noms = pompes.map((p, i) => {
    const q = debitMax(p) * (pompes.length > 1 && i === 0 ? 0.24 : pompes.length > 1 ? 0.62 : 0.4);
    // Le nom de la courbe la plus basse passe dessous, l'autre dessus.
    const voisine = pompes.length > 1 ? hauteur(pompes[1 - i], q) ?? 0 : -1;
    const h = hauteur(p, q) ?? 0;
    return h < voisine ? { p, x: X(q) - 30, y: Y(h) + 20 } : { p, x: X(q) + 2, y: Y(h) - 9 };
  });
  const qv = vise ?? null;
  const bulleDroite = qv !== null && X(qv) < W / 2;
  const lignes = [0, 0.25, 0.5, 0.75, 1].map((k) => Math.round(Math.max(...pompes.map(debitMax)) * k * 10) / 10);
  const px = X(Math.min(point.q, qMax));
  const py = Y(Math.min(point.h, hMax));

  return (
    <div className="pmp-courbe">
      <div className="pmp-courbe-legende">
        {pompes.map((p) => (
          <span key={p.id}><i style={{ background: COULEUR_MARQUE[p.marque] }} />{p.nom} <em>{LIBELLE_FIAB[p.fiab][0].toLowerCase()}</em></span>
        ))}
        <span><i className="pmp-tirets" />Réseau</span>
        <span><i className="pmp-pt" />Point demandé</span>
      </div>
      <div ref={cadre} className="pmp-courbe-cadre">
        <svg
          width={W} height={H} role="img"
          aria-label={`Courbe hauteur débit. ${pompes.map((p) => `${p.nom} : ${fr(hauteurMax(p))} m à débit nul, ${fr(debitMax(p))} m³/h au maximum`).join('. ')}. Point demandé ${fr(point.q)} m³/h à ${fr(point.h)} m.`}
          onPointerMove={(e) => setVise(lire(e)[0])}
          onPointerLeave={() => setVise(null)}
          onClick={(e) => {
            if (!onPoint) return;
            const [q, h] = lire(e);
            const pas = qMax > 100 ? 1 : 10;
            onPoint(Math.max(0.1, Math.round(q * pas) / pas), Math.max(0.1, Math.round(h * 10) / 10));
          }}
        >
          {graduations(hMax, ph).map((h) => (
            <g key={`h${h}`}><line x1={m.g} x2={W - m.d} y1={Y(h)} y2={Y(h)} className={h === 0 ? 'pmp-axe' : 'pmp-trait'} /><text x={m.g - 7} y={Y(h) + 4} textAnchor="end">{fr(h)}</text></g>
          ))}
          {graduations(qMax, pq).map((q) => (
            <g key={`q${q}`}><line x1={X(q)} x2={X(q)} y1={m.h} y2={H - m.b} className="pmp-trait" /><text x={X(q)} y={H - m.b + 17} textAnchor="middle">{fr(q, 2)}</text></g>
          ))}
          <text x={m.g - 34} y={14} className="pmp-axe-nom">Hauteur (m)</text>
          <text x={W - m.d} y={H - 6} textAnchor="end" className="pmp-axe-nom">Débit (m³/h)</text>

          <path d={trace((q) => hauteurReseau(point, hgeo, q), qMax)} className="pmp-reseau" />
          <line x1={px} x2={px} y1={py} y2={H - m.b} className="pmp-projection" />
          <line x1={m.g} x2={px} y1={py} y2={py} className="pmp-projection" />
          {pompes.map((p) => (
            <path key={p.id} d={trace((q) => hauteur(p, q), debitMax(p))} fill="none" stroke={COULEUR_MARQUE[p.marque]} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
          ))}
          {noms.map(({ p, x, y }) => <text key={p.id} x={x} y={y} className="pmp-nom">{p.marque}</text>)}
          {qv !== null && (
            <g pointerEvents="none">
              <line x1={X(qv)} x2={X(qv)} y1={m.h} y2={H - m.b} className="pmp-viseur" />
              {pompes.map((p) => {
                const h = hauteur(p, qv);
                return h === undefined ? null : <circle key={p.id} cx={X(qv)} cy={Y(h)} r={4.5} fill={COULEUR_MARQUE[p.marque]} stroke="#fff" strokeWidth={2} />;
              })}
            </g>
          )}
          <circle cx={px} cy={py} r={7} fill="#0f172a" stroke="#fff" strokeWidth={2.5} />
        </svg>
        {qv !== null && (
          <div className="pmp-bulle" style={bulleDroite ? { left: X(qv) + 12 } : { right: W - X(qv) + 12 }}>
            <b>{fr(qv)} m³/h</b>
            {pompes.map((p) => {
              const h = hauteur(p, qv);
              return <span key={p.id}><i style={{ background: COULEUR_MARQUE[p.marque] }} /><b>{h === undefined ? 'hors courbe' : `${fr(h)} m`}</b> {p.marque}</span>;
            })}
            <span><i className="pmp-tirets" /><b>{fr(hauteurReseau(point, hgeo, qv))} m</b> réseau</span>
          </div>
        )}
      </div>
      <p className="pmp-note">{onPoint ? 'Touchez la courbe pour déplacer le point demandé. ' : ''}{pompes.some((p) => p.double) ? 'Pompe double : courbe d’une seule tête en service. ' : ''}{pompes.some((p) => p.consult) ? 'Gamme sur consultation : la courbe est la limite de toute la gamme, pas celle d’un modèle. ' : ''}</p>
      <details className="pmp-table">
        <summary>Valeurs des courbes</summary>
        <table>
          <thead><tr><th scope="col">Débit</th>{pompes.map((p) => <th scope="col" key={p.id}>{p.nom}</th>)}</tr></thead>
          <tbody>
            {lignes.map((q) => (
              <tr key={q}><th scope="row">{fr(q)} m³/h</th>{pompes.map((p) => { const h = hauteur(p, q); return <td key={p.id}>{h === undefined ? '-' : `${fr(h)} m`}</td>; })}</tr>
            ))}
          </tbody>
        </table>
        {pompes.map((p) => <p key={p.id} className="pmp-note"><b>{p.nom}</b> : {LIBELLE_FIAB[p.fiab][1]}</p>)}
      </details>
    </div>
  );
}
