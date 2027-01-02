import { useMemo, useState } from 'react';
import CourbePompe from '../pompes/CourbePompe';
import Nombre from '../pompes/Nombre';
import { VignettePompe } from '../pompes/PompeVue3D';
import type { DepartPompe } from '../pompes/PompesConfigurator';
import { LIBELLE_FIAB } from '../pompes/courbes';
import type { Marque, Pompe } from '../pompes/donnees';
import { libelleTension } from '../pompes/regles';
import type { PropositionPompe } from '../regulation/reseaux';
import { APPLICATIONS, DIAMETRES_TUBE, POSTES, calculer, circulateurs, doublePossible, saisieInitiale, vitesseTube, type Application, type PosteId, type Saisie } from './calcul';
import '../pompes/pompes.css';
import './dimensionnement.css';

type Props = {
  saisie: Saisie;
  onSaisie: (s: Saisie) => void;
  /** Puissance des chaudières du projet, 0 sans chaudière. */
  puissanceProjet: number;
  onOuvrir: (d: DepartPompe) => void;
  onHome: () => void;
};

const fr = (n: number, d = 1): string => n.toLocaleString('fr-FR', { maximumFractionDigits: d });
const MARQUES: Marque[] = ['Wilo', 'Grundfos'];

function Segments<T extends string>({ nom, valeur, choix, onChange }: { nom: string; valeur: T; choix: [T, string][]; onChange: (v: T) => void }): JSX.Element {
  return (
    <div className="pmp-segments pmp-clair" role="group" aria-label={nom}>
      {choix.map(([v, l]) => <button key={v} type="button" aria-pressed={v === valeur} className={v === valeur ? 'on' : ''} onClick={() => onChange(v)}>{l}</button>)}
    </div>
  );
}

