import type { DepartPompe } from '../pompes/PompesConfigurator';
import type { Saisie } from './calcul';
import Circulateur from './DimensionnementCirculateur';
import Relevage from './Relevage';
import type { SaisieRelevage } from './calculRelevage';
import '../pompes/pompes.css';
import './dimensionnement.css';

export type Calcul = 'circulateur' | 'relevage';
type Props = {
  calcul: Calcul;
  onCalcul: (c: Calcul) => void;
  circulateur: Saisie;
  onCirculateur: (s: Saisie) => void;
  relevage: SaisieRelevage;
  onRelevage: (s: SaisieRelevage) => void;
  puissanceProjet: number;
  onOuvrir: (d: DepartPompe) => void;
  onHome: () => void;
};

const CALCULS: [Calcul, string, string][] = [['circulateur', 'Débit et circulateur', 'Chauffage, eau glacée, bouclage ECS'], ['relevage', 'Pompe de relevage', 'Eaux claires, eaux usées, WC']];

/** Outil de dimensionnement : un onglet par calcul. */
export default function Dimensionnement({ calcul, onCalcul, circulateur, onCirculateur, relevage, onRelevage, puissanceProjet, onOuvrir, onHome }: Props): JSX.Element {
  return (
    <div className="config pmp dim">
      <div className="pmp-tete">
        <button type="button" className="btn btn-sm" onClick={onHome}>← Accueil</button>
        <h2>Outil de dimensionnement</h2>
      </div>
      <div className="pmp-categories dim-calculs" role="group" aria-label="Calcul">
        {CALCULS.map(([id, label, detail]) => <button key={id} type="button" aria-pressed={calcul === id} className={calcul === id ? 'on' : ''} onClick={() => onCalcul(id)}><b>{label}</b><span>{detail}</span></button>)}
      </div>
      {calcul === 'circulateur'
        ? <Circulateur saisie={circulateur} onSaisie={onCirculateur} puissanceProjet={puissanceProjet} onOuvrir={onOuvrir} />
        : <Relevage saisie={relevage} onSaisie={onRelevage} onOuvrir={onOuvrir} />}
    </div>
  );
}
