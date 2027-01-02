import { useEffect, useRef, useState } from 'react';
import type { Pompe } from './donnees';
import { Moteur3D, vignette, vignetteConnue, type Mode3D, type Objet3D } from './moteur3d';
import { objetPompe } from './pompe3d';

const MODES: [Mode3D, string][] = [
  ['reel', 'Modèle'],
  ['eau', 'Écoulement'],
  ['eclate', 'Éclaté'],
  ['film', 'Film'],
];

const LEGENDE: Record<Exclude<Mode3D, 'film'>, string> = {
  reel: 'Modèle à l’échelle, proportions du catalogue',
  eau: 'Trajet de l’eau : aspiration, roue, volute, refoulement',
  eclate: 'Pièces principales et matériel de raccordement',
};

type Props = {
  pompes: Pompe[];
  q: number;
  h: number;
  comparer?: { actif: boolean; possible: boolean; onChange: (v: boolean) => void };
};

/** Aperçu 3D animé : modèle, écoulement, éclaté ou film enchaînant les trois. */
export default function PompeVue3D({ pompes, q, h, comparer }: Props): JSX.Element {
  const canevas = useRef<HTMLCanvasElement>(null);
  const calque = useRef<HTMLDivElement>(null);
  const moteur = useRef<Moteur3D | null>(null);
  const [mode, setMode] = useState<Mode3D>('reel');
  const [etape, setEtape] = useState<Exclude<Mode3D, 'film'>>('reel');
  const [grand, setGrand] = useState(false);
  const [erreur, setErreur] = useState(false);

  useEffect(() => {
    if (!canevas.current || !calque.current) return;
    try {
      const m = new Moteur3D(canevas.current, calque.current);
      m.onEtape = setEtape;
      moteur.current = m;
      return () => {
        moteur.current = null;
        m.dispose();
      };
    } catch {
      setErreur(true);
    }
  }, []);

  const cle = pompes.map((p) => p.id).join('+');
  useEffect(() => {
    // La roue et l'eau accélèrent avec la hauteur demandée.
    const vitesse = Math.max(0.7, Math.min(1.6, 0.6 + Math.sqrt(Math.max(0, h)) * 0.16));
    moteur.current?.regler({ objets: pompes.map(objetPompe), mode, q, h, vitesse });
  }, [cle, mode, q, h]);

  useEffect(() => {
    if (!grand) return;
    const sortir = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') setGrand(false);
    };
    document.addEventListener('keydown', sortir);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', sortir);
      document.body.style.overflow = '';
    };
  }, [grand]);

  return (
    <div className={`pmp-3d ${grand ? 'pmp-3d-grand' : ''}`}>
      <canvas ref={canevas} className="pmp-canevas" role="img" aria-label={`Aperçu 3D : ${pompes.map((p) => p.nom).join(' et ')}`} />
      <div ref={calque} className="pmp-calque" aria-hidden="true" />
      {erreur && <p className="pmp-3d-erreur">L’aperçu 3D n’est pas disponible sur cet appareil. Le reste du configurateur fonctionne normalement.</p>}
      <div className="pmp-3d-haut">
        <div className="pmp-segments" role="group" aria-label="Type de vue">
          {MODES.map(([id, l]) => (
            <button key={id} type="button" aria-pressed={mode === id} className={mode === id ? 'on' : ''} onClick={() => setMode(id)}>{l}</button>
          ))}
        </div>
        {comparer?.possible && (
          <button type="button" aria-pressed={comparer.actif} className={`pmp-3d-btn ${comparer.actif ? 'on' : ''}`} onClick={() => comparer.onChange(!comparer.actif)}>
            {comparer.actif ? 'Voir un seul modèle' : 'Comparer côte à côte'}
          </button>
        )}
      </div>
      <div className="pmp-3d-bas">
        <span className="pmp-3d-legende">{LEGENDE[etape]}</span>
        <div className="pmp-3d-outils">
          <button type="button" className="pmp-3d-btn pmp-rond" aria-label="Rapprocher" onClick={() => moteur.current?.zoomer(0.82)}>+</button>
          <button type="button" className="pmp-3d-btn pmp-rond" aria-label="Éloigner" onClick={() => moteur.current?.zoomer(1.22)}>−</button>
          <button type="button" className="pmp-3d-btn" onClick={() => moteur.current?.recentrer()}>Recentrer</button>
          <button type="button" className="pmp-3d-btn" onClick={() => setGrand(!grand)}>{grand ? 'Réduire' : 'Plein écran'}</button>
        </div>
      </div>
    </div>
  );
}

/** Image 3D fixe d'un modèle, pour les listes. */
export const VignettePompe = ({ pompe }: { pompe: Pompe }): JSX.Element => <Vignette3D objet={objetPompe(pompe)} />;

export function Vignette3D({ objet }: { objet: Objet3D }): JSX.Element {
  const [src, setSrc] = useState(() => vignetteConnue(objet) ?? '');
  useEffect(() => {
    let actif = true;
    const connue = vignetteConnue(objet);
    setSrc(connue ?? '');
    if (!connue) void vignette(objet).then((s) => { if (actif) setSrc(s); }, () => undefined);
    return () => { actif = false; };
  }, [objet.cle]);
  return <span className="pmp-vignette">{src && <img src={src} alt="" width={300} height={240} />}</span>;
}