/** Débit, HMT puis circulateur : chaque proposition ouvre la fiche du modèle, réglée sur le point calculé. */
export default function DimensionnementCirculateur({ saisie: s, onSaisie, puissanceProjet, onOuvrir, onHome }: Props): JSX.Element {
  const [choisis, setChoisis] = useState<Partial<Record<Marque, string>>>({});
  const r = useMemo(() => calculer(s), [s]);
  const listes = useMemo(() => ({ Wilo: circulateurs(s, r, 'Wilo'), Grundfos: circulateurs(s, r, 'Grundfos') }), [s, r]);
  const change = (patch: Partial<Saisie>): void => onSaisie({ ...s, ...patch });
  const poste = (id: PosteId, patch: Partial<Saisie['postes'][PosteId]>): void => change({ postes: { ...s.postes, [id]: { ...s.postes[id], ...patch } } });
  const changerType = (type: Application): void => {
    if (type === s.type) return;
    const neuf = saisieInitiale(type, s);
    // Boucle entière d'un côté, distance à l'émetteur de l'autre : la longueur ne se transpose pas.
    if ((type === 'bouclage') !== (s.type === 'bouclage')) neuf.longueur = 0;
    onSaisie({ ...neuf, double: neuf.double && doublePossible(type) });
  };

  const a = APPLICATIONS[s.type];
  const boucle = s.type === 'bouclage';
  const retenu = (m: Marque): PropositionPompe | undefined => listes[m].find((x) => x.pompe.id === choisis[m]) ?? listes[m][0];
  const [wilo, grundfos] = [retenu('Wilo'), retenu('Grundfos')];
  const meilleur = [listes.Wilo[0], listes.Grundfos[0]].filter(Boolean).sort((x, y) => x.score - y.score)[0]?.pompe.id;
  const trouve = Boolean(wilo || grundfos);
  const ouvrir = (p: Pompe): void => onOuvrir({ pompeId: p.id, q: r.q, h: r.hmt, repere: a.label });
  const i = DIAMETRES_TUBE.indexOf(r.dnConseil);
  const diametres = r.dnConseil ? DIAMETRES_TUBE.slice(Math.max(0, i - 2), i + 3) : [];

  return (
    <div className="config pmp dim">
      <div className="pmp-tete">
        <button type="button" className="btn btn-sm" onClick={onHome}>← Accueil</button>
        <h2>Débit et circulateur</h2>
      </div>

      <div className="dim-grille">
        <div className="dim-col">
          <section className="pmp-carte">
            <h3>Que dessert le circulateur ?</h3>
            <div className="dim-types" role="group" aria-label="Type de circuit">
              {(Object.keys(APPLICATIONS) as Application[]).map((t) => (
                <button key={t} type="button" aria-pressed={t === s.type} className={t === s.type ? 'on' : ''} onClick={() => changerType(t)}><b>{APPLICATIONS[t].label}</b><span>{APPLICATIONS[t].detail}</span></button>
              ))}
            </div>
          </section>

          <section className="pmp-carte">
            <div className="pmp-carte-tete">
              <h3>Débit</h3>
              <Segments nom="Donnée connue" valeur={s.connu} choix={[['puissance', boucle ? 'Je connais la boucle' : 'Je connais la puissance'], ['debit', 'Je connais le débit']]} onChange={(connu) => change({ connu, q: connu === 'debit' ? s.q || r.q : s.q })} />
            </div>
            <div className="pmp-champs">
              {s.connu === 'debit' ? <Nombre label="Débit" unite="m³/h" valeur={s.q} min={0.05} max={1200} invite="4,3" onChange={(q) => change({ q })} />
                : boucle ? (
                  <>
                    <Nombre label="Longueur de la boucle, aller et retour" unite="m" valeur={s.longueur} min={1} max={5000} invite="200" onChange={(longueur) => change({ longueur })} />
                    <Nombre label="Pertes du tube calorifugé" unite="W/m" valeur={s.wm} min={1} max={100} onChange={(wm) => change({ wm })} />
                  </>
                ) : <Nombre label="Puissance" unite="kW" valeur={s.kW} min={0.1} max={20000} invite="100" onChange={(kW) => change({ kW })} />}
              <Nombre label="Départ" unite="°C" valeur={s.te} min={1} max={111} onChange={(te) => change({ te })} />
              <Nombre label="Retour" unite="°C" valeur={s.ts} min={1} max={111} onChange={(ts) => change({ ts })} />
            </div>
            {puissanceProjet > 0 && s.connu === 'puissance' && !boucle && s.type !== 'froid' && s.kW !== puissanceProjet && (
              <button type="button" className="pmp-lien dim-gauche" onClick={() => change({ kW: puissanceProjet })}>Reprendre les {fr(puissanceProjet)} kW de la chaudière du projet</button>
            )}
            {s.type === 'froid' && <label className="pmp-case"><input type="checkbox" checked={s.glycol} onChange={(e) => change({ glycol: e.target.checked })} />Eau glycolée à 30 %</label>}
            {r.erreur && <p className="pmp-etat pmp-etat-alerte">{r.erreur}</p>}
          </section>

          <section className="pmp-carte">
            <div className="pmp-carte-tete">
              <h3>Hauteur manométrique (HMT)</h3>
              <Segments nom="HMT" valeur={s.hmtConnue ? 'connue' : 'estimer'} choix={[['estimer', 'L’estimer'], ['connue', 'Je la connais']]} onChange={(v) => change({ hmtConnue: v === 'connue', h: v === 'connue' ? s.h || r.hmt : s.h })} />
            </div>
            {s.hmtConnue ? (
              <div className="pmp-champs"><Nombre label="HMT" unite="m" valeur={s.h} min={0.1} max={160} invite="5" onChange={(h) => change({ h })} /></div>
            ) : (
              <>
                {(!boucle || s.connu === 'debit') && (
                  <div className="pmp-champs">
                    <Nombre label={boucle ? 'Longueur de la boucle, aller et retour' : 'Distance jusqu’à l’émetteur le plus éloigné'} unite="m" valeur={s.longueur} min={1} max={5000} invite={boucle ? '200' : '50'} onChange={(longueur) => change({ longueur })} />
                  </div>
                )}
                <p className="pmp-note">{boucle ? 'Seul le retour est compté : l’aller, plus gros, ne perd presque rien au débit de bouclage.' : 'Mesurez le tube dans un seul sens : l’aller et le retour sont comptés automatiquement.'}</p>
                {r.dn > 0 && (
                  <div className="dim-dn">
                    <span>Tube acier</span>
                    <div className="pmp-pilules" role="group" aria-label="Diamètre du tube">
                      {(diametres.includes(r.dn) ? diametres : [r.dn, ...diametres]).map((d) => (
                        <button key={d} type="button" aria-pressed={d === r.dn} className={d === r.dn ? 'on' : ''} onClick={() => change({ dn: d === r.dnConseil ? 0 : d })}>DN {d}{d === r.dnConseil ? ' conseillé' : ''}</button>
                      ))}
                    </div>
                  </div>
                )}
                <details className="pmp-table dim-pertes">
                  <summary>Ajuster les pertes de charge</summary>
                  <p className="pmp-note">Valeurs usuelles, à remplacer par celles de vos fiches produits si vous les avez.</p>
                  {(Object.keys(s.postes) as PosteId[]).map((id) => (
                    <div key={id} className="dim-perte">
                      <label className="pmp-case"><input type="checkbox" checked={s.postes[id].actif} onChange={(e) => poste(id, { actif: e.target.checked })} />{id === 'emetteur' ? a.emetteur : POSTES[id]}</label>
                      <Nombre label={`Perte de charge : ${id === 'emetteur' ? a.emetteur : POSTES[id]}`} unite="kPa" valeur={s.postes[id].kPa} max={500} onChange={(kPa) => poste(id, { kPa, actif: kPa > 0 })} />
                    </div>
                  ))}
                  <div className="pmp-champs">
                    <Nombre label="Coudes, tés et vannes" unite="%" valeur={s.singularites} max={300} onChange={(singularites) => change({ singularites })} />
                    <Nombre label="Marge de sécurité" unite="%" valeur={s.marge} max={100} onChange={(marge) => change({ marge })} />
                  </div>
                </details>
              </>
            )}
          </section>
        </div>

        <div className="dim-col">
          <section className="pmp-carte dim-resultat" aria-live="polite">
            <dl>
              <div><dt>Débit</dt><dd>{r.q > 0 ? fr(r.q, 2) : '-'}<small>m³/h</small></dd></div>
              <div><dt>{s.hmtConnue ? 'HMT' : 'HMT estimée'}</dt><dd>{r.hmt > 0 ? fr(r.hmt) : '-'}<small>m</small></dd></div>
              <div><dt>Tuyauterie</dt><dd>{r.dn > 0 ? `DN ${r.dn}` : '-'}{r.dn > 0 && <small>{fr(r.v, 2)} m/s</small>}</dd></div>
            </dl>
            {(r.manque || r.erreur) && <p className="dim-manque">{r.manque ?? r.erreur}</p>}
            {r.dn > 0 && r.v > 1.5 && <p className="pmp-etat pmp-etat-attention">Vitesse élevée dans le DN {r.dn} : risque de bruit. Le DN {r.dnConseil} est conseillé ({fr(vitesseTube(r.q, r.dnConseil), 2)} m/s).</p>}
            {boucle && r.dn > 0 && r.v < 0.2 && <p className="pmp-etat pmp-etat-attention">Vitesse inférieure à 0,2 m/s au retour : augmentez le débit ou réduisez le diamètre pour éviter la stagnation.</p>}
            {r.hmt > 0 && !s.hmtConnue && (
              <details className="pmp-table">
                <summary>Détail du calcul</summary>
                <table><tbody>
                  <tr><th scope="row">{fr(r.metres, 0)} m de tube à {fr(r.paM, 0)} Pa/m</th><td>{fr(r.tubes)} kPa</td></tr>
                  <tr><th scope="row">Coudes, tés et vannes</th><td>{fr(r.singularites)} kPa</td></tr>
                  <tr><th scope="row">Équipements</th><td>{fr(r.equipements)} kPa</td></tr>
                  <tr><th scope="row">Marge de {fr(s.marge)} %</th><td>{fr(r.marge)} kPa</td></tr>
                  <tr><th scope="row">Total</th><td>{fr(r.tubes + r.singularites + r.equipements + r.marge)} kPa, soit {fr(r.hmt)} m</td></tr>
                </tbody></table>
                <p className="pmp-note">Estimation de pré-dimensionnement, à confirmer par le calcul du réseau.</p>
              </details>
            )}
          </section>

          {r.hmt > 0 && !r.manque && !r.erreur && (
            <section className="pmp-carte">
              <div className="pmp-carte-tete">
                <h3>{trouve ? 'Circulateurs adaptés' : 'Aucun circulateur adapté'}</h3>
                {doublePossible(s.type) && <Segments nom="Type de pompe" valeur={s.double ? 'double' : 'simple'} choix={[['simple', 'Simple'], ['double', 'Double']]} onChange={(v) => change({ double: v === 'double' })} />}
              </div>
              {!trouve && <p className="pmp-etat pmp-etat-attention">Aucun modèle du catalogue ne tient {fr(r.q, 2)} m³/h à {fr(r.hmt)} m. Essayez un tube plus gros{s.double ? ' ou une pompe simple' : ''}, ou répartissez le débit sur deux circuits.</p>}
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
                        <p><b>{fr(x.dispo)} m</b> disponibles pour {fr(r.hmt)} m</p>
                        {p.fiab === 'estimee' && <p>{LIBELLE_FIAB.estimee[0]}, à confirmer</p>}
                        <span className={`pmp-code ${p.code ? '' : 'pmp-code-vide'}`}>{p.code || (p.consult ? 'Sur consultation' : 'Code à compléter')}</span>
                        <button type="button" className="btn pmp-btn" onClick={() => ouvrir(p)}>Ouvrir ce circulateur</button>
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
              {s.type === 'froid' && trouve && <p className="pmp-note">Eau glacée{s.glycol ? ' glycolée : la viscosité réduit un peu la hauteur de la pompe.' : ' :'} {s.glycol ? 'Vérifiez' : 'vérifiez'} sur la fiche du fabricant la température minimale du fluide.</p>}
            </section>
          )}

          {(wilo || grundfos) && (
            <section className="pmp-carte">
              <h3>Point de fonctionnement</h3>
              <CourbePompe pompe={(wilo ?? grundfos)!.pompe} equivalent={wilo ? grundfos?.pompe : undefined} point={{ q: r.q, h: r.hmt }} hgeo={0} />
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
