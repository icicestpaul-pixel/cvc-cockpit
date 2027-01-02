import { useMemo } from 'react';
import Nombre from '../pompes/Nombre';
import type { DepartPompe } from '../pompes/PompesConfigurator';
import { DIAMETRES_TUBE } from './calcul';
import Propositions, { Segments, fr } from './Propositions';
import { APPAREILS, EFFLUENTS, USAGES, V_MAXI, appareilsDe, calculerRelevage, debitReel, pompesRelevage, type Effluent, type SaisieRelevage, type UsageBatiment } from './calculRelevage';

type Props = { saisie: SaisieRelevage; onSaisie: (s: SaisieRelevage) => void; onOuvrir: (d: DepartPompe) => void };

/** Poste de relevage : débit, HMT, passage libre, puis ouverture de la fiche de la pompe au point calculé. */
export default function Relevage({ saisie: s, onSaisie, onOuvrir }: Props): JSX.Element {
  const r = useMemo(() => calculerRelevage(s), [s]);
  const listes = useMemo(() => ({ Wilo: pompesRelevage(s, r, 'Wilo'), Grundfos: pompesRelevage(s, r, 'Grundfos') }), [s, r]);
  const change = (patch: Partial<SaisieRelevage>): void => onSaisie({ ...s, ...patch });
  const e = EFFLUENTS[s.type];
  const claires = s.type === 'claires';
  const possibles = DIAMETRES_TUBE.filter((d) => d >= e.dnMini);
  const i = possibles.indexOf(r.dnConseil);
  const diametres = r.dn ? possibles.slice(Math.max(0, i - 2), i + 3) : [];

  return (
    <div className="dim-grille">
      <div className="dim-col">
        <section className="pmp-carte">
          <h3>Que faut-il relever ?</h3>
          <div className="dim-types" role="group" aria-label="Type d’eau">
            {(Object.keys(EFFLUENTS) as Effluent[]).map((t) => (
              <button key={t} type="button" aria-pressed={t === s.type} className={t === s.type ? 'on' : ''} onClick={() => change({ type: t, dn: 0, duo: t === 'vannes' ? true : s.type === 'vannes' ? false : s.duo })}><b>{EFFLUENTS[t].label}</b><span>{EFFLUENTS[t].detail}</span></button>
            ))}
          </div>
        </section>

        <section className="pmp-carte">
          <div className="pmp-carte-tete">
            <h3>Débit</h3>
            <Segments nom="Donnée connue" valeur={s.connu} choix={[['calcul', claires ? 'Je connais la surface' : 'Je connais les appareils'], ['debit', 'Je connais le débit']]} onChange={(connu) => change({ connu, q: connu === 'debit' ? s.q || r.arrivee : s.q })} />
          </div>
          {s.connu === 'debit' ? <div className="pmp-champs"><Nombre label="Débit à relever" unite="m³/h" valeur={s.q} min={0.05} max={500} invite="10" onChange={(q) => change({ q })} /></div>
            : claires ? (
              <>
                <div className="pmp-champs">
                  <Nombre label="Surface au sol ou en toiture" unite="m²" valeur={s.surface} min={1} max={100000} invite="100" onChange={(surface) => change({ surface })} />
                  <Nombre label="Pluie" unite="l/min/m²" valeur={s.pluie} min={0.1} max={20} onChange={(pluie) => change({ pluie })} />
                </div>
                <p className="pmp-note">3 l/min par m² en métropole (DTU 60.11). Pour un drainage ou une infiltration, saisissez le débit.</p>
              </>
            ) : (
              <>
                <label className="pmp-champ"><span>Bâtiment</span>
                  <select value={s.usage} onChange={(x) => change({ usage: x.target.value as UsageBatiment })}>
                    {(Object.keys(USAGES) as UsageBatiment[]).map((u) => <option key={u} value={u}>{USAGES[u].label}</option>)}
                  </select>
                </label>
                <div className="dim-appareils">
                  {appareilsDe(s.type).map((a) => <Nombre key={`${s.type}-${a}`} label={APPAREILS[a].label} unite="" valeur={s.appareils[a] ?? 0} max={1000} invite="0" onChange={(n) => change({ appareils: { ...s.appareils, [a]: Math.round(n) } })} />)}
                </div>
              </>
            )}
        </section>

        <section className="pmp-carte">
          <div className="pmp-carte-tete">
            <h3>Hauteur manométrique (HMT)</h3>
            <Segments nom="HMT" valeur={s.hmtConnue ? 'connue' : 'estimer'} choix={[['estimer', 'La calculer'], ['connue', 'Je la connais']]} onChange={(v) => change({ hmtConnue: v === 'connue', h: v === 'connue' ? s.h || r.hmt : s.h })} />
          </div>
          <div className="pmp-champs">
            {s.hmtConnue && <Nombre label="HMT" unite="m" valeur={s.h} min={0.1} max={100} invite="5" onChange={(h) => change({ h })} />}
            <Nombre label={s.hmtConnue ? 'Dont dénivelé' : 'Dénivelé à franchir'} unite="m" valeur={s.denivele} min={0.1} max={100} invite="3" onChange={(denivele) => change({ denivele })} />
            {!s.hmtConnue && <Nombre label="Longueur du refoulement" unite="m" valeur={s.longueur} max={5000} invite="10" onChange={(longueur) => change({ longueur })} />}
          </div>
          <p className="pmp-note">Dénivelé : du niveau bas de l’eau dans la fosse jusqu’au point le plus haut du tube de refoulement.</p>
          {r.dn > 0 && (
            <div className="dim-dn">
              <span>Tube de refoulement</span>
              <div className="pmp-pilules" role="group" aria-label="Diamètre du refoulement">
                {(diametres.includes(r.dn) ? diametres : [r.dn, ...diametres]).map((d) => (
                  <button key={d} type="button" aria-pressed={d === r.dn} className={d === r.dn ? 'on' : ''} onClick={() => change({ dn: d === r.dnConseil ? 0 : d })}>DN {d}{d === r.dnConseil ? ' conseillé' : ''}</button>
                ))}
              </div>
              {s.type === 'vannes' && <p className="pmp-note">DN 80 au minimum quand des WC sont raccordés (NF EN 12056-4).</p>}
            </div>
          )}
          {!s.hmtConnue && (
            <details className="pmp-table dim-pertes">
              <summary>Ajuster les pertes de charge</summary>
              <div className="pmp-champs">
                <Nombre label="Nombre de coudes" unite="" valeur={s.coudes} max={100} onChange={(coudes) => change({ coudes })} />
                <Nombre label="Marge sur les pertes" unite="%" valeur={s.marge} max={100} onChange={(marge) => change({ marge })} />
              </div>
              <p className="pmp-note">Un clapet à boule, une vanne et la sortie du tube sont déjà comptés.</p>
            </details>
          )}
        </section>
      </div>

      <div className="dim-col">
        <section className="pmp-carte dim-resultat" aria-live="polite">
          <dl>
            <div><dt>Débit pompe</dt><dd>{r.q > 0 ? fr(r.q) : '-'}<small>m³/h</small></dd></div>
            <div><dt>HMT</dt><dd>{r.hmt > 0 ? fr(r.hmt) : '-'}<small>m</small></dd></div>
            <div><dt>Refoulement</dt><dd>{r.dn > 0 ? `DN ${r.dn}` : '-'}{r.dn > 0 && <small>{fr(r.v, 2)} m/s</small>}</dd></div>
          </dl>
          {r.manque && <p className="dim-manque">{r.manque}</p>}
          {r.releve && <p className="dim-info">Il arrive {fr(r.arrivee)} m³/h à la fosse. La pompe doit débiter {fr(r.q)} m³/h pour garder 0,7 m/s dans le DN {r.dn} et éviter les dépôts.</p>}
          {r.v > V_MAXI && <p className="pmp-etat pmp-etat-attention">Plus de 2,3 m/s dans le DN {r.dn} : choisissez un tube plus gros.</p>}
          {r.hmt > 0 && !s.hmtConnue && !r.manque && (
            <details className="pmp-table">
              <summary>Détail du calcul</summary>
              <table><tbody>
                <tr><th scope="row">Débit qui arrive à la fosse</th><td>{fr(r.arrivee)} m³/h</td></tr>
                <tr><th scope="row">Dénivelé</th><td>{fr(r.geo)} m</td></tr>
                <tr><th scope="row">{fr(Math.max(s.longueur, s.denivele), 0)} m de tube à {fr(r.paM, 0)} Pa/m</th><td>{fr(r.tubes, 2)} m</td></tr>
                <tr><th scope="row">Clapet, vanne, sortie et {fr(s.coudes, 0)} coudes</th><td>{fr(r.singularites, 2)} m</td></tr>
                <tr><th scope="row">Marge de {fr(s.marge)} % sur les pertes</th><td>{fr(r.marge, 2)} m</td></tr>
                <tr><th scope="row">Total</th><td>{fr(r.hmt)} m</td></tr>
              </tbody></table>
              <p className="pmp-note">Estimation de pré-dimensionnement, à confirmer avec le plan du poste.</p>
            </details>
          )}
        </section>

        {r.hmt > 0 && !r.manque && (
          <Propositions
            listes={listes} q={r.q} h={r.hmt} hgeo={r.geo} bouton="Ouvrir cette pompe" titre="Pompes adaptées" titreVide="Aucune pompe adaptée"
            vide={<>Aucune pompe du catalogue ne tient {fr(r.q)} m³/h à {fr(r.hmt)} m avec un passage de {e.passage} mm. Essayez un autre diamètre{s.tension === 'toutes' ? '' : ' ou une autre alimentation'}, ou consultez le fabricant.</>}
            reglage={<Segments nom="Alimentation" valeur={s.tension} choix={[['toutes', 'Toutes'], ['mono', '230 V'], ['tri', '400 V']]} onChange={(tension) => change({ tension })} />}
            detail={(x) => {
              const reel = debitReel(x, r);
              return [`passage ${x.pompe.passage} mm`, x.pompe.flotteur ? 'avec flotteur' : 'sans flotteur', reel ? `débitera environ ${fr(reel)} m³/h` : ''].filter(Boolean).join(' · ');
            }}
            note={(
              <div className="dim-poste">
                <Segments nom="Nombre de pompes" valeur={s.duo ? 'deux' : 'une'} choix={[['une', 'Poste à 1 pompe'], ['deux', 'Poste à 2 pompes']]} onChange={(v) => change({ duo: v === 'deux' })} />
                <p className="pmp-note">{s.duo ? 'Chaque pompe tient seule le débit : la seconde est en secours.' : 'Sans secours : l’évacuation s’arrête si la pompe tombe en panne.'}</p>
              </div>
            )}
            onOuvrir={(p) => onOuvrir({ pompeId: p.id, q: r.q, h: r.hmt, hgeo: r.geo, duo: s.duo, repere: 'Relevage' })}
          />
        )}
      </div>
    </div>
  );
}
