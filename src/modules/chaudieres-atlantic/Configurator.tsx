import { useState } from 'react';
import type { ReactNode } from 'react';
import {
  configLabel,
  flueOptions,
  maxV3vCircuits,
  normalizeAnswers,
  type BoilerAnswers,
  type Family,
  type Flue,
  type Gtc,
  type Piquages,
} from './rules';
import type { Catalog } from './catalogDb';
import { Bouton3D } from '../3d/Model3D';

type Props = {
  catalog: Catalog;
  answers: BoilerAnswers;
  onChange: (next: BoilerAnswers) => void;
  onReset: () => void;
  onHome: () => void;
  onDevis: () => void;
  rubisInPack: boolean;
  onAddRubis: () => void;
  onRemoveRubis: () => void;
};

const STEPS = ['Gamme', 'Modèle', 'Installation', 'Régulation & options'] as const;

const FLUE_HINTS: Record<Flue, string> = {
  B23: 'Évacuation par cheminée, air pris dans le local.',
  B23P: 'Cheminée avec conduit sous pression et filtre à air.',
  C13: 'Ventouse horizontale, air et fumées par conduits concentriques.',
  C33: 'Ventouse verticale, air et fumées par conduits concentriques.',
  C53: 'Ventouse à conduits dissociés (air et fumées séparés).',
};

