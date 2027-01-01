import type { ReactNode } from 'react';
import type { CatalogFamily } from './modules/chaudieres-atlantic/catalogDb';
import { GAMMES } from './modules/radiateurs/regles';

export type IconeCategorie = 'chaudiere' | 'radiateur' | 'ecs';

/** Logos génériques (pictogrammes) pour représenter chaque catégorie de produit. */
export function CategorieIcon({ type, size = 40 }: { type: IconeCategorie; size?: number }) {
  if (type === 'chaudiere') {
    return (
      <svg width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden="true">
        <rect x="9" y="12" width="30" height="30" rx="7" stroke="currentColor" strokeWidth="2.4" />
        <path d="M18 12V6h12v6" stroke="currentColor" strokeWidth="2.4" strokeLinejoin="round" />
        <circle cx="24" cy="27" r="6" stroke="currentColor" strokeWidth="2.4" />
        <path d="M24 23.5c1.6 1.6 1.6 3.4 0 5-1.6-1.6-1.6-3.4 0-5Z" fill="currentColor" />
        <path d="M14 36h20" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
      </svg>
    );
  }
  if (type === 'radiateur') {
    return (
      <svg width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden="true">
        <rect x="8" y="11" width="32" height="26" rx="4" stroke="currentColor" strokeWidth="2.4" />
        <path
          d="M15 13v22M21 13v22M27 13v22M33 13v22"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <path d="M14 37v5M34 37v5" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden="true">
      <rect x="13" y="7" width="22" height="34" rx="11" stroke="currentColor" strokeWidth="2.4" />
      <path d="M18 16h12M18 21h12" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
      <path
        d="M24 29c2.4 2.6 3.4 4.4 3.4 6a3.4 3.4 0 0 1-6.8 0c0-1.6 1-3.4 3.4-6Z"
        fill="currentColor"
      />
      <path d="M19 41h10" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}

export function MarqueChip({ marque }: { marque: string }) {
  return <span className="marque-chip">{marque}</span>;
}

function familleDe(f: CatalogFamily): 'chaudiere' | 'ecs' | null {
  if (f.slug === 'varmax-2' || f.slug === 'varfree-evo') return 'chaudiere';
  if (f.slug === 'rubis-evo') return 'ecs';
  return null;
}

type Props = {
  families: CatalogFamily[];
  renderCard: (f: CatalogFamily) => ReactNode;
  onBoiler: (family: 'varmax' | 'varfree') => void;
  onRubis: () => void;
  onRadiateurs: () => void;
  nbRadiateurs: number;
};

const MODELES_RADIATEURS = ['Reggane 3010', 'T6 3010', 'Verticaux · Chorus', 'Décoratifs', 'Sèche-serviettes', 'Lamella'];

export default function HomeMenu({
  families,
  renderCard,
  onBoiler,
  onRubis,
  onRadiateurs,
  nbRadiateurs,
}: Props) {
  const chaudieres = families.filter((f) => familleDe(f) === 'chaudiere');
  const ecs = families.filter((f) => familleDe(f) === 'ecs');

  return (
    <div className="config home-categories">
      <section className="card categorie-card">
        <div className="categorie-head">
          <span className="categorie-icone">
            <CategorieIcon type="chaudiere" />
          </span>
          <div className="categorie-titre">
            <h2>
              Chaudières <MarqueChip marque="Atlantic" />
            </h2>
            <p className="hint">Choisis la technologie, puis le modèle.</p>
          </div>
        </div>
        {chaudieres.length > 0 ? (
          <div className="choice-grid two">{chaudieres.map(renderCard)}</div>
        ) : (
          <div className="choice-grid two">
            <div className="choice menu-card" role="button" tabIndex={0} onClick={() => onBoiler('varmax')}>
              <span className="choice-badge">Sol</span>
              <strong>Varmax 2</strong>
              <span className="choice-sub">Chaudière sol gaz à condensation</span>
            </div>
            <div className="choice menu-card" role="button" tabIndex={0} onClick={() => onBoiler('varfree')}>
              <span className="choice-badge">Murale</span>
              <strong>Varfree Evo</strong>
              <span className="choice-sub">Chaudière murale gaz à condensation</span>
            </div>
          </div>
        )}
      </section>

      <section className="card categorie-card">
        <div className="categorie-head">
          <span className="categorie-icone">
            <CategorieIcon type="ecs" />
          </span>
          <div className="categorie-titre">
            <h2>
              Eau chaude sanitaire <MarqueChip marque="Atlantic" />
            </h2>
            <p className="hint">Producteur d’eau chaude sanitaire à échangeur à plaques.</p>
          </div>
        </div>
        {ecs.length > 0 ? (
          <div className="choice-grid two">{ecs.map(renderCard)}</div>
        ) : (
          <div className="choice-grid two">
            <div className="choice menu-card" role="button" tabIndex={0} onClick={onRubis}>
              <span className="choice-badge">ECS</span>
              <strong>Rubis Evo</strong>
              <span className="choice-sub">Producteur d’eau chaude sanitaire à échangeur à plaques</span>
            </div>
          </div>
        )}
      </section>

      <section className="card categorie-card">
        <div className="categorie-head">
          <span className="categorie-icone">
            <CategorieIcon type="radiateur" />
          </span>
          <div className="categorie-titre">
            <h2>
              Radiateurs <MarqueChip marque="Finimetal" />
            </h2>
            <p className="hint">Choisis le type de modèle, puis configure les dimensions.</p>
          </div>
        </div>
        <div className="options-liste">
          {GAMMES.map(([code, label], i) => (
            <span className="option-pill" key={code}>
              {label}
              {MODELES_RADIATEURS[i] && <small>{MODELES_RADIATEURS[i]}</small>}
            </span>
          ))}
        </div>
        <div className="menu-actions">
          <button type="button" className="btn btn-primary" onClick={onRadiateurs}>
            Configurer les radiateurs
          </button>
          {nbRadiateurs > 0 && (
            <span className="pack-tag">{nbRadiateurs} choix dans le pack</span>
          )}
        </div>
      </section>
    </div>
  );
}
