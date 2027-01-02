import { useState, type ReactNode } from 'react';
import { VignettePompe } from '../pompes/PompeVue3D';
import CourbePompe from '../pompes/CourbePompe';
import { LIBELLE_FIAB } from '../pompes/courbes';
import type { Marque, Pompe } from '../pompes/donnees';
import { libelleTension } from '../pompes/regles';
import type { PropositionPompe } from '../regulation/reseaux';

export const fr = (n: number, d = 1): string => n.toLocaleString('fr-FR', { maximumFractionDigits: d });
const MARQUES: Marque[] = ['Wilo', 'Grundfos'];

export function Segments<T extends string>({ nom, valeur, choix, onChange }: { nom: string; valeur: T; choix: [T, string][]; onChange: (v: T) => void }): JSX.Element {
  return (
    <div className="pmp-segments pmp-clair" role="group" aria-label={nom}>
      {choix.map(([v, l]) => <button key={v} type="button" aria-pressed={v === valeur} className={v === valeur ? 'on' : ''} onClick={() => onChange(v)}>{l}</button>)}
    </div>
  );
}

type Props = {
  listes: Record<Marque, PropositionPompe[]>;
  q: number; h: number; hgeo?: number;
  titre: string; titreVide: string; vide: ReactNode;
  bouton: string;
  reglage?: ReactNode; note?: ReactNode;
  /** Ligne propre au métier sous le modèle. */
  detail?: (x: PropositionPompe) => string;
  onOuvrir: (p: Pompe) => void;
};

/** Meilleur modèle Wilo et Grundfos au point calculé, autres gammes, puis courbes. */
export default function Propositions({ listes, q, h, hgeo = 0, titre, titreVide, vide, bouton, reglage, note, detail, onOuvrir }: Props): JSX.Element {
  const [choisis, setChoisis] = useState<Partial<Record<Marque, string>>>({});
  const retenu = (m: Marque): PropositionPompe | undefined => listes[m].find((x) => x.pompe.id === choisis[m]) ?? listes[m][0];
  const [wilo, grundfos] = [retenu('Wilo'), retenu('Grundfos')];
  const meilleur = [listes.Wilo[0], listes.Grundfos[0]].filter(Boolean).sort((x, y) => x.score - y.score)[0]?.pompe.id;
  const trouve = Boolean(wilo || grundfos);
  return (
    <>
      <section className="pmp-carte">
        <div className="pmp-carte-tete"><h3>{trouve ? titre : titreVide}</h3>{reglage}</div>
        {!trouve && <p className="pmp-etat pmp-etat-attention">{vide}</p>}
        {trouve && (
          <div className="dim-pompes">
            {MARQUES.map((m) => {
              const x = m === 'Wilo' ? wilo : grundfos;
              if (!x) return <p key={m} className="pmp-note dim-pompe">Aucun modèle {m} du catalogue ne tient ce point.</p>;
              const p = x.pompe;
              return (
                <article key={m} className={`dim-pompe ${p.id === meilleur ? 'dim-meilleur' : ''}`}>
                  {p.id === meilleur && <span className="pmp-verdict pmp-verdict-ok">Le mieux adapté</span>}
                  <VignettePompe pompe={p} />
                  <h4>{m} {p.nom}</h4>
                  <p>{[p.racc, p.entraxe ? `${p.entraxe} mm` : '', libelleTension(p)].filter(Boolean).join(' · ')}</p>
                  {detail && <p>{detail(x)}</p>}
                  <p><b>{fr(x.dispo)} m</b> disponibles pour {fr(h)} m</p>
                  {p.fiab === 'estimee' && <p>{LIBELLE_FIAB.estimee[0]}, à confirmer</p>}
                  <span className={`pmp-code ${p.code ? '' : 'pmp-code-vide'}`}>{p.code || (p.consult ? 'Sur consultation' : 'Code à compléter')}</span>
                  <button type="button" className="btn pmp-btn" onClick={() => onOuvrir(p)}>{bouton}</button>
                  {listes[m].length > 1 && (
                    <div className="pmp-autres" role="group" aria-label={`Modèles ${m}`}>
                      {listes[m].map((o) => <button key={o.pompe.id} type="button" aria-pressed={o === x} className={o === x ? 'on' : ''} onClick={() => setChoisis({ ...choisis, [m]: o.pompe.id })}><b>{o.pompe.nom}</b><small>{o.pompe.consult ? 'sur consultation' : `${fr(o.dispo)} m`}</small></button>)}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
        {trouve && note}
      </section>
      {(wilo || grundfos) && (
        <section className="pmp-carte">
          <h3>Point de fonctionnement</h3>
          <CourbePompe pompe={(wilo ?? grundfos)!.pompe} equivalent={wilo ? grundfos?.pompe : undefined} point={{ q, h }} hgeo={hgeo} />
        </section>
      )}
    </>
  );
}
