import { useState, type ReactNode } from 'react';
import {
  COMPAT, FORMES, GAMMES, MARQUES, NIVEAUX, OFFRE, RACCORDEMENTS, RADIATEUR_DEFAUT, REGIMES, ROBINETTERIE, TUBES,
  kit, normaliser, puissanceTotale, sortieEurocone, tetesDe, watts,
  type CatalogueRadiateurs, type ChoixRadiateur, type Forme, type Gamme, type Marque, type Raccordement, type Taille,
} from './regles';
import { Bouton3D } from '../3d/Model3D';

type Props = {
  cat: CatalogueRadiateurs;
  liste: ChoixRadiateur[];
  /** codes : références touchées, dont la quantité revient au calcul automatique. */
  onChange: (liste: ChoixRadiateur[], codes: string[]) => void;
  onHome: () => void;
  onDemande: () => void;
  onDevis: () => void;
};
const fr = (n: number): string => n.toLocaleString('fr-FR');
const cles = <T extends object>(o: T): (keyof T)[] => Object.keys(o) as (keyof T)[];

function Pastilles<T extends string>({ options, value, onPick }: { options: [T, string][]; value: T; onPick: (v: T) => void }): JSX.Element {
  return (
    <div className="pills">
      {options.map(([id, l]) => (
        <button key={id} type="button" aria-pressed={value === id} className={`pill ${value === id ? 'pill-on' : ''}`} onClick={() => onPick(id)}>{l}</button>
      ))}
    </div>
  );
}
const Champ = ({ titre, children }: { titre: string; children: ReactNode }): JSX.Element => (
  <label className="rad-champ"><span>{titre}</span>{children}</label>
);
const Bloc = ({ titre, children }: { titre: string; children: ReactNode }): JSX.Element => (
  <div className="question"><div className="question-title">{titre}</div>{children}</div>
);

