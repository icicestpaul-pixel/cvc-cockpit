import { useMemo, useRef, useState } from 'react';
import { BRIDES_LABELS, type BrideType } from '../vannes-equipements/vannesEquipementsData';
import { POMPES, type Marque, type Pompe } from './donnees';
import { debitMax, hauteur, hauteurMax, pointReel, pointReference } from './courbes';
import Nombre from './Nombre';
import CourbePompe, { COULEUR_MARQUE } from './CourbePompe';
import PompeVue3D, { VignettePompe } from './PompeVue3D';
import {
  CATEGORIES, NOTE_DN65, besoinsPompe, categorieDe, choixPour, equivalences, gammesDe, libelleTension, optionsDe, pompeDe,
  type CategorieId, type ChoixPompe, type Equivalence,
} from './regles';
import './pompes.css';

/** Circulateur retenu au dimensionnement : modèle, point calculé et repère. */
export type DepartPompe = { pompeId: string; q: number; h: number; repere: string; hgeo?: number; duo?: boolean };

type Props = {
  depart?: DepartPompe;
  onDimensionner: (calcul: 'circulateur' | 'relevage') => void;
  liste: ChoixPompe[];
  onChange: (liste: ChoixPompe[]) => void;
  onHome: () => void;
  onDevis: () => void;
};

const fr = (n: number, d = 1): string => n.toLocaleString('fr-FR', { maximumFractionDigits: d });
const normal = (s: string): string => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '');
const couvre = (p: Pompe, q: number, h: number): boolean => (hauteur(p, q) ?? 0) >= h * 0.97;
const premier = (marque: Marque, gamme: string): Pompe => POMPES.find((p) => p.marque === marque && p.gamme === gamme) ?? POMPES[0];
const BRIDES = Object.keys(BRIDES_LABELS) as BrideType[];
const DEPART = POMPES.find((p) => p.nom === 'Stratos MAXO 40/0,5-8 PN 6/10-R7') ?? POMPES[0];

const VERDICTS: Record<Equivalence['verdict'], [string, string]> = {
  direct: ['Remplacement direct', 'ok'],
  adaptation: ['Adaptation à prévoir', 'attention'],
  insuffisant: ['Hauteur insuffisante', 'alerte'],
  consultation: ['Sur consultation', 'attention'],
};

function CodePompe({ p }: { p: Pompe }): JSX.Element {
  return p.code ? <span className="pmp-code">{p.code}</span> : <span className="pmp-code pmp-code-vide">{p.consult ? 'Sur consultation' : 'Code à compléter'}</span>;
}

