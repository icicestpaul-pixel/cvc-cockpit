import { useState } from 'react';
import type { ReactNode } from 'react';
import type { Catalog } from '../chaudieres-atlantic/catalogDb';
import type { BallonAttributes, BallonVariant, RubisVariant } from './types';
import {
  normalizeRubisAnswers,
  rubisCirculatorChoices,
  rubisCode,
  rubisConfigLabel,
  rubisKwAt,
  rubisPowerKw,
  type RubisAnswers,
  type RubisTemperature,
  type RubisType,
} from './rules';

type Props = {
  catalog: Catalog;
  answers: RubisAnswers;
  onChange: (next: RubisAnswers) => void;
  onReset: () => void;
  onHome: () => void;
  onDevis: () => void;
  boilerPower: number | null;
};

const TEMPERATURES: RubisTemperature[] = [80, 70, 65];

const OUVERTURE_LABELS: Record<BallonAttributes['ouverture'], string> = {
  bride: 'Bride',
  trou: 'Trou d’homme',
};

const JAQUETTE_LABELS: Record<BallonAttributes['jaquette'], string> = {
  souple: 'Jaquette souple',
  tolee: 'Jaquette tôlée',
  integree: 'Jaquette intégrée',
};

function fr(n: number): string {
  return String(n).replace('.', ',');
}

function kwKey(temperature: RubisTemperature): 'kw_80' | 'kw_70' | 'kw_65' {
  return (`kw_${temperature}` as 'kw_80' | 'kw_70' | 'kw_65');
}

function m3hKey(temperature: RubisTemperature): 'm3h_80' | 'm3h_70' | 'm3h_65' {
  return (`m3h_${temperature}` as 'm3h_80' | 'm3h_70' | 'm3h_65');
}

function unique<T>(values: T[]): T[] {
  return [...new Set(values)];
}