export default function Configurator({
  catalog,
  answers,
  onChange,
  onReset,
  onHome,
  onDevis,
  rubisInPack,
  onAddRubis,
  onRemoveRubis,
}: Props) {
  const [step, setStep] = useState(0);
  const a = answers;

  const update = (patch: Partial<BoilerAnswers>): void => {
    onChange(normalizeAnswers({ ...a, ...patch }));
  };

  const powers = catalog.powers(a.family);
  const maxCircuits = maxV3vCircuits(a.family);
  const totalKw = a.kW * a.qty;

  const refOf = (productId: string): string => {
    const ref = catalog.getProduct(productId)?.reference;
    return ref ? ` (réf. ${ref})` : '';
  };

  const pickFamily = (family: Family): void => {
    const list = catalog.powers(family);
    const kW = family === 'varmax' ? 180 : 70;
    update({
      family,
      kW: list.includes(kW) ? kW : (list[0] ?? kW),
      flue: 'B23',
      v3vCircuits: 0,
    });
    setStep(1);
  };

  return (
    <div className="config">
      <div className="rubis-top">
        <button type="button" className="btn btn-ghost btn-sm" onClick={onHome}>
          ← Accueil
        </button>
        <span className="hint">
          {a.family === 'varmax' ? 'Varmax 2 — chaudière sol' : 'Varfree Evo — chaudière murale'}
        </span>
        <Bouton3D
          modele={{
            type: a.family === 'varmax' ? 'varmax' : 'varfree',
            titre: a.family === 'varmax' ? 'Varmax 2 — vue 3D' : 'Varfree Evo — vue 3D',
            options: {
              qty: a.qty,
              hydraulicKit: a.hydraulicKit,
              flue: a.flue,
              isolation: a.isolation,
              neutralise: a.neutralise,
              v3vCircuits: a.v3vCircuits,
            },
          }}
          label="Vue 3D"
        />
      </div>

      <div className="stepper">
        {STEPS.map((label, i) => (
          <button
            key={label}
            type="button"
            className={`step ${i === step ? 'step-active' : ''} ${i < step ? 'step-done' : ''}`}
            onClick={() => setStep(i)}
          >
            <span className="step-num">{i + 1}</span>
            <span>{label}</span>
          </button>
        ))}
      </div>

      {step === 0 && (
        <section className="card">
          <h2>Quelle chaudière Atlantic ?</h2>
          <p className="hint">Choisis la gamme. Tu pourras changer de gamme à tout moment.</p>
          <div className="choice-grid two">
            <button
              type="button"
              className={`choice ${a.family === 'varmax' ? 'choice-on' : ''}`}
              onClick={() => pickFamily('varmax')}
            >
              <span className="choice-badge">Sol</span>
              <strong>Varmax 2</strong>
              <span className="choice-sub">Chaudière sol gaz à condensation</span>
              <span className="choice-meta">
                {catalog.families.find((f) => f.slug === 'varmax-2')?.description ?? ''}
              </span>
            </button>
            <button
              type="button"
              className={`choice ${a.family === 'varfree' ? 'choice-on' : ''}`}
              onClick={() => pickFamily('varfree')}
            >
              <span className="choice-badge">Murale</span>
              <strong>Varfree Evo</strong>
              <span className="choice-sub">Chaudière murale gaz à condensation</span>
              <span className="choice-meta">
                {catalog.families.find((f) => f.slug === 'varfree-evo')?.description ?? ''}
              </span>
            </button>
          </div>
        </section>
      )}

      {step === 1 && (
        <section className="card">
          <h2>Quelle puissance ?</h2>
          <p className="hint">
            {a.family === 'varmax'
              ? '12 modèles de 120 à 600 kW. La référence suit ton choix de piquages et de gaz.'
              : '8 modèles de 35 à 150 kW.'}
          </p>
          <div className="power-grid">
            {powers.map((kW) => {
              const ref = catalog.boilerReference(a.family, kW, a.piquages, a.gas);
              return (
                <button
                  key={kW}
                  type="button"
                  className={`power ${a.kW === kW ? 'power-on' : ''}`}
                  onClick={() => update({ kW })}
                >
                  <strong>{kW} kW</strong>
                  <span className="mono">{ref ?? '—'}</span>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {step === 2 && (
        <section className="card">
          <h2>Comment l’installer ?</h2>

          {a.family === 'varmax' && (
            <Question title="Raccordement hydraulique">
              <div className="pills">
                {(['2/3', '4'] as Piquages[]).map((p) => (
                  <button
                    key={p}
                    type="button"
                    className={`pill ${a.piquages === p ? 'pill-on' : ''}`}
                    onClick={() => update({ piquages: p })}
                  >
                    {p === '2/3' ? '2 ou 3 piquages' : '4 piquages (HT + BT)'}
                  </button>
                ))}
              </div>
              <p className="note">
                La version 2/3 piquages et la version 4 piquages ne sont pas transformables l’une en
                l’autre (notice Varmax 2).
              </p>
            </Question>
          )}

          <Question title="Alimentation gaz">
            <div className="pills">
              <button
                type="button"
                className={`pill ${a.gas === '20' ? 'pill-on' : ''}`}
                onClick={() => update({ gas: '20' })}
              >
                Gaz naturel 20/25 mbar
              </button>
              <button
                type="button"
                className={`pill ${a.gas === '300' ? 'pill-on' : ''}`}
                onClick={() => update({ gas: '300' })}
              >
                Gaz naturel 300 mbar
              </button>
            </div>
          </Question>

          <Question title="Nombre de chaudières">
            <div className="counter">
              <button type="button" onClick={() => update({ qty: a.qty - 1 })} disabled={a.qty <= 1}>
                −
              </button>
              <span className="counter-value">
                {a.qty === 1 ? 'Chaudière seule' : `Cascade ×${a.qty}`}
              </span>
              <button type="button" onClick={() => update({ qty: a.qty + 1 })} disabled={a.qty >= 4}>
                +
              </button>
            </div>
            {a.qty >= 2 && a.family === 'varmax' && (
              <p className="note">
                Cascade Varmax 2 : régulation et sonde de départ cascade ajoutées. Les packs
                hydrauliques Varmax 2 ne sont pas encore générés (références à confirmer).
              </p>
            )}
            {a.qty >= 2 && a.family === 'varfree' && (
              <p className="note">
                Pack hydraulique cascade ajouté (châssis, bouteille, collecteurs, circulateurs, OCI 345
                et sonde QAD 36 inclus).
              </p>
            )}
          </Question>

          <Question title="Évacuation des fumées">
            <div className="choice-grid">
              {flueOptions(a).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  className={`choice choice-sm ${a.flue === f.id ? 'choice-on' : ''}`}
                  onClick={() => update({ flue: f.id })}
                >
                  <strong>{f.label}</strong>
                  <span className="choice-meta">{f.hint}</span>
                </button>
              ))}
            </div>
            <p className="note">{FLUE_HINTS[a.flue]}</p>
          </Question>
        </section>
      )}

      {step === 3 && (
        <section className="card">
          <h2>Régulation et accessoires</h2>
          <div className="info-banner">
            <strong>Régulation intégrée :</strong>{' '}
            {a.family === 'varmax' ? 'Navistem B4000 (écran tactile)' : 'Navistem B3100'} — déjà
            comprise avec la chaudière de base.
          </div>

          <Toggle
            label="Sonde extérieure QAC 34"
            hint={`Régulation sur température extérieure${refOf('reg-qac34')}.`}
            checked={a.outdoorSensor}
            onChange={(v) => update({ outdoorSensor: v })}
          />

          <Question title="Circuits avec vanne 3 voies">
            <div className="counter">
              <button
                type="button"
                onClick={() => update({ v3vCircuits: a.v3vCircuits - 1 })}
                disabled={a.v3vCircuits <= 0}
              >
                −
              </button>
              <span className="counter-value">{a.v3vCircuits} circuit(s)</span>
              <button
                type="button"
                onClick={() => update({ v3vCircuits: a.v3vCircuits + 1 })}
                disabled={a.v3vCircuits >= maxCircuits}
              >
                +
              </button>
            </div>
            <p className="note">
              {a.family === 'varmax'
                ? `1 kit AVS 75 par circuit${refOf('reg-avs75')}. Maximum ${maxCircuits} circuits par installation (p. 179).`
                : `1 kit AGU 2.550 par circuit${refOf('reg-agu2550')}. Maximum ${maxCircuits} circuits par installation (p. 179).`}
            </p>
            {a.family === 'varfree' && a.v3vCircuits > a.qty && (
              <p className="note">
                Plus d’un AGU 2.550 par chaudière : à confirmer avec Atlantic (p. 180).
              </p>
            )}
          </Question>

          <Toggle
            label="Production d’eau chaude sanitaire (ECS)"
            hint={`Ajoute une sonde à plongeur QAZ 36${refOf('reg-qaz36')}.`}
            checked={a.ecsSensor}
            onChange={(v) => update({ ecsSensor: v })}
          />

          <Question title="Communication GTC / GTB">
            <div className="pills">
              {(
                [
                  { id: 'none', label: 'Aucune' },
                  { id: 'modbus', label: 'Modbus (Navipass)' },
                  { id: 'lpb', label: 'Bus LPB (OCI 345)' },
                ] as { id: Gtc; label: string }[]
              ).map((o) => (
                <button
                  key={o.id}
                  type="button"
                  className={`pill ${a.gtc === o.id ? 'pill-on' : ''}`}
                  onClick={() => update({ gtc: o.id })}
                >
                  {o.label}
                </button>
              ))}
            </div>
          </Question>

          {a.family === 'varfree' && a.qty === 1 && (
            <Toggle
              label="Kit hydraulique chaudière seule"
              hint="Bouteille de découplage, circulateur, tubulures isolées, manomètre, purgeur, sonde."
              checked={a.hydraulicKit}
              onChange={(v) => update({ hydraulicKit: v })}
            />
          )}
          {a.family === 'varfree' && a.qty >= 2 && (
            <Toggle
              label="Isolation du pack cascade"
              hint="Isolation de la bouteille, des collecteurs et des vannes."
              checked={a.isolation}
              onChange={(v) => update({ isolation: v })}
            />
          )}

          <Toggle
            label="Neutralisation des condensats"
            hint={
              totalKw > 1500
                ? `Puissance totale ${totalKw} kW : au-delà de 1 500 kW, aucun kit Neutra ne couvre ce cas. À valider avec Atlantic.`
                : totalKw > 500
                  ? `Neutra N 210, sans pompe de relevage${refOf('reg-neutra-210')} (${totalKw} kW, jusqu’à 1 500 kW).`
                  : `Neutra N 70, sans pompe de relevage${refOf('reg-neutra')} (${totalKw} kW, jusqu’à 500 kW).`
            }
            checked={a.neutralise}
            onChange={(v) => update({ neutralise: v })}
          />

          <div className="question">
            <div className="question-title">Production d’eau chaude sanitaire</div>
            {rubisInPack ? (
              <>
                <p className="note">Rubis Evo est dans le pack.</p>
                <div>
                  <button type="button" className="btn btn-ghost btn-sm" onClick={onRemoveRubis}>
                    Retirer du pack
                  </button>
                </div>
              </>
            ) : (
              <div>
                <button type="button" className="btn btn-primary btn-sm" onClick={onAddRubis}>
                  Ajouter une production d’ECS Rubis Evo
                </button>
              </div>
            )}
          </div>
        </section>
      )}

      <div className="nav-row">
        <button
          type="button"
          className="btn btn-ghost"
          onClick={() => setStep((s) => Math.max(0, s - 1))}
          disabled={step === 0}
        >
          ← Précédent
        </button>
        <span className="summary-chip">{configLabel(a)}</span>
        {step < STEPS.length - 1 ? (
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => setStep((s) => Math.min(STEPS.length - 1, s + 1))}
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