export default function PompesConfigurator({ depart, onDimensionner, liste, onChange, onHome, onDevis }: Props): JSX.Element {
  const debut = (depart && pompeDe(depart.pompeId)) || DEPART;
  const [cat, setCat] = useState<CategorieId>(() => categorieDe(debut));
  const [marque, setMarque] = useState<Marque>(debut.marque);
  const [gamme, setGamme] = useState(debut.gamme);
  const [choix, setChoix] = useState<ChoixPompe>(() => ({ ...choixPour(debut, { duo: depart?.duo ?? false }), ...(depart && { q: depart.q, h: depart.h, hgeo: depart.hgeo ?? 0, repere: depart.repere }) }));
  /** Point saisi par l'utilisateur : conservé quand on change de modèle. */
  const [fixe, setFixe] = useState(Boolean(depart));
  const [seuls, setSeuls] = useState(false);
  const [dn, setDn] = useState(0);
  const [cherche, setCherche] = useState('');
  const [equiId, setEquiId] = useState('');
  const [comparer, setComparer] = useState(false);
  const [message, setMessage] = useState('');
  const apercu = useRef<HTMLElement>(null);

  const pompe = pompeDe(choix.pompeId) ?? DEPART;
  const autre: Marque = pompe.marque === 'Wilo' ? 'Grundfos' : 'Wilo';
  const { liste: proposees, message: motif } = useMemo(() => equivalences(pompe, choix.q, choix.h), [pompe.id, choix.q, choix.h]);
  const equi = proposees.find((e) => e.pompe.id === equiId) ?? proposees[0];
  const dispo = hauteur(pompe, choix.q) ?? 0;
  const ok = couvre(pompe, choix.q, choix.h);
  const relevage = pompe.usage === 'relevage';
  const reel = useMemo(() => pointReel(pompe, choix, choix.hgeo), [pompe.id, choix.q, choix.h, choix.hgeo]);

  const texte = normal(cherche);
  const gammes = gammesDe(cat, marque);
  const modeles = useMemo(() => {
    const base = texte
      ? POMPES.filter((p) => normal(`${p.marque} ${p.nom} ${p.code} ${p.ref}`).includes(texte))
      : POMPES.filter((p) => p.marque === marque && p.gamme === gamme && (!dn || p.dn === dn));
    return base.filter((p) => !seuls || couvre(p, choix.q, choix.h));
  }, [texte, marque, gamme, dn, seuls, choix.q, choix.h]);
  const dns = useMemo(() => [...new Set(POMPES.filter((p) => p.marque === marque && p.gamme === gamme).map((p) => p.dn))].sort((a, b) => a - b), [marque, gamme]);

  const prendre = (p: Pompe, garder = fixe, extra: Partial<ChoixPompe> = {}): void => {
    const c = choixPour(p, { id: choix.id, qty: choix.qty, bride: choix.bride, repere: choix.repere, avecKit: choix.avecKit, ...extra });
    setChoix(garder ? { ...c, q: choix.q, h: choix.h, hgeo: choix.hgeo } : c);
    setEquiId('');
    setMessage('');
    setCat(categorieDe(p));
    setMarque(p.marque);
    setGamme(p.gamme);
  };
  const changerCat = (c: CategorieId): void => {
    const m = gammesDe(c, marque).length ? marque : 'Wilo';
    setFixe(false);
    setSeuls(false);
    setDn(0);
    setCherche('');
    setCat(c);
    setMarque(m);
    const g = gammesDe(c, m)[0];
    setGamme(g);
    prendre(premier(m, g), false);
  };
  const changerMarque = (m: Marque): void => {
    const g = gammesDe(cat, m)[0];
    if (!g) return;
    setDn(0);
    setCherche('');
    setMarque(m);
    setGamme(g);
    prendre(premier(m, g));
  };
  const changerGamme = (g: string): void => {
    setDn(0);
    setGamme(g);
    const candidats = POMPES.filter((p) => p.marque === marque && p.gamme === g);
    prendre((fixe && candidats.find((p) => couvre(p, choix.q, choix.h))) || candidats[0]);
  };
  const point = (q: number, h: number): void => {
    setFixe(true);
    setChoix({ ...choix, q, h, hgeo: Math.min(choix.hgeo, h) });
    setMessage('');
  };

  const enregistrer = (c: ChoixPompe, p: Pompe): void => {
    if (c.id) onChange(liste.map((x) => (x.id === c.id ? c : x)));
    else onChange([...liste, { ...c, id: `pmp-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}` }]);
    setMessage(`${p.nom} ${c.id ? 'mis à jour' : 'ajouté'} dans le listing.`);
    setChoix({ ...choix, id: '', repere: '' });
  };
  const ajouterEquivalent = (e: Equivalence): void => {
    const c = choixPour(e.pompe, { id: choix.id, qty: choix.qty, bride: choix.bride, repere: choix.repere, avecKit: choix.avecKit, duo: choix.duo, equivalentDe: pompe.id });
    enregistrer({ ...c, q: choix.q, h: choix.h, hgeo: choix.hgeo }, e.pompe);
  };
  const modifier = (c: ChoixPompe): void => {
    const p = pompeDe(c.pompeId);
    if (!p) return;
    setChoix(c);
    setFixe(true);
    setEquiId('');
    setDn(0);
    setCherche('');
    setSeuls(false);
    setCat(categorieDe(p));
    setMarque(p.marque);
    setGamme(p.gamme);
    setMessage('');
    apercu.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const options = optionsDe(pompe, choix.duo);
  const groupes = [...new Set(options.filter((o) => o.groupe).map((o) => o.groupe as string))];
  const kit = besoinsPompe(choix);
  const basculer = (id: string): void => setChoix({ ...choix, options: choix.options.includes(id) ? choix.options.filter((x) => x !== id) : [...choix.options, id] });

  return (
    <div className="config pmp">
      <div className="pmp-tete">
        <button type="button" className="btn btn-sm" onClick={() => (depart ? onDimensionner(debut.usage === 'relevage' ? 'relevage' : 'circulateur') : onHome())}>{depart ? '← Dimensionnement' : '← Accueil'}</button>
        <h2>Circulateurs / Relevage / Surpression</h2>
        <input className="pmp-recherche" type="search" placeholder="Code Cosmac, référence ou modèle" aria-label="Rechercher une pompe" value={cherche} onChange={(e) => setCherche(e.target.value)} />
      </div>

      {!depart && cat !== 'surpression' && (
        <button type="button" className="pmp-dim" onClick={() => onDimensionner(cat === 'relevage' ? 'relevage' : 'circulateur')}><b>Calculer le débit et la HMT</b><span>{cat === 'relevage' ? 'La pompe adaptée est proposée d’après les appareils raccordés et la hauteur à franchir' : 'Le circulateur adapté est proposé d’après la puissance et la longueur du circuit'}</span></button>
      )}

      <div className="pmp-categories" role="group" aria-label="Catégorie">
        {CATEGORIES.map((c) => (
          <button key={c.id} type="button" aria-pressed={cat === c.id} className={cat === c.id ? 'on' : ''} onClick={() => changerCat(c.id)}><b>{c.label}</b><span>{c.detail}</span></button>
        ))}
      </div>

      <div className="pmp-grille">
        <div className="pmp-col">
          <section className="pmp-carte">
            <div className="pmp-carte-tete">
              <h3>Modèle</h3>
              <div className="pmp-segments pmp-clair" role="group" aria-label="Marque">
                {(['Wilo', 'Grundfos'] as Marque[]).map((m) => (
                  <button key={m} type="button" aria-pressed={marque === m} className={marque === m ? 'on' : ''} disabled={gammesDe(cat, m).length === 0} onClick={() => changerMarque(m)}>{m}</button>
                ))}
              </div>
            </div>
            {!texte && (
              <div className="pmp-gammes">
                {gammes.map((g) => {
                  const p = premier(marque, g);
                  return (
                    <button key={g} type="button" aria-pressed={gamme === g} className={gamme === g ? 'on' : ''} onClick={() => changerGamme(g)}>
                      <VignettePompe pompe={p} />
                      <b>{g}</b>
                    </button>
                  );
                })}
              </div>
            )}
            <div className="pmp-filtres">
              {!texte && dns.length > 1 && (
                <div className="pmp-pilules" role="group" aria-label="Diamètre">
                  {[0, ...dns].map((d) => <button key={d} type="button" aria-pressed={dn === d} className={dn === d ? 'on' : ''} onClick={() => setDn(d)}>{d === 0 ? 'Tous' : d}</button>)}
                </div>
              )}
              <label className="pmp-case"><input type="checkbox" checked={seuls} onChange={(e) => setSeuls(e.target.checked)} />Seulement les modèles qui couvrent {fr(choix.q)} m³/h à {fr(choix.h)} m</label>
            </div>
            <div className="pmp-modeles">
              {modeles.slice(0, 120).map((p) => (
                <button key={p.id} type="button" aria-pressed={p.id === pompe.id} className={p.id === pompe.id ? 'on' : ''} onClick={() => prendre(p)}>
                  <span className="pmp-modele-nom">{p.nom}</span>
                  <CodePompe p={p} />
                  <span className="pmp-modele-detail">{[p.racc, p.entraxe ? `${p.entraxe} mm` : '', `${fr(debitMax(p))} m³/h`, `${fr(hauteurMax(p))} m`, libelleTension(p)].filter(Boolean).join(' · ')}</span>
                </button>
              ))}
              {modeles.length === 0 && <p className="pmp-vide">{seuls ? 'Aucun modèle de cette gamme ne couvre ce point. Choisissez une autre gamme ou décochez le filtre.' : 'Aucune pompe ne correspond à cette recherche.'}</p>}
            </div>
          </section>

          <section className="pmp-carte">
            <div className="pmp-carte-tete">
              <h3>Point de fonctionnement</h3>
              {fixe && <button type="button" className="pmp-lien" onClick={() => { setFixe(false); setChoix({ ...choix, ...pointReference(pompe), hgeo: 0 }); }}>Revenir au point du modèle</button>}
            </div>
            <div className="pmp-champs">
              <Nombre label="Débit" unite="m³/h" valeur={choix.q} min={0.05} onChange={(q) => point(q, choix.h)} />
              <Nombre label="Hauteur" unite="m" valeur={choix.h} min={0.05} onChange={(h) => point(choix.q, h)} />
              {(relevage || pompe.usage === 'surpression') && <Nombre label="Dont dénivelé" unite="m" valeur={choix.hgeo} onChange={(g) => { setFixe(true); setChoix({ ...choix, hgeo: Math.min(g, choix.h) }); }} />}
            </div>
            <p className={`pmp-etat ${ok ? 'pmp-etat-ok' : 'pmp-etat-alerte'}`}>
              {ok ? `${pompe.nom} fournit ${fr(dispo)} m à ${fr(choix.q)} m³/h.` : `${pompe.nom} ne fournit que ${fr(dispo)} m à ${fr(choix.q)} m³/h.`}
              {ok && relevage && reel ? ` Sur ce réseau, elle débitera environ ${fr(reel.q)} m³/h.` : ''}
            </p>
            {!fixe && <p className="pmp-note">Point proposé d’après le modèle. Indiquez celui de votre installation pour une équivalence juste.</p>}
          </section>
        </div>

        <div className="pmp-col">
          <section className="pmp-carte pmp-carte-3d" ref={apercu}>
            <PompeVue3D
              pompes={comparer && equi ? [pompe, equi.pompe] : [pompe]} q={choix.q} h={Math.min(choix.h, dispo || choix.h)}
              comparer={{ actif: comparer && !!equi, possible: !!equi, onChange: setComparer }}
            />
            <div className="pmp-fiche">
              <div>
                <h3>{pompe.nom}</h3>
                <p>{[pompe.ref && `Réf. ${pompe.ref}`, pompe.racc, pompe.entraxe ? `entraxe ${pompe.entraxe} mm` : '', pompe.pn && `PN ${pompe.pn}`, libelleTension(pompe), pompe.passage ? `passage ${pompe.passage} mm` : '', `catalogue p. ${pompe.page}`].filter(Boolean).join(' · ')}</p>
              </div>
              <CodePompe p={pompe} />
            </div>
            {pompe.alerte && <p className="pmp-etat pmp-etat-attention">{pompe.alerte}</p>}
          </section>

          <section className="pmp-carte">
            <div className="pmp-carte-tete"><h3>Équivalence {autre}</h3><span className="pmp-note">à {fr(choix.q)} m³/h et {fr(choix.h)} m</span></div>
            {motif && <p className="pmp-etat pmp-etat-attention">{motif}</p>}
            {equi && (
              <>
                <div className="pmp-equi">
                  <VignettePompe pompe={equi.pompe} />
                  <div className="pmp-equi-texte">
                    <span className={`pmp-verdict pmp-verdict-${VERDICTS[equi.verdict][1]}`}>{VERDICTS[equi.verdict][0]}</span>
                    <h4>{equi.pompe.nom}</h4>
                    <p>{equi.pompe.ref ? `Réf. ${equi.pompe.ref} · ` : ''}{equi.pompe.consult ? 'Modèle à définir avec le fabricant' : `${fr(equi.dispo)} m disponibles pour ${fr(choix.h)} m demandés`}</p>
                    <CodePompe p={equi.pompe} />
                  </div>
                </div>
                <table className="pmp-ecarts">
                  <thead><tr><th scope="col"><span className="pmp-cache">Critère</span></th><th scope="col"><i style={{ background: COULEUR_MARQUE[pompe.marque] }} />{pompe.marque}</th><th scope="col"><i style={{ background: COULEUR_MARQUE[equi.pompe.marque] }} />{equi.pompe.marque}</th></tr></thead>
                  <tbody>
                    {equi.ecarts.map((e) => (
                      <tr key={e.critere} className={e.ok ? '' : 'pmp-ecart-ko'}><th scope="row">{e.critere}</th><td>{e.a}</td><td>{e.b}{!e.ok && <small>{e.note ?? 'À prévoir'}</small>}</td></tr>
                    ))}
                  </tbody>
                </table>
                {proposees.length > 1 && (
                  <div className="pmp-autres">
                    <span>Autres modèles {autre}</span>
                    {proposees.map((e) => (
                      <button key={e.pompe.id} type="button" aria-pressed={e === equi} className={e === equi ? 'on' : ''} onClick={() => setEquiId(e.pompe.id)}>
                        <b>{e.pompe.nom}</b><small>{e.pompe.consult ? 'sur consultation' : `${fr(e.dispo)} m · ${VERDICTS[e.verdict][0].toLowerCase()}`}</small>
                      </button>
                    ))}
                  </div>
                )}
                <button type="button" className="btn pmp-btn-second" onClick={() => ajouterEquivalent(equi)}>Retenir {equi.pompe.nom} à la place</button>
              </>
            )}
          </section>

          <section className="pmp-carte">
            <div className="pmp-carte-tete"><h3>Courbe de la pompe</h3></div>
            <CourbePompe pompe={pompe} equivalent={equi?.pompe} point={choix} hgeo={choix.hgeo} onPoint={point} />
          </section>

          <section className="pmp-carte">
            <div className="pmp-carte-tete"><h3>Matériel et accessoires</h3></div>
            {relevage && (
              <div className="pmp-segments pmp-clair" role="group" aria-label="Nombre de pompes du poste">
                {[false, true].map((d) => <button key={String(d)} type="button" aria-pressed={choix.duo === d} className={choix.duo === d ? 'on' : ''} onClick={() => setChoix({ ...choix, duo: d, options: choix.options.map((o) => (o === 'lc1' || o === 'lc2' ? (d ? 'lc2' : 'lc1') : o)) })}>{d ? 'Poste à 2 pompes' : 'Poste à 1 pompe'}</button>)}
              </div>
            )}
            {!pompe.consult && pompe.usage !== 'surpression' && pompe.usage !== 'maintien' && (pompe.bride || !relevage) && (
              <label className="pmp-case"><input type="checkbox" checked={choix.avecKit} onChange={(e) => setChoix({ ...choix, avecKit: e.target.checked })} />{pompe.bride ? 'Contre-brides, joints fibre ACS rose et boulons' : 'Raccords union'}</label>
            )}
            {choix.avecKit && pompe.bride && !pompe.consult && (
              <div className="pmp-pilules" role="group" aria-label="Type de contre-bride">
                {BRIDES.map((b) => <button key={b} type="button" aria-pressed={choix.bride === b} className={choix.bride === b ? 'on' : ''} onClick={() => setChoix({ ...choix, bride: b })}>{BRIDES_LABELS[b]}</button>)}
              </div>
            )}
            {choix.avecKit && pompe.bride && pompe.dn === 65 && choix.bride !== 'taraudee_bsp' && <p className="pmp-etat pmp-etat-attention">{NOTE_DN65}</p>}
            {groupes.map((g) => {
              const du = options.filter((o) => o.groupe === g);
              const ids = du.map((o) => o.acc.id);
              return (
                <label key={g} className="pmp-champ"><span>{g}</span>
                  <select value={choix.options.find((o) => ids.includes(o)) ?? ''} onChange={(e) => setChoix({ ...choix, options: [...choix.options.filter((o) => !ids.includes(o)), ...(e.target.value ? [e.target.value] : [])] })}>
                    <option value="">Sans</option>
                    {du.map((o) => <option key={o.acc.id} value={o.acc.id}>{o.acc.nom}</option>)}
                  </select>
                </label>
              );
            })}
            {options.filter((o) => !o.groupe).map((o) => (
              <label key={o.acc.id} className="pmp-case"><input type="checkbox" checked={choix.options.includes(o.acc.id)} onChange={() => basculer(o.acc.id)} /><span>{o.acc.nom}{o.qte > 1 ? ` × ${o.qte}` : ''}<small>{o.note}</small></span></label>
            ))}
            <ul className="pmp-kit">
              {kit.map((b) => (
                <li key={b.produit.id}><b>{b.qte * choix.qty} ×</b><span>{b.produit.designation}{b.note && <small>{b.note}</small>}</span><span className={`pmp-code ${/^(À|Sur)/.test(b.produit.reference) ? 'pmp-code-vide' : ''}`}>{b.produit.reference}</span></li>
              ))}
            </ul>
            <div className="pmp-actions">
              <label className="pmp-champ pmp-repere"><span>Repère</span><input value={choix.repere} placeholder="Circuit radiateurs nord" onChange={(e) => setChoix({ ...choix, repere: e.target.value })} /></label>
              <div className="pmp-champ"><span>Quantité</span>
                <div className="pmp-compteur">
                  <button type="button" aria-label="Diminuer" disabled={choix.qty <= 1} onClick={() => setChoix({ ...choix, qty: choix.qty - 1 })}>−</button>
                  <output>{choix.qty}</output>
                  <button type="button" aria-label="Augmenter" onClick={() => setChoix({ ...choix, qty: choix.qty + 1 })}>+</button>
                </div>
              </div>
              <button type="button" className="btn pmp-btn" onClick={() => enregistrer(choix, pompe)}>{choix.id ? 'Mettre à jour' : 'Ajouter au listing'}</button>
            </div>
            <p className="pmp-message" role="status">{message}{message && <button type="button" className="pmp-lien" onClick={onDevis}>Voir le listing</button>}</p>
          </section>

          {liste.length > 0 && (
            <section className="pmp-carte">
              <div className="pmp-carte-tete"><h3>Pompes du projet</h3><span className="pmp-note">{liste.length}</span></div>
              <ul className="pmp-projet">
                {liste.map((c) => {
                  const p = pompeDe(c.pompeId);
                  return p && (
                    <li key={c.id}>
                      <div><b>{c.qty * (c.duo ? 2 : 1)} × {p.nom}</b><small>{[c.repere, `${fr(c.q)} m³/h à ${fr(c.h)} m`, c.equivalentDe ? `équivalent de ${pompeDe(c.equivalentDe)?.nom ?? ''}` : ''].filter(Boolean).join(' · ')}</small></div>
                      <button type="button" className="btn btn-sm" onClick={() => modifier(c)}>Modifier</button>
                      <button type="button" className="btn btn-sm" onClick={() => { onChange(liste.filter((x) => x.id !== c.id)); if (choix.id === c.id) setChoix({ ...choix, id: '' }); }}>Retirer</button>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
