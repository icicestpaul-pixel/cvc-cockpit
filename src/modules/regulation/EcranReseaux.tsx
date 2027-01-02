import { useState } from 'react';
import Nombre from '../pompes/Nombre';
import { VignettePompe, Vignette3D } from '../pompes/PompeVue3D';
import type { Marque, Pompe } from '../pompes/donnees';
import { pompeDe } from '../pompes/regles';
import { maxV3vCircuits } from '../chaudieres-atlantic/rules';
import type { EtatChaufferie, Modif } from './chaufferie';
import { SERVO_PAR_ID } from './donnees';
import { objetVanne } from './objets3d';
import { fr } from './regles';
import {
  TYPES, aReprendre, appliquer, auProjet, complet, debitReseau, kwReseau, modifier, nouveauReseau, reprendre, resoudre, retirer, synchroniser,
  type ReseauChauffage, type TypeReseau,
} from './reseaux';
import './regulation.css';
import '../pompes/pompes.css';
import './reseaux.css';

type Props = { etat: EtatChaufferie; onModif: (m: Modif) => void };

const autre = (m: Marque): Marque => (m === 'Wilo' ? 'Grundfos' : 'Wilo');
const Code = ({ p }: { p: Pompe }): JSX.Element => <span className={`pmp-code ${p.code ? '' : 'pmp-code-vide'}`}>{p.code || (p.consult ? 'Sur consultation' : 'Code à compléter')}</span>;

/** Choix entre deux valeurs, présenté en segments. */
function Segments<T extends string>({ nom, valeur, choix, onChange }: { nom: string; valeur: T; choix: [T, string][]; onChange: (v: T) => void }): JSX.Element {
  return (
    <div className="pmp-segments pmp-clair" role="group" aria-label={nom}>
      {choix.map(([v, l]) => <button key={v} type="button" aria-pressed={v === valeur} className={v === valeur ? 'on' : ''} onClick={() => onChange(v)}>{l}</button>)}
    </div>
  );
}

/** Réseaux de chauffage un par un : débit et HMT, puis circulateur et vanne 3 voies proposés. */
export default function Reseaux({ etat, onModif }: Props): JSX.Element {
  const liste = etat.reseaux;
  const [ouvert, setOuvert] = useState(() => (liste.find((r) => !complet(r, auProjet(etat, r.id))) ?? liste[0])?.id ?? '');
  const ch = etat.chaudiere;
  const prevus = Math.max(0, (ch?.v3vCircuits ?? 0) - liste.filter((r) => r.melange).length);
  const reprise = aReprendre(etat);
  const puissance = ch ? ch.kW * ch.qty : 0;
  const somme = liste.reduce((n, r) => n + synchroniser(r, etat).kW, 0);
  const melanges = liste.filter((r) => r.melange).length;

  const ajouter = (type: TypeReseau, nb = 1): void => {
    const neufs: ReseauChauffage[] = [];
    for (let i = 0; i < nb; i += 1) neufs.push(nouveauReseau(type, etat, [...liste, ...neufs], nb - i));
    onModif({ reseaux: [...liste, ...neufs] });
    setOuvert(neufs[0].id);
  };

  return (
    <section className="card pmp reg res">
      <div>
        <h2>Réseaux de chauffage</h2>
        <p className="hint">Pour chaque réseau, indiquez le débit et la HMT : le circulateur et la vanne 3 voies sont proposés, puis placés dans la chaufferie.</p>
      </div>
      {puissance > 0 && liste.length > 0 && (
        <p className={`pmp-etat ${somme > puissance * 1.02 ? 'pmp-etat-attention' : 'pmp-etat-ok'}`}>
          {fr(somme)} kW répartis sur {fr(puissance)} kW de chaudières.{somme > puissance * 1.02 ? ' Les réseaux demandent plus que la puissance installée : normal seulement s’ils ne fonctionnent pas tous en même temps.' : ''}
          {ch && melanges > maxV3vCircuits(ch.family) ? ` La chaudière pilote ${maxV3vCircuits(ch.family)} vannes 3 voies au maximum : un régulateur est proposé dans « Ma chaufferie » pour les autres.` : ''}
        </p>
      )}
      {reprise > 0 && (
        <div className="res-reprise">
          <p>{reprise > 1 ? `${reprise} réseaux ont déjà` : 'Un réseau a déjà'} une vanne ou un circulateur au projet, choisi sur une autre page.</p>
          <button type="button" className="btn btn-sm" onClick={() => { const m = reprendre(etat); onModif(m); setOuvert(m.reseaux?.[liste.length]?.id ?? ''); }}>Les reprendre ici</button>
        </div>
      )}

      {liste.map((brut, i) => (
        <Carte key={brut.id} rang={i + 1} brut={brut} etat={etat} onModif={onModif} ouvert={ouvert === brut.id} onOuvrir={() => setOuvert(ouvert === brut.id ? '' : brut.id)}
          onAjoute={() => setOuvert(liste.find((x) => x.id !== brut.id && !complet(x, auProjet(etat, x.id)))?.id ?? '')} />
      ))}

      {prevus > 1 && !reprise && (
        <div className="res-reprise">
          <p>{prevus} circuits à vanne 3 voies sont prévus sur la chaudière.</p>
          <button type="button" className="btn btn-sm" onClick={() => ajouter('radiateurs', prevus)}>Préparer les {prevus} réseaux</button>
        </div>
      )}
      <div className="res-ajout">
        <h3>{liste.length ? 'Ajouter un autre réseau' : 'Que dessert le premier réseau ?'}</h3>
        <div className="res-types">
          {(Object.keys(TYPES) as TypeReseau[]).map((t) => (
            <button key={t} type="button" onClick={() => ajouter(t)}><b>+ {TYPES[t].label}</b><span>{TYPES[t].te}/{TYPES[t].ts} °C, {TYPES[t].melange ? 'vanne 3 voies' : 'direct'}</span></button>
          ))}
        </div>
      </div>
    </section>
  );
}

