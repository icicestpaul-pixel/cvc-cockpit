import { useState } from 'react';
import { MarqueLogo } from '../../MarqueLogo';
import RadiateursConfigurator from './RadiateursConfigurator';
import { fabricantDe, type CatalogueRadiateurs, type ChoixRadiateur, type Fabricant } from './regles';

type Props = {
  cat: CatalogueRadiateurs;
  liste: ChoixRadiateur[];
  onChange: (liste: ChoixRadiateur[], codes: string[]) => void;
  onHome: () => void;
  onDemande: () => void;
  onDevis: () => void;
};

const FABRICANTS: { nom: Fabricant; gammes: string[]; texte: string }[] = [
  { nom: 'Finimetal', gammes: ['Reggane 3010 Compact', 'Lamella'], texte: 'Panneau acier horizontal et radiateur plissé à l’élément.' },
  { nom: 'Brugman', gammes: ['Casual', 'Centric', 'Vertical'], texte: 'Panneaux nervurés, lisses ou à lignes, raccord latéral, bas à droite ou central, et verticaux jusqu’à 2200 mm.' },
];

/** Espace radiateurs : la marque d'abord, puis le configurateur de cette marque. */
export default function RadiateursEspace(props: Props): JSX.Element {
  const [fab, setFab] = useState<Fabricant | null>(null);
  const [initial, setInitial] = useState<ChoixRadiateur | undefined>();
  const { cat, liste, onHome, onDevis } = props;
  const compte = (f: Fabricant): number => liste.reduce((n, e) => {
    const m = cat.tailles.get(e.code)?.m;
    return n + (m && fabricantDe(m) === f ? e.qty : 0);
  }, 0);

  if (fab) {
    return (
      <RadiateursConfigurator
        key={`${fab}-${initial?.id ?? ''}-${initial?.code ?? ''}`}
        {...props}
        fab={fab}
        initial={initial}
        onMarque={() => { setInitial(undefined); setFab(null); }}
        onAutreMarque={(r, f) => { setInitial(r); setFab(f); }}
      />
    );
  }
  return (
    <div className="radx">
      <div className="radx-barre">
        <button type="button" className="radx-btn radx-btn-gris" onClick={onHome}>← Accueil</button>
        <div className="radx-choix-entete">
          <h2>Radiateurs : choisissez la marque</h2>
          <p className="radx-discret">Le configurateur s’ouvre ensuite sur les modèles de cette marque.</p>
        </div>
        {liste.length > 0 && <button type="button" className="radx-btn radx-btn-noir" onClick={onDevis}>Voir le listing</button>}
      </div>
      <div className="radx-fabricants">
        {FABRICANTS.map((f) => {
          const n = compte(f.nom);
          const absent = !cat.modeles.some((m) => fabricantDe(m) === f.nom);
          return (
            <button key={f.nom} type="button" className="radx-fabricant" disabled={absent} onClick={() => { setInitial(undefined); setFab(f.nom); }}>
              <span className="radx-fabricant-logo"><MarqueLogo marque={f.nom} /></span>
              <span className="radx-fabricant-nom">{f.nom}</span>
              <span className="radx-fabricant-texte">{f.texte}</span>
              <span className="radx-tags">{f.gammes.map((g) => <span key={g} className="radx-badge radx-badge-gris">{g}</span>)}</span>
              <span className="radx-fabricant-pied">
                <span>{absent ? 'Catalogue indisponible' : 'Ouvrir le configurateur →'}</span>
                {n > 0 && <span className="radx-badge radx-badge-vert">{n} dans le projet</span>}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
