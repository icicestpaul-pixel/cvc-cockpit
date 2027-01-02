import { useEffect, useRef, useState } from 'react';
import { Moteur3D, type Mode3D, type Objet3D } from '../pompes/moteur3d';
import type { Temperatures } from '../pompes/outils3d';

type Etape = Exclude<Mode3D, 'film'>;
type Props = {
  objet: Objet3D; nom: string;
  /** Vanne : réglage de l'ouverture (0 à 1) et températures. Absent pour un appareil. */
  vanne?: { ouverture: number; onOuverture: (o: number) => void; temperatures: Temperatures; melange: boolean };
  ecoulement: boolean;
};

const LEGENDE: Record<Etape, string> = { reel: 'Modèle à l’échelle, formes indicatives', eau: 'L’eau de la chaudière et le retour se mélangent', eclate: 'Pièces et matériel de raccordement' };

/** Aperçu 3D d'une vanne motorisée ou d'un appareil : modèle, écoulement, éclaté, film. */
export default function RegulVue3D({ objet, nom, vanne, ecoulement }: Props): JSX.Element {
  const canevas = useRef<HTMLCanvasElement>(null);
  const calque = useRef<HTMLDivElement>(null);
  const moteur = useRef<Moteur3D | null>(null);
  const [voulu, setMode] = useState<Mode3D>('reel');
  const [etape, setEtape] = useState<Etape>('reel');
  const [grand, setGrand] = useState(false);
  const [erreur, setErreur] = useState(false);
  const mode: Mode3D = !ecoulement && voulu !== 'eclate' ? 'reel' : voulu;

  useEffect(() => {
    if (!canevas.current || !calque.current) return;
    try {
      const m = new Moteur3D(canevas.current, calque.current);
      m.onEtape = setEtape;
      moteur.current = m;
      return () => { moteur.current = null; m.dispose(); };
    } catch { setErreur(true); }
  }, []);
  const o = vanne?.ouverture ?? 0.5;
  useEffect(() => { moteur.current?.regler({ objets: [objet], mode, q: 0, h: 0, vitesse: 1, ouverture: o, temperatures: vanne?.temperatures }); }, [objet.id, mode, o, vanne?.temperatures.chaud, vanne?.temperatures.retour]);
  useEffect(() => {
    if (!grand) return;
    const sortir = (e: KeyboardEvent): void => { if (e.key === 'Escape') setGrand(false); };
    document.addEventListener('keydown', sortir);
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', sortir); document.body.style.overflow = ''; };
  }, [grand]);

  const modes: [Mode3D, string][] = ecoulement ? [['reel', 'Modèle'], ['eau', 'Écoulement'], ['eclate', 'Éclaté'], ['film', 'Film']] : [['reel', 'Modèle'], ['eclate', 'Éclaté']];
  const pct = Math.round(o * 100);
  const t = vanne && vanne.temperatures.retour + (vanne.temperatures.chaud - vanne.temperatures.retour) * o;
  return (
    <div className={`pmp-3d reg-3d ${grand ? 'pmp-3d-grand' : ''}`}>
      <canvas ref={canevas} className="pmp-canevas" role="img" aria-label={`Aperçu 3D : ${nom}`} />
      <div ref={calque} className="pmp-calque" aria-hidden="true" />
      {erreur && <p className="pmp-3d-erreur">L’aperçu 3D n’est pas disponible sur cet appareil. Le reste du configurateur fonctionne normalement.</p>}
      <div className="pmp-3d-haut">
        <div className="pmp-segments" role="group" aria-label="Type de vue">
          {modes.map(([id, l]) => <button key={id} type="button" aria-pressed={mode === id} className={mode === id ? 'on' : ''} onClick={() => setMode(id)}>{l}</button>)}
        </div>
      </div>
      <div className="pmp-3d-bas">
        {vanne && mode !== 'film' && mode !== 'eclate' ? (
          <label className="reg-ouverture">
            <span>{vanne.melange ? <>Départ <b>{Math.round(t ?? 0)} °C</b></> : <>Ouverture <b>{pct} %</b></>}</span>
            <input type="range" min={0} max={100} value={pct} aria-label="Ouverture de la vanne" aria-valuetext={`${pct} %`} onChange={(e) => vanne.onOuverture(Number(e.target.value) / 100)} />
          </label>
        ) : <span className="pmp-3d-legende">{etape === 'eau' && !vanne?.melange ? 'Trajet de l’eau dans la vanne' : LEGENDE[etape]}</span>}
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