type PropsCarte = { rang: number; brut: ReseauChauffage; etat: EtatChaufferie; onModif: (m: Modif) => void; ouvert: boolean; onOuvrir: () => void; onAjoute: () => void };

function Carte({ rang, brut, etat, onModif, ouvert, onOuvrir, onAjoute }: PropsCarte): JSX.Element {
  const r = synchroniser(brut, etat);
  const s = resoudre(r);
  const place = auProjet(etat, r.id);
  const fait = complet(r, place);
  const change = (patch: Partial<ReseauChauffage>): void => onModif(modifier({ ...r, ...patch }, etat));
  const regime = (patch: Partial<Pick<ReseauChauffage, 'kW' | 'te' | 'ts'>>): void => { const x = { ...r, ...patch }; change({ ...patch, q: debitReseau(x.kW, x.te, x.ts) || r.q }); };
  const pompe = s.pompe?.pompe;
  const servo = s.vanne?.vanne.integre ? undefined : s.vanne && (SERVO_PAR_ID.get(place.vanne?.ref === s.vanne.vanne.id ? place.vanne.servo : '') ?? s.vanne.servo?.servo);
  const equi = s.equivalents[0];
  const manque = r.q <= 0 ? 'Indiquez la puissance ou le débit du réseau.' : r.h <= 0 ? 'Indiquez la HMT du réseau : le circulateur est proposé aussitôt.' : '';

  return (
    <article className={`res-carte ${ouvert ? 'res-ouverte' : ''}`}>
      <div className="res-tete">
        <span className={`res-rang ${fait ? 'res-fait' : ''}`}>{rang}</span>
        <button type="button" className="res-titre" aria-expanded={ouvert} onClick={onOuvrir}>
          <b>{r.nom}</b>
          <span>{[TYPES[r.type].label, r.q > 0 ? `${fr(r.q, 2)} m³/h` : '', r.h > 0 ? `${fr(s.hmt)} m` : 'HMT à indiquer', !ouvert && pompe ? pompe.nom : '', !ouvert && s.vanne ? s.vanne.vanne.ref : ''].filter(Boolean).join(' · ')}</span>
        </button>
        <span className={`chf-compte ${fait ? 'chf-bon' : ''}`}>{fait ? 'Au projet' : 'À ajouter'}</span>
      </div>

      {ouvert && (
        <div className="res-corps">
          <div className="pmp-champs">
            <label className="pmp-champ res-nom"><span>Nom du réseau</span><input value={r.nom} onChange={(e) => change({ nom: e.target.value })} /></label>
            <label className="pmp-champ"><span>Dessert</span>
              <select value={r.type} onChange={(e) => { const t = e.target.value as TypeReseau; const d = TYPES[t]; change({ type: t, te: d.te, ts: d.ts, melange: d.melange, q: debitReseau(r.kW, d.te, d.ts) || r.q, vanneId: '' }); }}>
                {(Object.keys(TYPES) as TypeReseau[]).map((t) => <option key={t} value={t}>{TYPES[t].label}</option>)}
              </select>
            </label>
          </div>
          <div className="pmp-champs">
            <Nombre label="Puissance" unite="kW" valeur={r.kW} invite="100" onChange={(kW) => regime({ kW })} />
            <Nombre label="Départ" unite="°C" valeur={r.te} min={20} max={111} onChange={(te) => regime({ te })} />
            <Nombre label="Retour" unite="°C" valeur={r.ts} min={10} max={100} onChange={(ts) => regime({ ts })} />
          </div>
          <div className="pmp-champs res-point">
            <Nombre label="Quel débit ?" unite="m³/h" valeur={r.q} min={0.05} max={1200} invite="4,3" onChange={(q) => change({ q, kW: kwReseau(q, r.te, r.ts) || r.kW })} />
            <Nombre label="Quelle HMT ?" unite="m" valeur={r.h} min={0.1} max={160} invite="À indiquer" onChange={(h) => change({ h })} />
          </div>
          {r.te <= r.ts && <p className="pmp-etat pmp-etat-alerte">Le départ doit être plus chaud que le retour.</p>}
          <div className="res-choix">
            <Segments nom="Montage" valeur={r.melange ? 'v3v' : 'direct'} choix={[['v3v', 'Avec vanne 3 voies'], ['direct', 'Direct']]} onChange={(v) => change({ melange: v === 'v3v' })} />
            <Segments nom="Marque du circulateur" valeur={r.marque} choix={[['Wilo', 'Wilo'], ['Grundfos', 'Grundfos']]} onChange={(marque) => change({ marque, pompeId: '' })} />
            <Segments nom="Type de circulateur" valeur={r.double ? 'double' : 'simple'} choix={[['simple', 'Pompe simple'], ['double', 'Double']]} onChange={(v) => change({ double: v === 'double', pompeId: '' })} />
          </div>
          {s.vanne && r.h > 0 && (
            <label className="pmp-case"><input type="checkbox" checked={r.horsVanne} onChange={(e) => change({ horsVanne: e.target.checked })} /><span>Ma HMT ne compte pas la vanne 3 voies<small>Ajoute sa perte de charge : {fr(s.perteVanne)} m, soit {fr(r.h + s.perteVanne)} m au total.</small></span></label>
          )}
          {manque && <p className="pmp-etat pmp-etat-attention">{manque}</p>}

          {r.q > 0 && r.h > 0 && (
            <div className="res-bloc">
              <h4>Circulateur {r.marque}</h4>
              {s.pompe && pompe ? (
                <>
                  <div className="res-produit">
                    <VignettePompe key={pompe.id} pompe={pompe} />
                    <div><b>{pompe.nom}</b><p>{pompe.consult ? `Modèle à définir avec ${r.marque} pour ${fr(r.q, 2)} m³/h à ${fr(s.hmt)} m` : `${fr(s.pompe.dispo)} m disponibles à ${fr(r.q, 2)} m³/h, pour ${fr(s.hmt)} m demandés`}</p><p>{[pompe.racc, pompe.entraxe ? `entraxe ${pompe.entraxe} mm` : '', pompe.fiab === 'estimee' ? 'courbe estimée, à confirmer' : ''].filter(Boolean).join(' · ')}</p><Code p={pompe} /></div>
                  </div>
                  {s.pompes.length > 1 && (
                    <div className="pmp-autres">
                      <span>Autres gammes {r.marque} qui conviennent</span>
                      {s.pompes.filter((x) => x.pompe.id !== pompe.id).map((x) => <button key={x.pompe.id} type="button" onClick={() => change({ pompeId: x.pompe.id })}><b>{x.pompe.nom}</b><small>{x.pompe.consult ? 'sur consultation' : `${fr(x.dispo)} m${x.pompe.code ? '' : ' · code à compléter'}`}</small></button>)}
                    </div>
                  )}
                  <div className="res-equi">
                    <span>Équivalent {autre(r.marque)}</span>
                    {equi ? (
                      <>
                        <div><b>{equi.pompe.nom}</b><p><span className={`pmp-verdict pmp-verdict-${equi.verdict === 'direct' ? 'ok' : 'attention'}`}>{equi.verdict === 'direct' ? 'Interchangeable' : equi.verdict === 'consultation' ? 'Sur consultation' : 'Adaptation à prévoir'}</span>{equi.pompe.consult ? '' : ` ${fr(equi.dispo)} m disponibles`}</p>
                          {equi.ecarts.some((e) => !e.ok) && <p>{equi.ecarts.filter((e) => !e.ok).map((e) => `${e.critere} : ${e.a} contre ${e.b}`).join(' ; ')}</p>}</div>
                        <button type="button" className="btn btn-sm" onClick={() => change({ marque: equi.pompe.marque, double: equi.pompe.double, pompeId: equi.pompe.id })}>Prendre le {equi.pompe.marque}</button>
                      </>
                    ) : <p>{s.motif ?? 'Aucun équivalent ne couvre ce point au catalogue.'}</p>}
                  </div>
                </>
              ) : (
                <p className="pmp-etat pmp-etat-alerte">Aucun circulateur {r.marque} {r.double ? 'double' : 'simple'} du catalogue ne donne {fr(s.hmt)} m à {fr(r.q, 2)} m³/h. Essayez {autre(r.marque)}{r.double ? ' ou une pompe simple' : ''}, ou vérifiez la HMT.</p>
              )}
            </div>
          )}

          {s.vanne && (
            <div className="res-bloc">
              <h4>Vanne 3 voies et servomoteur</h4>
              <div className="res-produit">
                <Vignette3D key={`${s.vanne.vanne.id}|${servo?.id ?? ''}`} objet={objetVanne(s.vanne.vanne, servo)} />
                <div><b>{s.vanne.vanne.ref} {servo ? `+ ${servo.ref}` : ''}</b><p>DN {s.vanne.vanne.dn} sur tuyauterie DN {s.tuyau} · {fr(s.vanne.dp)} kPa · autorité {fr(s.vanne.autorite, 2)}</p>{servo && <p>{servo.alim}, {servo.commande}</p>}</div>
              </div>
              {s.vanne.alertes.map((a) => <p key={a} className="pmp-etat pmp-etat-attention">{a}</p>)}
              {s.vannes.length > 1 && (
                <div className="pmp-autres">
                  <span>Autres vannes possibles</span>
                  {s.vannes.filter((v) => v.vanne.id !== s.vanne?.vanne.id).slice(0, 3).map((v) => <button key={v.vanne.id} type="button" onClick={() => change({ vanneId: v.vanne.id })}><b>{v.vanne.ref}</b><small>{v.vanne.racc === 'bride' ? `brides PN ${v.vanne.pn}` : 'filetée'} · {fr(v.dp)} kPa</small></button>)}
                </div>
              )}
            </div>
          )}
          {TYPES[r.type].note && <p className="pmp-note">{TYPES[r.type].note}</p>}

          <div className="pmp-actions">
            {fait ? <p className="pmp-message" role="status">{place.pompe ? `${pompeDe(place.pompe.pompeId)?.nom} ` : ''}{place.vanne ? 'et la vanne sont' : 'est'} au projet. Vos changements sont repris au listing.</p>
              : <button type="button" className="btn pmp-btn" disabled={!pompe || r.te <= r.ts} onClick={() => { onModif(appliquer(r, etat)); onAjoute(); }}>Ajouter ce réseau à la chaufferie</button>}
            <button type="button" className="pmp-lien" onClick={() => onModif(retirer(r.id, etat))}>{place.pompe || place.vanne ? 'Retirer du projet' : 'Supprimer'}</button>
          </div>
        </div>
      )}
    </article>
  );
}
