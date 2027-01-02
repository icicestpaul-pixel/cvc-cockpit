import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Vignette3D } from '../pompes/PompeVue3D';
import '../pompes/pompes.css';
import { BRIDES_LABELS, type BrideType } from '../vannes-equipements/vannesEquipementsData';
import Chaufferie from './ControleChaufferie';
import type { ActionChaufferie, Analyse } from './chaufferie';
import { APPAREILS, APPAREIL_PAR_ID, FORCES, GROUPES, RACCORDS, SERVO_PAR_ID, VANNES, VANNE_PAR_ID, type Appareil, type GroupeAppareil, type Signal, type Tension, type Vanne } from './donnees';
import { objetAppareil, objetVanne } from './objets3d';
import RegulVue3D from './RegulVue3D';
import {
  BESOIN_DEFAUT, CATEGORIES, GAMMES, LIBELLES_GAMMES, PREF_DEFAUT, autorite, caracteristiques, choixAppareil, choixVanne, debitDe, detailServo, dnTuyau, evaluer, fr, libelleVanne, materiel, nouvelId,
  ouverturePour, perteVanne, proposer, puissanceDe, respecte, servosPour, usageDe, type Besoin, type CategorieRegul, type ChoixRegul, type Preference, type Proposition, type Usage,
} from './regles';
import './regulation.css';

type Props = { liste: ChoixRegul[]; onChange: (l: ChoixRegul[]) => void; analyse: Analyse; onAction: (a: ActionChaufferie) => void; onHome: () => void; onDevis: () => void; installation?: ReactNode };

const USAGES: Usage[] = ['melange', 'modulante', 'isolement', 'terminal'];
const estUsage = (c: CategorieRegul): c is Usage => (USAGES as string[]).includes(c);
const GROUPES_DE: Record<Exclude<CategorieRegul, Usage>, GroupeAppareil[]> = {
  regulateurs: ['chauffage', 'synco', 'thermostats'], sondes: ['exterieure', 'applique', 'plongeur', 'ambiance', 'gaine', 'chemisee', 'pression'], registres: ['registreRessort', 'registre', 'retrofit', 'servosSeuls'],
};
const categorieAppareil = (x: Appareil): CategorieRegul => (Object.keys(GROUPES_DE) as (keyof typeof GROUPES_DE)[]).find((k) => GROUPES_DE[k].includes(x.groupe)) ?? 'sondes';
const TENSIONS: [Tension, string][] = [['230', '230 V'], ['24', '24 V']];
const SIGNAUX: [Signal, string][] = [['3pts', '3 points'], ['prop', '0-10 V'], ['2pts', 'Tout ou rien'], ['modbus', 'Modbus'], ['knx', 'KNX']];
const BRIDES = Object.keys(BRIDES_LABELS) as BrideType[];
const normal = (s: string): string => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '');
const exemple = (g: string): Vanne => { const l = VANNES.filter((v) => v.gamme === g); return l.find((v) => v.dn === 40) ?? l[Math.floor(l.length / 2)]; };
const servoDe = (v: Vanne, u: Usage): string => evaluer(v, u, BESOIN_DEFAUT[u], PREF_DEFAUT[u]).servo?.servo.id ?? '';

/** Champ numérique qui accepte la virgule et la saisie en cours. */
function Nombre({ label, unite, valeur, min = 0, onChange }: { label: string; unite: string; valeur: number; min?: number; onChange: (n: number) => void }): JSX.Element {
  const [texte, setTexte] = useState<string | null>(null);
  return (
    <label className="pmp-champ">
      <span>{label}</span>
      <div className="pmp-saisie">
        <input inputMode="decimal" value={texte ?? fr(valeur, 2)} onFocus={(e) => e.target.select()} onBlur={() => setTexte(null)}
          onChange={(e) => { setTexte(e.target.value); const n = Number(e.target.value.replace(/\s/g, '').replace(',', '.')); if (e.target.value.trim() && Number.isFinite(n) && n >= min && n < 100000) onChange(n); }} />
        <em>{unite}</em>
      </div>
    </label>
  );
}
const Pilules = <T extends string>({ label, options, valeur, onChange }: { label: string; options: [T, string][]; valeur: T; onChange: (v: T) => void }): JSX.Element => (
  <div className="pmp-pilules" role="group" aria-label={label}>{options.map(([id, l]) => <button key={id} type="button" aria-pressed={valeur === id} className={valeur === id ? 'on' : ''} onClick={() => onChange(id)}>{l}</button>)}</div>
);