export default function RubisConfigurator({
  catalog,
  answers,
  onChange,
  onReset,
  onHome,
  onDevis,
  boilerPower,
}: Props) {
  const a = normalizeRubisAnswers(answers, catalog);
  const [step, setStep] = useState(0);

  const update = (patch: Partial<RubisAnswers>): void => {
    onChange(normalizeRubisAnswers({ ...a, ...patch }, catalog));
  };

  const steps =
    a.type === 'si'
      ? (['Type', 'Modèle', 'Circulateurs', 'Ballon', 'Options'] as const)
      : (['Type', 'Modèle', 'Circulateurs', 'Options'] as const);
  const safeStep = Math.min(step, steps.length - 1);

  const variants = catalog.rubis.filter((r) => r.attributes.type === a.type);
  const minKw = a.puissanceEcs;
  const visibleModels = minKw
    ? variants.filter((v) => v.attributes[kwKey(a.temperature)] >= minKw)
    : variants;

  // Un même modèle existe en plusieurs variantes (circulateurs) : on n'affiche qu'une carte par modèle.
  const series = new Map<string, RubisVariant[]>();
  const seenModeles = new Set<string>();
  for (const v of visibleModels) {
    if (seenModeles.has(v.attributes.modele)) continue;
    seenModeles.add(v.attributes.modele);
    const key = v.attributes.serie || '—';
    const list = series.get(key);
    if (list) list.push(v);
    else series.set(key, [v]);
  }

  const currentVariant = variants.find(
    (v) => v.attributes.modele === a.modele && v.code === rubisCode(a),
  );
  const currentReference = currentVariant?.reference ?? null;

  const ballons = catalog.ballons;
  const currentBallon: BallonVariant | undefined = ballons.find((b) => b.code === a.ballonCode) ?? ballons[0];
  const cb = currentBallon?.attributes;
  const gammes = unique(ballons.map((b) => b.attributes.gamme));
  const litresOptions = cb
    ? unique(ballons.filter((b) => b.attributes.gamme === cb.gamme).map((b) => b.attributes.litres))
    : [];
  const ouvertureOptions = cb
    ? unique(
        ballons
          .filter((b) => b.attributes.gamme === cb.gamme && b.attributes.litres === cb.litres)
          .map((b) => b.attributes.ouverture),
      )
    : [];
  const jaquetteOptions = cb
    ? unique(
        ballons
          .filter(
            (b) =>
              b.attributes.gamme === cb.gamme &&
              b.attributes.litres === cb.litres &&
              b.attributes.ouverture === cb.ouverture,
          )
          .map((b) => b.attributes.jaquette),
      )
    : [];

  const selectBallon = (b: BallonVariant | undefined): void => {
    if (b) update({ ballonCode: b.code, ballonFourni: true });
  };

  const rubisKw = rubisKwAt(a, catalog);
  const rubisTotal = rubisPowerKw(a, catalog);

  return (
    <div className="config">
      <div className="rubis-top">
        <button type="button" className="btn btn-ghost btn-sm" onClick={onHome}>
          ← Accueil
        </button>
        <span className="hint">Rubis Evo — producteur d’eau chaude sanitaire</span>
      </div>

      <div className="info-banner">
        <strong>Pour information :</strong> puissance chaudières{' '}
        {boilerPower != null ? `${fr(boilerPower)} kW` : 'non sélectionnée'} • puissance Rubis Evo à{' '}
        {a.temperature} °C primaire{' '}
        {rubisTotal != null ? `${fr(rubisTotal)} kW (${a.qty} × ${fr(rubisKw ?? 0)} kW)` : '—'}.
        Sans conclusion sur le dimensionnement.
      </div>

      <div className="stepper">
        {steps.map((label, i) => (
          <button
            key={label}
            type="button"
            className={`step ${i === safeStep ? 'step-active' : ''} ${i < safeStep ? 'step-done' : ''}`}
            onClick={() => setStep(i)}
          >
            <span className="step-num">{i + 1}</span>
            <span>{label}</span>
          </button>
        ))}
      </div>

      {safeStep === 0 && (
        <section className="card">
          <h2>Quel type de Rubis Evo ?</h2>
          <div className="choice-grid two">
            {(
              [
                { id: 'i', title: 'Instantané', sub: 'Sans ballon ECS' },
                { id: 'si', title: 'Semi-instantané / semi-accumulé', sub: 'Avec ballon ECS' },
              ] as { id: RubisType; title: string; sub: string }[]
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                className={`choice ${a.type === t.id ? 'choice-on' : ''}`}
                onClick={() => update({ type: t.id })}
              >
                <strong>{t.title}</strong>
                <span className="choice-sub">{t.sub}</span>
              </button>
            ))}
          </div>
          <p className="note">Duplex : nous consulter.</p>
        </section>
      )}

      {safeStep === 1 && (
        <section className="card">
          <h2>Quel modèle ?</h2>
          <Question title="Température primaire">
            <div className="pills">
              {TEMPERATURES.map((t) => (
                <button
                  key={t}
                  type="button"
                  className={`pill ${a.temperature === t ? 'pill-on' : ''}`}
                  onClick={() => update({ temperature: t })}
                >
                  {t} °C
                </button>
              ))}
            </div>
          </Question>
          <Question title="Puissance ECS nécessaire (kW) — facultatif">
            <input
              type="number"
              min={0}
              step={1}
              className="rubis-input"
              placeholder="Masque les modèles trop faibles"
              value={a.puissanceEcs ?? ''}
              onChange={(e) => {
                const v = e.target.value.trim();
                update({ puissanceEcs: v === '' ? null : Math.max(0, Number(v) || 0) });
              }}
            />
          </Question>
          <p className="note">Valeurs pour un secondaire 10/60 °C.</p>
          {series.size === 0 && (
            <p className="hint">Aucun modèle ne couvre cette puissance ECS à cette température.</p>
          )}
          {[...series.entries()].map(([serie, list]) => (
            <Question key={serie} title={serie === '—' ? 'Modèles' : `Série ${serie}`}>
              <div className="power-grid rubis-grid">
                {list.map((v) => (
                  <button
                    key={v.code}
                    type="button"
                    className={`power ${a.modele === v.attributes.modele ? 'power-on' : ''}`}
                    onClick={() => update({ modele: v.attributes.modele })}
                  >
                    <strong>{v.attributes.modele}</strong>
                    <span>{fr(v.attributes[kwKey(a.temperature)])} kW</span>
                    <span className="mono">{fr(v.attributes[m3hKey(a.temperature)])} m³/h</span>
                  </button>
                ))}
              </div>
            </Question>
          ))}
        </section>
      )}

      {safeStep === 2 && (
        <section className="card">
          <h2>Circulateurs</h2>
          <div className="pills">
            {rubisCirculatorChoices(a.type).map((c) => (
              <button
                key={c.label}
                type="button"
                className={`pill ${
                  a.circulateursPrimaires === c.primaires &&
                  a.circulateursSecondaires === c.secondaires
                    ? 'pill-on'
                    : ''
                }`}
                onClick={() =>
                  update({
                    circulateursPrimaires: c.primaires,
                    circulateursSecondaires: c.secondaires,
                  })
                }
              >
                {c.label}
              </button>
            ))}
          </div>
          <p className="note">
            La référence suit ce choix :{' '}
            <span className="mono">{currentReference ?? '—'}</span>
          </p>

          <Question title="Nombre de Rubis Evo">
            <div className="counter">
              <button type="button" onClick={() => update({ qty: a.qty - 1 })} disabled={a.qty <= 1}>
                −
              </button>
              <span className="counter-value">{a.qty} Rubis Evo</span>
              <button type="button" onClick={() => update({ qty: a.qty + 1 })} disabled={a.qty >= 4}>
                +
              </button>
            </div>
          </Question>
        </section>
      )}

      {safeStep === 3 && a.type === 'si' && (
        <section className="card">
          <h2>Ballon ECS</h2>
          <label className="toggle">
            <input
              type="checkbox"
              checked={!a.ballonFourni}
              onChange={(e) => update({ ballonFourni: !e.target.checked })}
            />
            <span className="toggle-box" aria-hidden="true" />
            <span>
              <strong>Ballon non fourni</strong>
              <span className="toggle-hint">Affiche « Ballon ECS à prévoir » dans le pack.</span>
            </span>
          </label>

          {!a.ballonFourni ? (
            <p className="note">Ballon ECS à prévoir.</p>
          ) : (
            <>
              <Question title="Gamme">
                <div className="pills">
                  {gammes.map((g) => (
                    <button
                      key={g}
                      type="button"
                      className={`pill ${cb?.gamme === g ? 'pill-on' : ''}`}
                      onClick={() => selectBallon(ballons.find((b) => b.attributes.gamme === g))}
                    >
                      {g}
                    </button>
                  ))}
                </div>
              </Question>
              <Question title="Capacité">
                <div className="pills">
                  {litresOptions.map((l) => (
                    <button
                      key={l}
                      type="button"
                      className={`pill ${cb?.litres === l ? 'pill-on' : ''}`}
                      onClick={() =>
                        selectBallon(
                          ballons.find(
                            (b) => b.attributes.gamme === cb?.gamme && b.attributes.litres === l,
                          ),
                        )
                      }
                    >
                      {l} L
                    </button>
                  ))}
                </div>
              </Question>
              <Question title="Ouverture">
                <div className="pills">
                  {ouvertureOptions.map((o) => (
                    <button
                      key={o}
                      type="button"
                      className={`pill ${cb?.ouverture === o ? 'pill-on' : ''}`}
                      onClick={() =>
                        selectBallon(
                          ballons.find(
                            (b) =>
                              b.attributes.gamme === cb?.gamme &&
                              b.attributes.litres === cb?.litres &&
                              b.attributes.ouverture === o,
                          ),
                        )
                      }
                    >
                      {OUVERTURE_LABELS[o]}
                    </button>
                  ))}
                </div>
              </Question>
              <Question title="Jaquette">
                <div className="pills">
                  {jaquetteOptions.map((j) => (
                    <button
                      key={j}
                      type="button"
                      className={`pill ${cb?.jaquette === j ? 'pill-on' : ''}`}
                      onClick={() =>
                        selectBallon(
                          ballons.find(
                            (b) =>
                              b.attributes.gamme === cb?.gamme &&
                              b.attributes.litres === cb?.litres &&
                              b.attributes.ouverture === cb?.ouverture &&
                              b.attributes.jaquette === j,
                          ),
                        )
                      }
                    >
                      {JAQUETTE_LABELS[j]}
                    </button>
                  ))}
                </div>
              </Question>
              {currentBallon && (
                <p className="note">
                  Référence ballon : <span className="mono">{currentBallon.reference}</span> —{' '}
                  {currentBallon.designation}
                </p>
              )}
              <Question title="Quantité de ballons">
                <div className="counter">
                  <button
                    type="button"
                    onClick={() => update({ ballonQty: a.ballonQty - 1 })}
                    disabled={a.ballonQty <= 1}
                  >
                    −
                  </button>
                  <span className="counter-value">{a.ballonQty} ballon(s)</span>
                  <button
                    type="button"
                    onClick={() => update({ ballonQty: a.ballonQty + 1 })}
                    disabled={a.ballonQty >= 4}
                  >
                    +
                  </button>
                </div>
              </Question>
            </>
          )}
        </section>
      )}

      {safeStep === steps.length - 1 && (
        <section className="card">
          <h2>Options</h2>
          <Toggle
            label="Kit économies et performances"
            hint={
              catalog.getProduct('rubis-kit-eco')
                ? `Réf. ${catalog.getProduct('rubis-kit-eco')?.reference}. Seulement avec un ballon qui a des emplacements de sonde au milieu et en bas (p. 236).`
                : 'Seulement avec un ballon qui a des emplacements de sonde au milieu et en bas (p. 236).'
            }
            checked={a.kitEco}
            onChange={(v) => update({ kitEco: v })}
          />
          <Toggle
            label="Kit de surveillance du service"
            hint={`1 sonde immergée PT 1000 en entrée primaire${refOf(catalog, 'rubis-kit-surveillance')}.`}
            checked={a.kitSurveillance}
            onChange={(v) => update({ kitSurveillance: v })}
          />
          <Toggle
            label="Kit contrôle du bouclage"
            hint={`1 sonde applique PT 1000 sur retour de boucle${refOf(catalog, 'rubis-kit-bouclage')}.`}
            checked={a.kitBouclage}
            onChange={(v) => update({ kitBouclage: v })}
          />
          <p className="note">Duplex : nous consulter.</p>
        </section>
      )}

      <div className="nav-row">
        <button
          type="button"
          className="btn btn-ghost"
          onClick={() => setStep(Math.max(0, safeStep - 1))}
          disabled={safeStep === 0}
        >
          ← Précédent
        </button>
        <span className="summary-chip">{rubisConfigLabel(a)}</span>
        {safeStep < steps.length - 1 ? (
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => setStep(Math.min(steps.length - 1, safeStep + 1))}
          >
            Suivant →
          </button>
        ) : (
          <>
            <button type="button" className="btn btn-primary" onClick={onDevis}>
              Ajouter au devis
            </button>
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => {
                onReset();
                setStep(0);
              }}
            >
              Réinitialiser ce choix
            </button>
          </>
        )}
      </div>
    </div>
  );
}

function refOf(catalog: Catalog, productId: string): string {
  const ref = catalog.getProduct(productId)?.reference;
  return ref ? ` (réf. ${ref})` : '';
}

function Question({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="question">
      <div className="question-title">{title}</div>
      {children}
    </div>
  );
}

function Toggle({
  label,
  hint,
  checked,
  onChange,
}: {
  label: string;
  hint: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <label className={`toggle ${checked ? 'toggle-on' : ''}`}>
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span className="toggle-box" aria-hidden="true" />
      <span>
        <strong>{label}</strong>
        <span className="toggle-hint">{hint}</span>
      </span>
    </label>
  );
}
