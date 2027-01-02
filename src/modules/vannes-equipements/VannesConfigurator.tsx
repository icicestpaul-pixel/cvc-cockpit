import { useEffect, useRef, useState } from 'react';
import {
  BRIDES_LABELS,
  EQUIPEMENTS,
  FAMILLES,
  FLANGES_CATALOG,
  MONTAGE_KIT,
  MONTAGE_LABELS,
  trousParBride,
  type BrideType,
  type Equipement,
  type FamilleId,
  type Pn,
} from './vannesEquipementsData';
import EquipementIcon from './EquipementIcon';
import Vanne3D from './Vanne3D';
import {
  VANNE_VIDE,
  apercuKit,
  brideItem,
  brideRetenue,
  equipementDe,
  libelleDn,
  libelleQuantite,
  pnEffectif,
  vue3D,
  type ChoixVanne,
} from './regles';

type Props = {
  liste: ChoixVanne[];
  onChange: (liste: ChoixVanne[]) => void;
  onHome: () => void;
  onDevis: () => void;
};

function normaliser(x: ChoixVanne, eq: Equipement | undefined): ChoixVanne {
  if (!eq) return { ...VANNE_VIDE };
  const dn = eq.variantes.some((v) => v.dn === x.dn) ? x.dn : eq.variantes[0].dn;
  return {
    ...VANNE_VIDE,
    ...x,
    equipementId: eq.id,
    dn,
    qty: Math.max(1, Math.floor(x.qty) || 1),
    pn: pnEffectif(dn, x.pn === 'PN10' ? 'PN10' : 'PN16', eq.pnFixe),
  };
}

const BRIDES: [BrideType, string][] = [
  ['collerette_11B1', 'Collerette 11/B1'],
  ['collerette_ez', 'Collerette EZ 11/B1'],
  ['plate_01A', 'Plate 01/A'],
  ['taraudee_din', 'Taraudée DIN'],
  ['taraudee_bsp', 'Taraudée BSP 13/B1'],
];

const PNS: [Pn, string][] = [
  ['PN10', 'PN10'],
  ['PN16', 'PN16'],
];

function Pastilles<T extends string>({
  options,
  value,
  onPick,
}: {
  options: [T, string][];
  value: T;
  onPick: (v: T) => void;
}): JSX.Element {
  return (
    <div className="pills">
      {options.map(([id, l]) => (
        <button
          key={id}
          type="button"
          aria-pressed={value === id}
          className={`pill ${value === id ? 'pill-on' : ''}`}
          onClick={() => onPick(id)}
        >
          {l}
        </button>
      ))}
    </div>
  );
}

const AcsBadge = (): JSX.Element => (
  <span className="van-acs" title="Certifié ACS — Eau Potable">
    ACS
  </span>
);