export default function RegulationConfigurator({ liste, onChange, analyse, onAction, onHome, onDevis, installation }: Props): JSX.Element {
  const [cat, setCat] = useState<CategorieRegul>('melange');
  const [prefs, setPrefs] = useState<Record<Usage, Preference>>(PREF_DEFAUT);
  const [besoins, setBesoins] = useState<Record<Usage, Besoin>>(BESOIN_DEFAUT);
  /** Choix manuel de vanne et de servomoteur ; vide = proposition automatique. */
  const [main, setMain] = useState<{ vanne: string; servo: string }>({ vanne: '', servo: '' });
  const [edition, setEdition] = useState<Partial<ChoixRegul>>({});
  const [appareil, setAppareil] = useState('RVL480');
  const [groupe, setGroupe] = useState<GroupeAppareil>('chauffage');
  const [gamme, setGamme] = useState('');
  const [ouverture, setOuverture] = useState<number | null>(null);
  const [cherche, setCherche] = useState('');
  const [message, setMessage] = useState('');
  const [voirInstall, setVoirInstall] = useState(false);
  const apercu = useRef<HTMLElement>(null);

  const usage: Usage = estUsage(cat) ? cat : 'melange';
  const estVanne = estUsage(cat);
  const besoin = besoins[usage];
  const pref = prefs[usage];
  const propositions = useMemo(() => proposer(usage, besoin, pref), [usage, besoin, pref]);
  const retenue: Proposition = useMemo(() => {
    const v = VANNE_PAR_ID.get(main.vanne);
    return v ? evaluer(v, usage, besoin, pref, main.servo || undefined) : main.servo ? evaluer(propositions[0].vanne, usage, besoin, pref, main.servo) : propositions[0];
  }, [main, propositions, usage, besoin, pref]);
  const v = retenue.vanne;
  const servos = useMemo(() => servosPour(v, besoin).sort((a, b) => Number(respecte(b, pref)) - Number(respecte(a, pref)) || Number(b.ok) - Number(a.ok) || FORCES[a.servo.serie].f - FORCES[b.servo.serie].f), [v.id, besoin, pref]);
  const choix: ChoixRegul = estVanne ? choixVanne(retenue, usage, besoin, { reseau: usage === 'melange' && v.voies === 3, ...edition }) : { ...choixAppareil(appareil), id: '', ...edition };
  const app = APPAREIL_PAR_ID.get(appareil) ?? APPAREILS[0];
  const objet = useMemo(() => (estVanne ? objetVanne(v, retenue.servo?.servo) : objetAppareil(app)), [estVanne, v.id, retenue.servo?.servo.id, app.id]);
  const o = ouverture ?? (usage === 'melange' ? ouverturePour(besoin) : usage === 'isolement' ? 1 : 0.7);
  const lignes = materiel(choix);
  const texte = normal(cherche);
  const trouves = useMemo(() => (texte.length < 2 ? null : { vannes: VANNES.filter((x) => normal(`${x.ref} ${x.gamme} dn${x.dn}`).includes(texte)).slice(0, 60), appareils: APPAREILS.filter((x) => normal(`${x.ref} ${x.code} ${x.nom}`).includes(texte)).slice(0, 60) }), [texte]);
  const gammeVue = gamme || v.gamme;
  const nom = estVanne ? `${v.ref}${v.integre ? '' : retenue.servo ? ` + ${retenue.servo.servo.ref}` : ''}` : app.ref;

  useEffect(() => setMessage(''), [v.id, app.id, cat]);
  const oublier = (): void => { setMain({ vanne: '', servo: '' }); setGamme(''); };
  const changerCat = (c: CategorieRegul): void => {
    setCat(c); oublier(); setEdition({}); setOuverture(null); setCherche('');
    if (!estUsage(c)) { const g = GROUPES_DE[c][0]; setGroupe(g); setAppareil(APPAREILS.find((x) => x.groupe === g)!.id); }
  };
  const regler = (x: Partial<Besoin>): void => {
    const b = { ...besoin, ...x };
    if (x.q !== undefined) b.kW = Math.round(puissanceDe(b.q, b.te, b.ts) * 10) / 10; else if (b.te > b.ts) b.q = Math.round(debitDe(b.kW, b.te, b.ts) * 1000) / 1000;
    if (x.te !== undefined && b.tch < b.te) b.tch = b.te;
    setBesoins({ ...besoins, [usage]: b }); setOuverture(null);
  };
  const preferer = (x: Partial<Preference>): void => { setPrefs({ ...prefs, [usage]: { ...pref, ...x } }); setMain({ ...main, servo: '' }); };
  const prendreVanne = (x: Vanne, u: Usage = usage): void => { if (u !== cat) { setCat(u); setEdition({}); } setGamme(x.gamme); setMain({ vanne: x.id, servo: '' }); };
  const prendreAppareil = (x: Appareil): void => { const c = categorieAppareil(x); if (c !== cat) setEdition({}); setCat(c); setGroupe(x.groupe); setAppareil(x.id); };
  const enregistrer = (): void => {
    if (choix.id) onChange(liste.map((x) => (x.id === choix.id ? choix : x))); else onChange([...liste, { ...choix, id: nouvelId() }]);
    setMessage(`${nom} ${choix.id ? 'mis à jour' : 'ajouté'} dans le listing.`);
    setEdition((e) => ({ ...e, id: '', repere: '', qty: 1 }));
  };
  const modifier = (c: ChoixRegul): void => {
    if (c.type === 'appareil') { const x = APPAREIL_PAR_ID.get(c.ref); if (!x) return; prendreAppareil(x); setEdition({ id: c.id, qty: c.qty, repere: c.repere }); } else {
      const sv = SERVO_PAR_ID.get(c.servo);
      setCat(c.usage); setBesoins({ ...besoins, [c.usage]: c.besoin }); setMain({ vanne: c.ref, servo: c.servo }); setGamme(''); setOuverture(null);
      if (sv) setPrefs({ ...prefs, [c.usage]: { tension: sv.tension || '24', signal: sv.signaux.includes(prefs[c.usage].signal) ? prefs[c.usage].signal : sv.signaux[0] ?? '3pts', secu: Boolean(sv.secu) } });
      setEdition({ id: c.id, qty: c.qty, repere: c.repere, avecKit: c.avecKit, bride: c.bride, matiere: c.matiere, reseau: c.reseau });
    }
    setCherche('');
    apercu.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  const editer = (x: Partial<ChoixRegul>): void => setEdition({ ...edition, ...x });

  const ligneVanne = (x: Vanne, u?: Usage): JSX.Element => (
    <button key={x.id} type="button" aria-pressed={estVanne && x.id === v.id} className={estVanne && x.id === v.id ? 'on' : ''} onClick={() => prendreVanne(x, u)}>
      <span className="pmp-modele-nom">{x.ref}</span><span className="pmp-code">DN {x.dn}</span>
      <span className="pmp-modele-detail">{x.kvs ? `kvs ${fr(x.kvs, 2)} · ${fr(perteVanne(x, besoin.q))} kPa à ${fr(besoin.q, 2)} m³/h` : `${fr(x.vmin ?? 0)} à ${fr(x.vmax ?? 0)} l/h`}</span>
    </button>
  );
  const ligneAppareil = (x: Appareil): JSX.Element => (
    <button key={x.id} type="button" aria-pressed={!estVanne && x.id === app.id} className={!estVanne && x.id === app.id ? 'on' : ''} onClick={() => prendreAppareil(x)}>
      <span className="pmp-modele-nom">{x.ref}</span>{x.code ? <span className="pmp-code">{x.code}</span> : <span />}
      <span className="pmp-modele-detail">{x.nom.replace(` ${x.ref}`, '')} · {x.detail}</span>
    </button>
  );

  return (
    <div className="config pmp reg">
      <div className="pmp-tete">
        <button type="button" className="btn btn-sm" onClick={onHome}>← Accueil</button>
        <h2>Régulation</h2>
        <input className="pmp-recherche" type="search" placeholder="Référence, code Cosmac ou gamme" aria-label="Rechercher une vanne ou un appareil" value={cherche} onChange={(e) => setCherche(e.target.value)} />
      </div>

      <Chaufferie analyse={analyse} onAction={onAction} vide="Ajoutez une vanne 3 voies, une chaudière ou des radiateurs : ce bloc vérifie que chaque réseau a sa vanne, son servomoteur, sa régulation et son circulateur." />
      {installation && analyse.reseaux.length > 0 && (
        <div className="reg-install">
          <button type="button" className="btn pmp-btn-second" aria-expanded={voirInstall} onClick={() => setVoirInstall(!voirInstall)}>{voirInstall ? 'Masquer la chaufferie en 3D' : 'Voir la chaufferie en 3D avec ses vannes'}</button>
          {voirInstall && installation}
        </div>
      )}

      <div className="pmp-categories" role="group" aria-label="Catégorie">
        {CATEGORIES.map((c) => <button key={c.id} type="button" aria-pressed={cat === c.id} className={cat === c.id ? 'on' : ''} onClick={() => changerCat(c.id)}><b>{c.label}</b><span>{c.detail}</span></button>)}
      </div>

      <div className="pmp-grille">
        <div className="pmp-col">
          {trouves ? (
            <section className="pmp-carte">
              <div className="pmp-carte-tete"><h3>Résultats</h3><button type="button" className="pmp-lien" onClick={() => setCherche('')}>Effacer la recherche</button></div>
              <div className="pmp-modeles">
                {trouves.vannes.map((x) => ligneVanne(x, usageDe(x)))}{trouves.appareils.map(ligneAppareil)}
                {trouves.vannes.length + trouves.appareils.length === 0 && <p className="pmp-vide">Aucune référence des pages 119 à 138 ne correspond.</p>}
              </div>
            </section>
          ) : estVanne ? (
            <>
              <section className="pmp-carte">
                <div className="pmp-carte-tete"><h3>Votre besoin</h3><span className="pmp-note">Tuyauterie conseillée DN {dnTuyau(besoin.q)}</span></div>
                <div className="pmp-champs">
                  <Nombre label="Puissance" unite="kW" valeur={besoin.kW} min={0.1} onChange={(kW) => regler({ kW })} />
                  <Nombre label={usage === 'melange' ? 'Départ réseau' : 'Départ'} unite="°C" valeur={besoin.te} min={5} onChange={(te) => regler({ te })} />
                  <Nombre label="Retour" unite="°C" valeur={besoin.ts} min={1} onChange={(ts) => regler({ ts })} />
                </div>
                <div className="pmp-champs">
                  <Nombre label="Débit" unite="m³/h" valeur={besoin.q} min={0.01} onChange={(q) => regler({ q })} />
                  {usage === 'melange' && <Nombre label="Départ chaudière" unite="°C" valeur={besoin.tch} min={20} onChange={(tch) => regler({ tch })} />}
                  {(usage === 'melange' || usage === 'modulante') && <Nombre label="Perte du circuit variable" unite="kPa" valeur={besoin.dpVar} min={0.1} onChange={(dpVar) => regler({ dpVar })} />}
                  <Nombre label="Pression de la pompe" unite="kPa" valeur={besoin.dpMax} min={1} onChange={(dpMax) => regler({ dpMax })} />
                </div>
                {besoin.te <= besoin.ts && <p className="pmp-etat pmp-etat-alerte">Le départ doit être plus chaud que le retour.</p>}
                <div className="reg-prefs">
                  <Pilules label="Alimentation" options={TENSIONS} valeur={pref.tension} onChange={(tension) => preferer({ tension })} />
                  <Pilules label="Signal de commande" options={SIGNAUX} valeur={pref.signal} onChange={(signal) => preferer({ signal })} />
                  <label className="pmp-case"><input type="checkbox" checked={pref.secu} onChange={(e) => preferer({ secu: e.target.checked })} />Fermeture d’urgence hors tension</label>
                </div>
              </section>
              <section className="pmp-carte">
                <div className="pmp-carte-tete"><h3>Meilleures solutions</h3>{(main.vanne || main.servo) && <button type="button" className="pmp-lien" onClick={oublier}>Revenir à la meilleure</button>}</div>
                <div className="reg-solutions">
                  {propositions.map((p, i) => (
                    <button key={p.vanne.id} type="button" aria-pressed={p.vanne.id === v.id} className={p.vanne.id === v.id ? 'on' : ''} onClick={() => { setGamme(p.vanne.gamme); setMain({ vanne: p.vanne.id, servo: '' }); }}>
                      <Vignette3D objet={objetVanne(p.vanne, p.servo?.servo)} />
                      <b>{p.vanne.ref}</b>
                      <span>{p.vanne.integre ? 'Commande intégrée' : `+ ${p.servo?.servo.ref ?? 'sans servomoteur'}`}</span>
                      <span>{p.vanne.kvs ? `DN ${p.vanne.dn} · ${fr(p.dp)} kPa` : `DN ${p.vanne.dn} · ${fr(p.vanne.vmax ?? 0)} l/h maxi`}{usage === 'melange' || usage === 'modulante' ? ` · autorité ${fr(p.autorite, 2)}` : ''}</span>
                      {p.alertes.length || !p.conforme ? <em className="reg-gare">{p.alertes[0] ?? 'Commande différente de la demande'}</em> : <em>{i === 0 ? 'La mieux adaptée' : LIBELLES_GAMMES[p.vanne.gamme]}</em>}
                    </button>
                  ))}
                </div>
                <p className="pmp-note">{usage === 'isolement' ? 'Diamètre de la tuyauterie, vitesse limitée à 1,2 m/s.' : usage === 'terminal' ? 'Plus petite vanne dont la plage contient le débit demandé.' : 'Plus grand kvs qui garde au moins 3 kPa dans la vanne et une autorité de 0,5.'}</p>
              </section>
              <section className="pmp-carte">
                <div className="pmp-carte-tete"><h3>Toutes les vannes</h3><span className="pmp-note">{GAMMES[usage].length} gammes</span></div>
                <div className="pmp-gammes">
                  {GAMMES[usage].map((g) => { const x = exemple(g); return <button key={g} type="button" aria-pressed={gammeVue === g} className={gammeVue === g ? 'on' : ''} onClick={() => setGamme(g)}><Vignette3D objet={objetVanne(x, SERVO_PAR_ID.get(servoDe(x, usage)))} /><b>{g}</b><span className="pmp-note">{LIBELLES_GAMMES[g]}</span></button>; })}
                </div>
                <div className="pmp-modeles">{VANNES.filter((x) => x.gamme === gammeVue).map((x) => ligneVanne(x))}</div>
              </section>
            </>
          ) : (
            <section className="pmp-carte">
              <div className="pmp-carte-tete"><h3>{CATEGORIES.find((c) => c.id === cat)?.label}</h3></div>
              <div className="pmp-gammes">
                {GROUPES_DE[cat as keyof typeof GROUPES_DE].map((g) => { const x = APPAREILS.find((y) => y.groupe === g)!; return <button key={g} type="button" aria-pressed={groupe === g} className={groupe === g ? 'on' : ''} onClick={() => prendreAppareil(x)}><Vignette3D objet={objetAppareil(x)} /><b>{GROUPES[g]}</b></button>; })}
              </div>
              <div className="pmp-modeles">{APPAREILS.filter((x) => x.groupe === groupe).map(ligneAppareil)}</div>
            </section>
          )}
        </div>

        <div className="pmp-col">
          <section className="pmp-carte pmp-carte-3d" ref={apercu}>
            <RegulVue3D objet={objet} nom={nom} ecoulement={estVanne} vanne={estVanne ? { ouverture: o, onOuverture: setOuverture, temperatures: { chaud: besoin.tch, retour: besoin.ts }, melange: v.voies === 3 && usage === 'melange' } : undefined} />
            <div className="pmp-fiche">
              <div>
                <h3>{estVanne ? nom : app.nom}</h3>
                <p>{estVanne ? `${libelleVanne(v).replace(` ${v.ref}`, '')} · ${caracteristiques(v).replace(/ • /g, ' · ')} · catalogue p. ${v.page}` : `${app.detail.replace(/ • /g, ' · ')} · catalogue p. ${app.page}`}</p>
              </div>
              {!estVanne && app.code && <span className="pmp-code">{app.code}</span>}
            </div>
            {estVanne && (
              <dl className="reg-jauges">
                <div><dt>{v.kvs ? 'Perte de charge' : 'Débit maxi'}</dt><dd>{v.kvs ? <>{fr(retenue.dp)} <small>kPa</small></> : <>{fr(v.vmax ?? 0)} <small>l/h</small></>}</dd></div>
                <div><dt>{usage === 'melange' || usage === 'modulante' ? 'Autorité' : 'Débit demandé'}</dt><dd>{usage === 'melange' || usage === 'modulante' ? fr(autorite(v, besoin), 2) : <>{fr(besoin.q, 2)} <small>m³/h</small></>}</dd></div>
                <div><dt>{v.voies === 3 && usage === 'melange' ? 'Ouverture en pointe' : 'Effort du moteur'}</dt><dd>{v.voies === 3 && usage === 'melange' ? <>{Math.round(ouverturePour(besoin) * 100)} <small>%</small></> : <small>{v.integre ? 'intégré' : retenue.servo ? FORCES[retenue.servo.servo.serie].label : 'aucun'}</small>}</dd></div>
              </dl>
            )}
            {estVanne && [...retenue.alertes, ...(retenue.conforme || retenue.alertes.length ? [] : ['Aucune commande de cette vanne ne correspond exactement à votre demande : la plus proche est affichée.']), ...(v.note ? [v.note] : [])].map((a) => <p key={a} className="pmp-etat pmp-etat-attention">{a}</p>)}
            {!estVanne && app.note && <p className="pmp-etat pmp-etat-attention">{app.note}</p>}
          </section>

          {estVanne && !v.integre && (
            <section className="pmp-carte">
              <div className="pmp-carte-tete"><h3>Servomoteur</h3><span className="pmp-note">{servos.length} compatibles avec {v.ref}</span></div>
              <div className="pmp-modeles reg-servos">
                {servos.map((c) => (
                  <button key={c.servo.id} type="button" aria-pressed={c.servo.id === retenue.servo?.servo.id} className={c.servo.id === retenue.servo?.servo.id ? 'on' : ''} onClick={() => setMain({ vanne: v.id, servo: c.servo.id })}>
                    <span className="pmp-modele-nom">{c.servo.ref}</span>{respecte(c, pref) ? <span className="pmp-code">Conforme</span> : <span />}
                    <span className={`pmp-modele-detail ${c.ok ? '' : 'reg-motif'}`}>{c.ok ? `${detailServo(c.servo).replace(/ • /g, ' · ')}${c.dps ? ` · ferme ${fr(c.dps)} kPa` : ''}` : c.motif}</span>
                  </button>
                ))}
              </div>
            </section>
          )}

          <section className="pmp-carte">
            <div className="pmp-carte-tete"><h3>Matériel</h3></div>
            {estVanne && v.racc !== 'Rp' && v.racc !== 'radiateur' && (
              <label className="pmp-case"><input type="checkbox" checked={choix.avecKit} onChange={(e) => editer({ avecKit: e.target.checked })} />{v.racc === 'G' ? 'Raccords à vis ALG' : v.racc === 'bride' ? 'Contre-brides, joints fibre ACS rose et boulons' : v.racc === 'papillon' ? 'Contre-brides, tirants et écrous (jamais de joint sur une vanne papillon)' : 'Contre-brides et vis (jamais de joint sur une vanne papillon)'}</label>
            )}
            {estVanne && choix.avecKit && v.racc === 'G' && RACCORDS[v.filetage]?.fonte && <Pilules label="Matière des raccords" options={[['laiton', 'Laiton'], ['fonte', 'Fonte']]} valeur={choix.matiere} onChange={(matiere) => editer({ matiere })} />}
            {estVanne && choix.avecKit && ['bride', 'papillon', 'papillonLug'].includes(v.racc) && v.pn !== 6 && (v.pn <= 16 || v.dn <= 40) && <Pilules label="Type de contre-bride" options={BRIDES.map((b) => [b, BRIDES_LABELS[b]])} valeur={choix.bride} onChange={(bride) => editer({ bride })} />}
            {estVanne && v.voies === 3 && <label className="pmp-case"><input type="checkbox" checked={choix.reseau} onChange={(e) => editer({ reseau: e.target.checked })} /><span>Compter comme un réseau de la chaufferie<small>La vanne apparaît dans la vue 3D de l’installation, avec son module et son circulateur.</small></span></label>}
            <ul className="pmp-kit">
              {lignes.map((l) => <li key={l.produit.id}><b>{l.qte * choix.qty} ×</b><span>{l.produit.designation}{l.note && <small>{l.note}</small>}</span><span className={`pmp-code ${l.produit.reference.startsWith('À') ? 'pmp-code-vide' : ''}`}>{l.produit.reference}</span></li>)}
            </ul>
            {lignes.some((l) => l.produit.status === 'to_confirm') && <p className="pmp-note">Le catalogue Cosmac n’imprime pas de code article pour la plupart des produits de régulation : la référence du fabricant est affichée.</p>}
            <div className="pmp-actions">
              <label className="pmp-champ pmp-repere"><span>Repère</span><input value={choix.repere} placeholder={estVanne ? 'Réseau radiateurs nord' : 'Façade nord'} onChange={(e) => editer({ repere: e.target.value })} /></label>
              <div className="pmp-champ"><span>Quantité</span>
                <div className="pmp-compteur">
                  <button type="button" aria-label="Diminuer" disabled={choix.qty <= 1} onClick={() => editer({ qty: choix.qty - 1 })}>−</button><output>{choix.qty}</output><button type="button" aria-label="Augmenter" onClick={() => editer({ qty: choix.qty + 1 })}>+</button>
                </div>
              </div>
              <button type="button" className="btn pmp-btn" onClick={enregistrer}>{choix.id ? 'Mettre à jour' : 'Ajouter au listing'}</button>
            </div>
            <p className="pmp-message" role="status">{message}{message && <button type="button" className="pmp-lien" onClick={onDevis}>Voir le listing</button>}</p>
          </section>

          {liste.length > 0 && (
            <section className="pmp-carte">
              <div className="pmp-carte-tete"><h3>Régulation du projet</h3><span className="pmp-note">{liste.length}</span></div>
              <ul className="pmp-projet">
                {liste.map((c) => (
                  <li key={c.id}>
                    <div><b>{c.qty} × {VANNE_PAR_ID.get(c.ref)?.ref ?? APPAREIL_PAR_ID.get(c.ref)?.ref}{SERVO_PAR_ID.has(c.servo) ? ` + ${SERVO_PAR_ID.get(c.servo)?.ref}` : ''}</b><small>{[c.repere, c.type === 'vanne' ? `${fr(c.besoin.q, 2)} m³/h` : APPAREIL_PAR_ID.get(c.ref)?.nom].filter(Boolean).join(' · ')}</small></div>
                    <button type="button" className="btn btn-sm" onClick={() => modifier(c)}>Modifier</button>
                    <button type="button" className="btn btn-sm" onClick={() => { onChange(liste.filter((x) => x.id !== c.id)); if (edition.id === c.id) editer({ id: '' }); }}>Retirer</button>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
