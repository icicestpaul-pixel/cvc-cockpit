import type { ActionChaufferie, Analyse } from './chaufferie';
import './regulation.css';

type Props = { analyse: Analyse; onAction: (a: ActionChaufferie) => void; compact?: boolean; vide?: string };

/** Contrôle de la chaufferie : ce qui manque, ce qui est conseillé, ajout en un clic. */
export default function Chaufferie({ analyse, onAction, compact = false, vide }: Props): JSX.Element | null {
  const { points, reseaux } = analyse;
  if (!points.length && !vide) return null;
  const n = points.filter((p) => p.niveau === 'action').length;
  return (
    <section className={`chf ${compact ? 'chf-compact' : ''}`} aria-label="Contrôle de la chaufferie">
      <div className="chf-tete">
        <h3>Ma chaufferie</h3>
        {points.length > 0 && <span className={n || !reseaux.length ? 'chf-compte' : 'chf-compte chf-bon'}>{n ? `${n} point${n > 1 ? 's' : ''} à compléter` : reseaux.length ? 'Tout est relié' : 'À compléter'}</span>}
      </div>
      {!compact && reseaux.length > 0 && (
        <ul className="chf-reseaux">
          {reseaux.map((r, i) => (
            <li key={`${r.nom}-${i}`}><b>{r.nom}</b>{r.direct ? <span className="oui">Direct, sans vanne</span> : <><span className={r.choix ? 'oui' : ''}>Vanne 3 voies</span><span className={r.choix?.servo ? 'oui' : ''}>Servomoteur</span></>}<span className={r.pompe ? 'oui' : ''}>Circulateur</span></li>
          ))}
        </ul>
      )}
      {points.length === 0 && <p className="pmp-note">{vide}</p>}
      <ul className="chf-points">
        {points.map((p) => (
          <li key={p.id} className={`chf-${p.niveau}`}>
            <div><b>{p.titre}</b><p>{p.detail}</p></div>
            {p.actions.length > 0 && <div className="chf-actions">{p.actions.map((a, i) => <button key={a.label} type="button" className={`btn btn-sm ${i === 0 ? 'chf-btn' : ''}`} onClick={() => onAction(a)}>{a.label}</button>)}</div>}
          </li>
        ))}
      </ul>
    </section>
  );
}