export default function VannesConfigurator({ liste, onChange, onHome, onDevis }: Props): JSX.Element {
  const [famille, setFamille] = useState<FamilleId>('papillons');
  const [brouillon, setBrouillon] = useState<ChoixVanne>({ ...VANNE_VIDE });

  const eq = equipementDe(brouillon.equipementId);
  const x = normaliser(brouillon, eq);
  const enCours = x.id !== '' && liste.some((e) => e.id === x.id);
  const familleEquipements = EQUIPEMENTS.filter((e) => e.famille === famille);
  const infoFamille = FAMILLES.find((f) => f.id === famille);
  const trois = eq ? vue3D(x) : null;
  const kit = eq ? apercuKit(x) : [];
  const montage = eq?.montage;
  const aBrides = montage !== undefined && montage !== 'THREADED';
  const tirantsPossibles = x.avecKit && (montage === 'WAFER_LUG_CENTERING' || montage === 'WAFER_CHECK_VALVE');
  const brideAttendue = aBrides ? brideRetenue(x.bride, x.dn, x.pn) : null;

  const fiche = useRef<HTMLElement>(null);
  useEffect(() => {
    if (brouillon.equipementId) fiche.current?.scrollIntoView({ block: 'start' });
  }, [brouillon.equipementId]);

  const maj = (patch: Partial<ChoixVanne>): void => setBrouillon((d) => ({ ...d, ...patch }));

  const choisir = (e: Equipement): void => {
    setBrouillon({ ...VANNE_VIDE, equipementId: e.id, dn: e.variantes[0].dn, jointsSandwich: e.montage === 'WAFER_CHECK_VALVE' });
  };

  const valider = (devis = false): void => {
    if (!eq) return;
    const item: ChoixVanne = {
      ...x,
      id: enCours && x.id ? x.id : `v${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
      repere: x.repere.trim(),
    };
    const suivante = enCours ? liste.map((e) => (e.id === item.id ? item : e)) : [...liste, item];
    onChange(suivante);
    setBrouillon({ ...VANNE_VIDE });
    if (devis) onDevis();
  };

  const resume = (c: ChoixVanne): string => {
    const e = equipementDe(c.equipementId);
    if (!e) return '';
    const morceaux = [MONTAGE_LABELS[e.montage], libelleDn(c.dn)];
    if (e.montage !== 'THREADED' && c.avecKit) morceaux.push(BRIDES_LABELS[brideRetenue(c.bride, c.dn, pnEffectif(c.dn, c.pn, e.pnFixe)).type]);
    if (e.montage === 'FLANGED_STANDARD' && c.avecKit && c.dn >= 200) morceaux.push(pnEffectif(c.dn, c.pn, e.pnFixe));
    if (e.montage !== 'THREADED' && !c.avecKit) morceaux.push('vanne nue');
    return morceaux.join(' • ');
  };

  return (
    <div className="config">
      <div className="rubis-top">
        <button type="button" className="btn btn-ghost btn-sm" onClick={onHome}>
          ← Accueil
        </button>
        <span className="hint">Vannes et équipements — robinetterie industrielle, codes Cosmac et kits de raccordement</span>
      </div>

      <section className="card">
        <h2>Vannes et équipements</h2>
        <div className="pills" role="tablist" aria-label="Familles d’équipements">
          {FAMILLES.map((f) => (
            <button
              key={f.id}
              type="button"
              role="tab"
              aria-selected={famille === f.id}
              className={`pill van-tab ${famille === f.id ? 'pill-on' : ''}`}
              onClick={() => {
                setFamille(f.id);
                if (eq) setBrouillon({ ...VANNE_VIDE });
              }}
            >
              <EquipementIcon famille={f.id} size={18} />
              {f.label}
            </button>
          ))}
        </div>
        <p className="hint">{infoFamille?.hint}</p>
        {!eq && [false, true].map((ancien) => {
          const cartes = familleEquipements.filter((e) => Boolean(e.source) === ancien);
          if (cartes.length === 0) return null;
          const grille = (
        <div className="choice-grid two">
          {cartes.map((e) => (
            <div
              key={e.id}
              className="choice menu-card"
              role="button"
              tabIndex={0}
              onClick={() => choisir(e)}
              onKeyDown={(ev) => {
                if (ev.key === 'Enter' || ev.key === ' ') {
                  ev.preventDefault();
                  choisir(e);
                }
              }}
            >
              <span className="van-card-head">
                <span className="van-card-icone">
                  <EquipementIcon famille={e.famille} size={38} />
                </span>
                <span className="van-card-tags">
                  <span className="marque-chip">{e.marque}</span>
                  {e.acs && <AcsBadge />}
                </span>
              </span>
              <strong>{e.nom}</strong>
              <span className="choice-sub">{MONTAGE_LABELS[e.montage]}</span>
              <span className="choice-meta">
                {e.variantes.length} DN de {eqDnMin(e)} à {eqDnMax(e)}
                {e.codesACompleter ? ' • codes Cosmac à compléter' : e.source ? ` • codes Cosmac (${e.source}) à confirmer` : ''}
              </span>
              {liste.some((c) => c.equipementId === e.id) && <span className="pack-tag">Dans le pack</span>}
            </div>
          ))}
        </div>
          );
          return ancien ? (
            <details key="ancien" className="question">
              <summary>Références d’anciens catalogues, à confirmer ({cartes.length})</summary>
              {grille}
            </details>
          ) : (
            <div key="actuel">{grille}</div>
          );
        })}
      </section>

      {eq && (
        <section className="card van-fiche" ref={fiche}>
          <div className="rad-tete">
            <h2>
              {eq.nom} <span className="marque-chip">{eq.marque}</span> {eq.acs && <AcsBadge />}
            </h2>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setBrouillon({ ...VANNE_VIDE })}>
              Changer d’équipement
            </button>
          </div>
          <p className="hint">{eq.caracteristiques}</p>
          {trois && <Vanne3D params={trois.params} etiquettes={trois.etiquettes} />}
          {eq.codesACompleter && (
            <p className="bom-warning">
              Les codes Cosmac de cette famille ne sont pas encore renseignés : les lignes du listing seront marquées
              « à compléter ».
            </p>
          )}

          <label className="rad-champ">
            <span>Diamètre</span>
            <select
              id="van-dn"
              value={x.dn}
              onChange={(ev) => maj({ dn: Number(ev.target.value) })}
            >
              {eq.variantes.map((v) => (
                <option key={v.dn} value={v.dn}>
                  {libelleDn(v.dn)}
                  {v.cosmac ? ` — ${v.cosmac}` : ' — code Cosmac à compléter'}
                </option>
              ))}
            </select>
          </label>

          {aBrides && (
            <>
              <div className="question">
                <div className="question-title">Montage</div>
                <p className="hint">{montage && MONTAGE_KIT[montage]}</p>
                <label className="van-check">
                  <input
                    type="checkbox"
                    checked={!x.avecKit}
                    onChange={(ev) => maj({ avecKit: !ev.target.checked })}
                  />
                  <span>Fournir la vanne nue uniquement (décocher tout le kit d’accessoires)</span>
                </label>
              </div>

              {x.avecKit && (
                <>
                  {x.dn >= 200 && (
                    <div className="question">
                      <div className="question-title">Pression nominale (à partir du DN200)</div>
                      <Pastilles<Pn> options={eq.pnFixe ? PNS.filter(([p]) => p === eq.pnFixe) : PNS} value={x.pn} onPick={(pn) => maj({ pn })} />
                      <p className="hint">
                        {x.pn === 'PN16'
                          ? 'PN16 : 12 trous par bride.'
                          : `PN10 : ${trousParBride(x.dn, 'PN10')} trous par bride.`}
                      </p>
                    </div>
                  )}
                  <div className="question">
                    <div className="question-title">Type de bride</div>
                    <Pastilles<BrideType> options={BRIDES} value={x.bride} onPick={(bride) => maj({ bride })} />
                    <p className="hint">
                      {FLANGES_CATALOG[x.bride].label} — {FLANGES_CATALOG[x.bride].marque}
                      {brideItem(x.bride, x.dn, x.pn) ? '' : ` (absente du catalogue en DN ${x.dn}${x.dn >= 200 ? ` ${x.pn}` : ''})`}
                    </p>
                    {brideAttendue?.substitut && (
                      <p className="bom-warning">
                        Bride {BRIDES_LABELS[x.bride]} indisponible en DN {x.dn} : {BRIDES_LABELS[brideAttendue.type]} retenue.
                      </p>
                    )}
                  </div>
                  {tirantsPossibles && (
                    <div className="question">
                      <div className="question-title">
                        {montage === 'WAFER_CHECK_VALVE' ? 'Tirants traversants' : 'Tirants et écrous'}
                      </div>
                      <Pastilles<'standard' | 'filetees'>
                        options={[
                          ['standard', 'Tirants + écrous'],
                          ['filetees', 'Tige filetée 1 m (M16 / M20 / M24)'],
                        ]}
                        value={x.tirantsFiletes ? 'filetees' : 'standard'}
                        onPick={(v) => maj({ tirantsFiletes: v === 'filetees' })}
                      />
                      <p className="hint">
                        {x.tirantsFiletes
                          ? 'Tige filetée zinguée 1 m (F14911 M16, F14912 M20, F14913 M24), à recouper. Écrous conservés, 2 par tirant.'
                          : 'Tirants zingués sans écrous et écrous hexagonaux zingués, 2 écrous par tirant.'}
                      </p>
                    </div>
                  )}
                  {montage === 'WAFER_CHECK_VALVE' && (
                    <div className="question">
                      <div className="question-title">Joints du clapet sandwich</div>
                      <label className="van-check">
                        <input
                          type="checkbox"
                          checked={x.jointsSandwich}
                          onChange={(ev) => maj({ jointsSandwich: ev.target.checked })}
                        />
                        <span>Ajouter 2 joints fibre ACS rose 2 mm</span>
                      </label>
                      <p className="hint">
                        Comptés par défaut. Décoche si le clapet a déjà ses joints sur les deux faces.
                      </p>
                    </div>
                  )}
                  {eq.optionRincage && x.dn >= 50 && (
                    <div className="question">
                      <div className="question-title">Option du filtre à brides</div>
                      <label className="van-check">
                        <input
                          type="checkbox"
                          checked={x.robinetRincage}
                          onChange={(ev) => maj({ robinetRincage: ev.target.checked })}
                        />
                        <span>Ajouter robinet de rinçage filtre EZfitt</span>
                      </label>
                      <p className="hint">
                        {x.dn <= 100
                          ? 'Robinet de rinçage 1/2" (P56960) pour DN50 à DN100.'
                          : 'Robinet de rinçage 3/4" (P56961) pour DN125 et plus.'}
                      </p>
                    </div>
                  )}
                </>
              )}
            </>
          )}

          <div className="question">
            <div className="question-title">Équipements générés avec la sélection</div>
            <ul className="van-kit">
              {kit.map((l, i) => (
                <li key={`${l.reference}-${i}`} className={l.qteUnitaire === 0 ? 'van-kit-zero' : ''}>
                  <span className="van-kit-ref mono" title={l.aCompleter ? 'Code Cosmac à compléter' : l.reference}>
                    {l.aCompleter ? 'À compléter' : l.reference}
                  </span>
                  <span className="van-kit-label" title={l.infobulle}>
                    {l.libelle}
                    {l.infobulle && <span className="van-kit-info" title={l.infobulle}>ⓘ</span>}
                  </span>
                  <span className="van-kit-qty">
                    {l.qteUnitaire} × {l.qteTotale}
                  </span>
                </li>
              ))}
            </ul>
            <p className="hint">
              Quantités pour {libelleQuantite(Math.max(1, x.qty))} : « par unité × total ».
            </p>
          </div>

          <div className="rad-deux">
            <label className="rad-champ">
              <span>Repère (facultatif)</span>
              <input
                id="van-repere"
                placeholder="V1"
                value={x.repere}
                onChange={(ev) => maj({ repere: ev.target.value })}
              />
            </label>
            <div className="rad-champ">
              <span>Quantité</span>
              <div className="counter">
                <button
                  type="button"
                  aria-label="Un équipement de moins"
                  disabled={x.qty <= 1}
                  onClick={() => maj({ qty: x.qty - 1 })}
                >
                  −
                </button>
                <span className="counter-value">{x.qty}</span>
                <button type="button" aria-label="Un équipement de plus" onClick={() => maj({ qty: x.qty + 1 })}>
                  +
                </button>
              </div>
            </div>
          </div>

          <div className="menu-actions">
            <button type="button" id="van-ajouter" className="btn btn-primary" onClick={() => valider(false)}>
              {enCours ? 'Enregistrer la modification' : 'Ajouter au listing'}
            </button>
            <button type="button" className="btn btn-primary" onClick={() => valider(true)}>
              Ajouter au devis
            </button>
            {enCours && (
              <button type="button" className="btn btn-ghost" onClick={() => setBrouillon({ ...VANNE_VIDE })}>
                Annuler
              </button>
            )}
          </div>
        </section>
      )}

      {liste.length > 0 && (
        <section className="card">
          <h2>Équipements du projet : {liste.reduce((n, c) => n + Math.max(1, c.qty), 0)}</h2>
          <ul className="cloud-list">
            {liste.map((c) => {
              const e = equipementDe(c.equipementId);
              if (!e) return null;
              return (
                <li key={c.id} className="cloud-row">
                  <div className="cloud-row-main">
                    <strong>
                      {c.repere || 'Sans repère'}
                      {c.qty > 1 ? ` x ${c.qty}` : ''}
                    </strong>
                    <span className="hint">
                      {e.nom} — {resume(c)}
                      {e.acs ? ' — ACS' : ''}
                    </span>
                  </div>
                  <div className="cloud-row-actions">
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => {
                        setFamille(e.famille);
                        setBrouillon({ ...c });
                      }}
                    >
                      Modifier
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => onChange(liste.filter((z) => z.id !== c.id))}
                    >
                      Retirer
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
          <div className="menu-actions">
            <button type="button" className="btn btn-primary" onClick={onDevis}>
              Voir le listing et le devis
            </button>
          </div>
        </section>
      )}
    </div>
  );
}

const eqDnMin = (e: Equipement): string => `DN${Math.min(...e.variantes.map((v) => v.dn))}`;
const eqDnMax = (e: Equipement): string => `DN${Math.max(...e.variantes.map((v) => v.dn))}`;
