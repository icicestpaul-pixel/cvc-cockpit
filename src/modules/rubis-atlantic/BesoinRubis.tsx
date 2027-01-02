import type { Catalog } from '../chaudieres-atlantic/catalogDb';
import { Question } from './RubisConfigurator';
import { TYPOLOGIES, modelesDe, rubisSuffisant, type Besoin, type Dimensionnement } from './dimensionnement';
import type { RubisAnswers, RubisTemperature } from './rules';
import './rubis.css';

type Maj = (patch: Partial<RubisAnswers>) => void;

const nb = (n: number, dec = 0): string => n.toLocaleString('fr-FR', { maximumFractionDigits: dec });

function Pastilles<T extends string | number>({
  choix,
  valeur,
  onChoix,
}: {
  choix: [T, string][];
  valeur: T;
  onChoix: (v: T) => void;
}): JSX.Element {
  return (
    <div className="pills">
      {choix.map(([v, texte]) => (
        <button key={v} type="button" aria-pressed={v === valeur} className={`pill ${v === valeur ? 'pill-on' : ''}`} onClick={() => onChoix(v)}>
          {texte}
        </button>
      ))}
    </div>
  );
}

function Nombre({ label, valeur, onValeur, placeholder }: { label: string; valeur: number | null; onValeur: (n: number | null) => void; placeholder?: string }): JSX.Element {
  return (
    <label className="rubis-champ">
      <span>{label}</span>
      <input
        type="number"
        min={0}
        step="any"
        inputMode="decimal"
        className="rubis-input"
        placeholder={placeholder}
        value={valeur || ''}
        onChange={(e) => onValeur(e.target.value === '' ? null : Math.max(0, Number(e.target.value) || 0))}
      />
    </label>
  );
}

/** Saisie du besoin : bâtiment, température primaire, bouclage. */
export function BesoinEtape({ a, d, update }: { a: RubisAnswers; d: Dimensionnement; update: Maj }): JSX.Element {
  const b = a.besoin;
  const maj = (patch: Partial<Besoin>): void => update({ besoin: { ...b, ...patch } });
  return (
    <>
      <Question title="Besoin en eau chaude">
        <Pastilles
          choix={[['logements', 'Logements'], ['connu', 'Puissance déjà connue']]}
          valeur={b.mode}
          onChoix={(mode) => maj({ mode })}
        />
      </Question>
      {b.mode === 'logements' ? (
        <>
          <Question title="Nombre de logements par type">
            <div className="rubis-logements">
              {TYPOLOGIES.map((t) => (
                <Nombre
                  key={t}
                  label={t === 'T6' ? 'T6 et +' : t}
                  placeholder="0"
                  valeur={b.logements[t]}
                  onValeur={(n) => maj({ logements: { ...b.logements, [t]: n ?? 0 } })}
                />
              ))}
            </div>
            <Pastilles choix={[['social', 'Parc social'], ['prive', 'Parc privé']]} valeur={b.parc} onChoix={(parc) => maj({ parc })} />
          </Question>
          <Question title="Bouclage ECS">
            <Pastilles
              choix={[['estime', 'Pertes estimées'], ['connu', 'Pertes connues'], ['sans', 'Sans bouclage']]}
              valeur={b.bouclage}
              onChoix={(bouclage) => maj({ bouclage })}
            />
            {b.bouclage === 'connu' && (
              <div className="rubis-logements">
                <Nombre label="Pertes (kW)" valeur={b.pertesKw} onValeur={(pertesKw) => maj({ pertesKw })} />
                <Nombre
                  label="Débit (L/h)"
                  placeholder={d.bouclage.pertes ? nb((d.bouclage.pertes * 860) / 5) : 'pour 5 K'}
                  valeur={b.debitBoucle}
                  onValeur={(debitBoucle) => maj({ debitBoucle })}
                />
              </div>
            )}
            {a.type === 'si' && b.bouclage !== 'sans' && (
              <Pastilles
                choix={[['haut', 'Retour au milieu ou tiers haut du ballon'], ['bas', 'Retour en bas du ballon']]}
                valeur={b.retour}
                onChoix={(retour) => maj({ retour })}
              />
            )}
          </Question>
        </>
      ) : (
        <Question title="Puissance ECS nécessaire, bouclage compris (kW)">
          <Nombre label="kW" valeur={a.puissanceEcs} onValeur={(puissanceEcs) => update({ puissanceEcs })} />
        </Question>
      )}
      <Question title="Température primaire">
        <Pastilles<RubisTemperature>
          choix={[[80, '80 °C'], [70, '70 °C'], [65, '65 °C']]}
          valeur={a.temperature}
          onChoix={(temperature) => update({ temperature })}
        />
      </Question>
      {a.type === 'si' && (
        <Question title="Circulateurs quand le ballon est chaud">
          <Pastilles
            choix={[['marche', 'Toujours en marche'], ['arret', 'Arrêt (kit économies et performances)']]}
            valeur={a.kitEco ? 'arret' : 'marche'}
            onChoix={(v) => update({ kitEco: v === 'arret' })}
          />
        </Question>
      )}
    </>
  );
}

