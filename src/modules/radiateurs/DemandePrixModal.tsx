import { useState } from 'react';
import type { BomLine } from '../../core/types';
import { parMarque, telechargerDemande, type DemandePrix } from './demandePrix';
import type { CatalogueRadiateurs, ChoixRadiateur } from './regles';

type Props = {
  projet: string; lignes: BomLine[]; radiateurs: ChoixRadiateur[]; cat: CatalogueRadiateurs | null;
  demande: DemandePrix; onChange: (d: DemandePrix) => void; onClose: () => void;
};
const CHAMPS: [Exclude<keyof DemandePrix, 'sans' | 'message'>, string][] = [
  ['entreprise', 'Ton entreprise'], ['fournisseur', 'Fournisseur'], ['contact', 'Ton contact (nom, téléphone ou e-mail)'],
  ['avant', 'Réponse souhaitée avant le'], ['lieu', 'Lieu de livraison'],
];

export default function DemandePrixModal({ projet, lignes, radiateurs, cat, demande, onChange, onClose }: Props): JSX.Element {
  const [etat, setEtat] = useState('');
  const groupes = parMarque(lignes);
  const n = groupes.filter(([b]) => !demande.sans.includes(b)).reduce((t, [, l]) => t + l.length, 0);
  const faire = async (): Promise<void> => {
    setEtat('Préparation…');
    try { await telechargerDemande(projet, lignes, radiateurs, cat, demande); setEtat('Demande de prix enregistrée.'); } catch (e) { console.error(e); setEtat('Le PDF n’a pas pu être préparé. Réessaie.'); }
  };
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head"><h2>Demande de prix</h2><button type="button" className="btn btn-ghost btn-sm" onClick={onClose}>Fermer</button></div>
        <p className="hint">Le PDF reprend toutes les références du listing, avec des colonnes de prix vides à remplir par le fournisseur.</p>
        <div className="rad-deux">
          {CHAMPS.map(([k, l]) => <label key={k} className="rad-champ"><span>{l}</span><input id={`dp-${k}`} type={k === 'avant' ? 'date' : 'text'} value={demande[k]} onChange={(e) => onChange({ ...demande, [k]: e.target.value })} /></label>)}
        </div>
        <label className="rad-champ"><span>Message</span><textarea id="dp-message" rows={2} value={demande.message} onChange={(e) => onChange({ ...demande, message: e.target.value })} /></label>
        <div className="question"><div className="question-title">Marques à inclure</div>
          {groupes.map(([b, l]) => <label key={b} className="rad-marque"><input type="checkbox" checked={!demande.sans.includes(b)} onChange={(e) => onChange({ ...demande, sans: e.target.checked ? demande.sans.filter((x) => x !== b) : [...demande.sans, b] })} /> {b} ({l.length})</label>)}
        </div>
        <button type="button" id="dp-pdf" className="btn btn-primary" disabled={n === 0 || etat === 'Préparation…'} onClick={() => void faire()}>Enregistrer le PDF ({n} ligne{n > 1 ? 's' : ''})</button>
        {etat && <p className="hint" role="status">{etat}</p>}
      </div>
    </div>
  );
}