export default function RadiateursConfigurator({ cat, liste, onChange, onHome, onDemande, onDevis }: Props): JSX.Element {
  const [brouillon, setBrouillon] = useState<ChoixRadiateur>(RADIATEUR_DEFAUT);
  const [table, setTable] = useState(false);
  const r = normaliser(brouillon, cat);
  const t = cat.tailles.get(r.code);
  if (!t) return <div className="card"><p className="hint">Radiateurs Finimetal absents de la base.</p></div>;
  const { k, m } = t;
  const enCours = r.id !== '' && liste.some((e) => e.id === r.id);
  const plat = m.gamme === 'sdb' || m.gamme === 'deco' || m.gamme === 'lamella';
  const maj = (x: Partial<ChoixRadiateur>): void => setBrouillon((d) => normaliser({ ...d, ...x }, cat));
  const nomDe = (code: string): string => { const p = cat.produits.get(code); return p ? `${p.designation} (${p.reference})` : code; };

  // Avec une puissance voulue : la plus petite longueur suffisante, sinon la plus grande.
  const ajuste = (tailles: Taille[], besoin = r.besoin, regime = r.regime): Taille => {
    const s = [...tailles].sort((a, b) => a.l - b.l);
    if (besoin) return s.find((x) => watts(x, regime).w >= besoin) ?? s[s.length - 1];
    return s.reduce((a, b) => (Math.abs(b.l - k.l) < Math.abs(a.l - k.l) ? b : a));
  };
  const auBesoin = (x: { besoin?: number | null; regime?: ChoixRadiateur['regime'] }): void => {
    const besoin = x.besoin === undefined ? r.besoin : x.besoin;
    const regime = x.regime ?? r.regime;
    maj({ besoin, regime, ...(plat || !besoin ? {} : { code: ajuste(m.tailles.filter((y) => y.type === k.type && y.h === k.h), besoin, regime).code }) });
  };
  const prendre = (nom: string, type: string, h: number): void => {
    const mm = cat.modeles.find((x) => x.nom === nom);
    if (!mm) return;
    const base: Partial<ChoixRadiateur> = { modele: nom, c: mm.c.join() === m.c.join() ? r.c : '', marque: m.c.length ? r.marque : RADIATEUR_DEFAUT.marque };
    if (mm.gamme === 'sdb' || mm.gamme === 'deco') { maj({ ...base, code: mm.tailles[0].code }); return; }
    const types = [...new Set(mm.tailles.map((x) => x.type))];
    const ty = types.includes(type) ? type : types.includes('22') ? '22' : types[0];
    const duType = mm.tailles.filter((x) => x.type === ty);
    const hh = [...new Set(duType.map((x) => x.h))].reduce((a, b) => (Math.abs(b - h) < Math.abs(a - h) ? b : a));
    maj({ ...base, code: ajuste(duType.filter((x) => x.h === hh)).code });
  };
  const valider = (): void => {
    const e: ChoixRadiateur = { ...r, id: enCours ? r.id : `r${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}` };
    const ancien = liste.find((x) => x.id === r.id);
    const codes = [...kit(e, cat), ...(ancien ? kit(ancien, cat) : [])].map((x) => x.code);
    onChange(enCours ? liste.map((x) => (x.id === r.id ? e : x)) : [...liste, e], codes);
    setBrouillon({ ...r, id: '', piece: '', qty: 1 });
  };
  const o = r.marque && r.c ? OFFRE[r.c][r.marque] : null;
  const verdict = r.marque && r.c ? COMPAT[r.c][r.marque] : null;
  const role = o ? ROBINETTERIE[r.corps].role : null;
  const retour = o && r.c === 'L' && role !== 'kit+' ? (r.forme === 'd' ? o.rd : o.re) : undefined;
  const tetes = tetesDe(r);
  const v = watts(k, r.regime);
  const memeType = m.tailles.filter((x) => x.type === k.type);
  const option = (c: string): JSX.Element => <option key={c} value={c}>{nomDe(c)}</option>;

  return (
    <div className="config">
      <div className="rubis-top">
        <button type="button" className="btn btn-ghost btn-sm" onClick={onHome}>← Accueil</button>
        <span className="hint">Radiateurs Finimetal et robinetterie</span>
        <Bouton3D
          modele={{
            type: 'radiateur',
            largeur: (m.gamme === 'vert' ? k.l : k.l || 1000) / 1000,
            hauteur: (m.gamme === 'vert' ? k.h : k.h || 600) / 1000,
            profondeur: m.gamme === 'sdb' ? 0.06 : 0.1,
            titre: `${m.nom} — vue 3D`,
          }}
          label="Vue 3D"
        />
      </div>
      <section className="card">
        <h2>{enCours ? 'Modifier le radiateur' : 'Radiateur'}</h2>
        <Pastilles<Gamme> options={GAMMES} value={m.gamme} onPick={(g) => { const mm = cat.modeles.find((x) => x.gamme === g); if (mm && g !== m.gamme) prendre(mm.nom, k.type, g === 'vert' ? 1800 : m.gamme === 'vert' ? 600 : k.h); }} />
        <Champ titre="Modèle">
          <select id="rad-modele" value={m.nom} onChange={(e) => prendre(e.target.value, k.type, k.h)}>
            {cat.modeles.filter((x) => x.gamme === m.gamme).map((x) => <option key={x.nom} value={x.nom}>{x.nom}</option>)}
          </select>
        </Champ>
        <Bloc titre="Régime d’eau"><Pastilles options={REGIMES} value={r.regime} onPick={(regime) => auBesoin({ regime })} /></Bloc>
        {plat ? (
          <Champ titre="Dimensions">
            <select id="rad-taille" value={k.code} onChange={(e) => maj({ code: e.target.value })}>
              {m.tailles.map((x) => <option key={x.code} value={x.code}>{x.nom}{watts(x, r.regime).w ? `, ${fr(watts(x, r.regime).w)} W` : ''}{x.elec ? `, ${fr(x.elec)} W élec.` : ''} ({x.ref})</option>)}
            </select>
          </Champ>
        ) : (
          <>
            <Bloc titre="Type"><Pastilles options={[...new Set(m.tailles.map((x) => x.type))].map((x): [string, string] => [x, x])} value={k.type} onPick={(x) => prendre(m.nom, x, k.h)} /></Bloc>
            <div className="rad-deux">
              <Champ titre="Hauteur, en mm">
                <select id="rad-hauteur" value={k.h} onChange={(e) => maj({ code: ajuste(memeType.filter((x) => x.h === Number(e.target.value))).code })}>
                  {[...new Set(memeType.map((x) => x.h))].map((h) => <option key={h} value={h}>{h}</option>)}
                </select>
              </Champ>
              <Champ titre="Puissance voulue, en W (facultatif)">
                <input id="rad-besoin" type="number" min={0} value={r.besoin ?? ''} onChange={(e) => auBesoin({ besoin: Number(e.target.value) || null })} />
              </Champ>
            </div>
            <Champ titre="Longueur">
              <select id="rad-longueur" value={k.code} onChange={(e) => maj({ code: e.target.value })}>
                {memeType.filter((x) => x.h === k.h).map((x) => <option key={x.code} value={x.code}>{x.l} mm, {fr(watts(x, r.regime).w)} W</option>)}
              </select>
            </Champ>
          </>
        )}
        <p className="info-banner"><strong>{v.w ? `${fr(v.w)} W` : `${fr(k.elec)} W électriques`}</strong> Réf. {k.ref}, p. {k.page}{v.w ? `. Ambiance 20 °C${v.calc ? ', valeur calculée avec la pente du radiateur' : ''}` : ''}</p>
        {!plat && r.besoin && v.w < r.besoin ? <p className="bom-warning">Il manque {fr(r.besoin - v.w)} W. Choisis une hauteur ou un type plus puissant.</p> : null}
        {!k.ok && <p className="bom-warning">Le catalogue se contredit sur cette référence. À confirmer avec Finimetal.</p>}
      </section>

      {m.c.length > 0 ? (
        <section className="card">
          <div className="rad-tete"><h2>Robinetterie</h2><button type="button" className="btn btn-ghost btn-sm" onClick={() => setTable(true)}>Voir les compatibilités</button></div>
          {r.c !== '' && m.c.length > 1 ? <Bloc titre="Raccordement"><Pastilles<Raccordement> options={m.c.map((c): [Raccordement, string] => [c, RACCORDEMENTS[c]])} value={r.c} onPick={(c) => maj({ c })} /></Bloc> : <p className="hint">Raccordement : {RACCORDEMENTS[m.c[0]].toLowerCase()}</p>}
          <Bloc titre="Marque"><Pastilles<Marque | ''> options={[...cles(MARQUES).map((b): [Marque | '', string] => [b, MARQUES[b]]), ['', 'Sans']]} value={r.marque} onPick={(marque) => maj({ marque, corps: '', tete: '' })} /></Bloc>
          {o && verdict && (
            <>
              <p className="hint"><span className={`rad-niveau ${verdict[0]}`}>{NIVEAUX[verdict[0]]}</span> {verdict[1]}</p>
              {m.aVerifier && <p className="bom-warning">Le catalogue ne montre pas clairement les deux orifices à utiliser sur ce modèle. À vérifier avant de commander.</p>}
              <Bloc titre="Forme"><Pastilles<Forme> options={cles(FORMES).filter((f) => o[f]).map((f): [Forme, string] => [f, FORMES[f]])} value={r.forme} onPick={(forme) => maj({ forme, corps: '' })} /></Bloc>
              <Champ titre={r.c === 'E' ? 'Robinet d’arrêt entraxe 50' : 'Corps ou ensemble'}><select id="rad-corps" value={r.corps} onChange={(e) => maj({ corps: e.target.value })}>{(o[r.forme] ?? []).map(option)}</select></Champ>
              {tetes.length > 0 ? <Champ titre="Tête thermostatique"><select id="rad-tete" value={r.tete} onChange={(e) => maj({ tete: e.target.value })}>{tetes.map(option)}<option value="-">Sans tête</option></select></Champ> : <p className="hint">{role?.startsWith('kit') ? 'Tête comprise dans l’ensemble.' : 'Robinet manuel, sans tête.'}</p>}
              {retour && <p className="hint">Retour ajouté : {nomDe(retour)}</p>}
              {sortieEurocone(r) ? <Champ titre={'Raccords de tube 3/4" Eurocône'}><select id="rad-tube" value={r.tube} onChange={(e) => maj({ tube: e.target.value })}>{TUBES.map(([c, l]) => <option key={c} value={c}>{l}</option>)}</select></Champ> : <p className="hint">Raccords côté tube à prévoir selon le robinet.</p>}
            </>
          )}
        </section>
      ) : <p className="hint">Modèle électrique : pas de robinetterie.</p>}

      <section className="card">
        <div className="rad-deux">
          <Champ titre="Pièce"><input id="rad-piece" placeholder="Salon" value={r.piece} onChange={(e) => maj({ piece: e.target.value })} /></Champ>
          <Bloc titre="Quantité"><div className="counter">
            <button type="button" aria-label="Un radiateur de moins" disabled={r.qty <= 1} onClick={() => maj({ qty: r.qty - 1 })}>−</button>
            <span className="counter-value">{r.qty}</span>
            <button type="button" aria-label="Un radiateur de plus" onClick={() => maj({ qty: r.qty + 1 })}>+</button>
          </div></Bloc>
        </div>
        <div className="menu-actions">
          <button type="button" id="rad-ajouter" className="btn btn-primary" onClick={valider}>{enCours ? 'Enregistrer la modification' : 'Ajouter au listing'}</button>
          <button type="button" className="btn btn-primary" onClick={onDevis}>Ajouter au devis</button>
          {enCours && <button type="button" className="btn btn-ghost" onClick={() => setBrouillon({ ...r, id: '', piece: '' })}>Annuler</button>}
        </div>
      </section>

      {liste.length > 0 && (
        <section className="card">
          <h2>Radiateurs du projet : {liste.reduce((n, e) => n + normaliser(e, cat).qty, 0)}</h2>
          <p className="hint">{fr(puissanceTotale(liste, cat))} W en 75/65/20</p>
          <ul className="cloud-list">
            {liste.map((e) => {
              const x = normaliser(e, cat);
              return (
                <li key={e.id} className="cloud-row">
                  <div className="cloud-row-main"><strong>{x.piece || 'Sans pièce'}{x.qty > 1 ? ` x ${x.qty}` : ''}</strong><span className="hint">{nomDe(x.code)}{x.marque ? `, robinetterie ${MARQUES[x.marque]}` : ''}</span></div>
                  <div className="cloud-row-actions">
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => setBrouillon(x)}>Modifier</button>
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => setBrouillon({ ...x, id: '', piece: '' })}>Reprendre</button>
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => onChange(liste.filter((z) => z.id !== e.id), [])}>Retirer</button>
                  </div>
                </li>
              );
            })}
          </ul>
          <button type="button" className="btn btn-primary" onClick={onDemande}>Préparer la demande de prix</button>
        </section>
      )}

      {table && (
        <div className="modal-backdrop" onClick={() => setTable(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-head"><h2>Compatibilité Finimetal et robinetterie</h2><button type="button" className="btn btn-ghost btn-sm" onClick={() => setTable(false)}>Fermer</button></div>
            <p className="hint">« Raccords compatibles » : les filetages et entraxes des deux catalogues concordent, sans qu’un fabricant cite l’association.</p>
            {cles(RACCORDEMENTS).map((c) => (
              <div key={c}><h3>{RACCORDEMENTS[c]}</h3>
                {cles(MARQUES).map((b) => <p key={b} className="rad-compat"><strong>{MARQUES[b]}</strong><span className={`rad-niveau ${COMPAT[c][b][0]}`}>{NIVEAUX[COMPAT[c][b][0]]}</span><span>{COMPAT[c][b][1]}</span></p>)}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