/** Résultat du calcul, visible à toutes les étapes. */
export function ResultatRubis({
  a,
  d,
  catalog,
  boilerPower,
  update,
}: {
  a: RubisAnswers;
  d: Dimensionnement;
  catalog: Catalog;
  boilerPower: number | null;
  update: Maj;
}): JSX.Element {
  const r = d.retenu;
  const suffisant = rubisSuffisant(a, d, catalog);
  const attributs = modelesDe(catalog, a.type).find((m) => m.attributes.modele === a.modele)?.attributes;
  const kw = attributs ? attributs[`kw_${a.temperature}`] * a.qty : 0;
  const reprendre = (
    <button type="button" className="btn btn-primary btn-sm" onClick={() => update({ auto: true, ballonFixe: false })}>
      Reprendre la proposition automatique
    </button>
  );

  if (!r || (a.auto && !r.rubis)) {
    return (
      <div className="rubis-resultat" role="status">
        <strong>{a.auto ? 'Rubis Evo à dimensionner' : `Rubis Evo ${a.modele}, choix manuel`}</strong>
        <span>{d.manque ?? 'Aucun modèle du catalogue ne couvre ce besoin, même à 4 appareils : consulte Atlantic.'}</span>
        {!a.auto && reprendre}
      </div>
    );
  }

  const e = r.exigence;
  const chiffres: [string, string][] = [
    ['Besoin', `${nb(e.kW, 1)} kW`],
    [a.type === 'i' ? 'Débit de pointe à 60 °C' : 'Débit de charge', `${nb(e.debit / 1000, 2)} m³/h`],
    [`Rubis à ${a.temperature} °C`, `${nb(kw)} kW`],
  ];
  if (d.v10 != null) chiffres.push(['Pointe 10 min à 60 °C', `${nb(d.v10)} L`]);
  if (r.litres > 0) chiffres.push(['Ballon', `${nb(r.litres)} L`]);

  return (
    <div className={`rubis-resultat ${suffisant ? 'rubis-ok' : 'rubis-ko'}`} role="status">
      <span className="rubis-etiquette">{a.auto ? 'Proposition automatique' : suffisant ? 'Choix manuel, suffisant' : 'Choix manuel, insuffisant'}</span>
      <strong>
        {a.qty > 1 ? `${a.qty} × ` : ''}Rubis Evo {a.modele}
        {r.ballon ? ` + ${r.ballonQty > 1 ? `${r.ballonQty} × ` : ''}${nomBallon(r.ballon.designation)}` : ''}
      </strong>
      <dl>
        {chiffres.map(([t, v]) => (
          <div key={t}>
            <dt>{t}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
      {boilerPower != null && (
        <span className={boilerPower >= e.kW ? '' : 'rubis-alerte'}>
          Chaudières du projet : {nb(boilerPower)} kW, {boilerPower >= e.kW ? 'elles couvrent' : 'elles ne couvrent pas'} ce besoin ECS (chauffage non compté).
        </span>
      )}
      {a.qty > 1 && <span className="rubis-alerte">Un seul appareil ne suffit pas : montage en parallèle à faire valider par Atlantic.</span>}
      {d.notes.map((t) => (
        <span key={t} className="rubis-alerte">{t}</span>
      ))}
      {(!a.auto || a.ballonFixe) && reprendre}

      {a.type === 'si' && a.ballonFourni && d.couples.length > 1 && (
        <details>
          <summary>Comparer les couples ballon et puissance</summary>
          <table>
            <thead>
              <tr>
                <th>Ballon</th>
                <th>Besoin</th>
                <th>Rubis Evo</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {d.couples.map((c) => {
                const pris = c.ballon?.code === r.ballon?.code && c.ballonQty === r.ballonQty;
                return (
                  <tr key={`${c.ballon?.code}-${c.ballonQty}`} className={pris ? 'rubis-pris' : ''}>
                    <td>{nb(c.litres)} L</td>
                    <td>{nb(c.exigence.kW, 1)} kW</td>
                    <td>{c.rubis ? `${c.rubis.qty > 1 ? `${c.rubis.qty} × ` : ''}${c.rubis.modele}` : 'aucun'}</td>
                    <td>
                      {pris ? (
                        'Retenu'
                      ) : (
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          aria-label={`Prendre le ballon de ${nb(c.litres)} L`}
                          onClick={() => update({ auto: true, ballonFixe: true, ballonCode: c.ballon?.code ?? null, ballonQty: c.ballonQty })}
                        >
                          Prendre
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </details>
      )}
      <details>
        <summary>Détail du calcul</summary>
        <ul>
          {d.n > 0 && a.besoin.mode === 'logements' && (
            <>
              <li>
                {nb(d.n)} logements, soit {nb(d.ns, 1)} logements standards.
              </li>
              <li>
                Bouclage : {nb(d.bouclage.pertes, 1)} kW de pertes, {nb(d.bouclage.debit)} L/h.
              </li>
              {a.type === 'i' ? (
                <li>Puissance = débit de pointe instantané (468 × n^0,503 L/h) chauffé de 10 à 60 °C + pertes de bouclage.</li>
              ) : (
                <>
                  <li>
                    Volume possible : {nb(d.vMin ?? 0)} à {nb(d.vMax ?? 0)} L.
                  </li>
                  <li>
                    Puissance = logements standards × {d.arrets ? '17 × V^-0,385' : '14 × V^-0,365'} + supplément de bouclage.
                  </li>
                  <li>Débit de bouclage inférieur au débit secondaire du Rubis Evo (catalogue Atlantic p. 234).</li>
                </>
              )}
            </>
          )}
          <li>Modèle : le premier du tableau « Sélection de l’échangeur » qui couvre le besoin (catalogue Atlantic p. {a.type === 'i' ? 229 : 231}).</li>
          <li>Besoin des logements : guide ADEME / COSTIC 2019. Eau froide à 10 °C, eau chaude à 60 °C.</li>
        </ul>
      </details>
    </div>
  );
}

/** « Ballon de stockage ECS Corhydro 500 — bride — … » → « Corhydro 500 » */
const nomBallon = (designation: string): string => designation.split(' — ')[0].replace(/^Ballon de stockage ECS /, '');
