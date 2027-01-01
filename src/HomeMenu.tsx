import type { ReactNode } from 'react';
import type { CatalogFamily } from './modules/chaudieres-atlantic/catalogDb';
import { GAMMES } from './modules/radiateurs/regles';
import { FAMILLES } from './modules/vannes-equipements/vannesEquipementsData';

export type IconeCategorie = 'chaudiere' | 'radiateur' | 'ecs' | 'vanne';

/** Logos génériques (pictogrammes) pour représenter chaque catégorie de produit. */
export function CategorieIcon({ type, size = 46 }: { type: IconeCategorie; size?: number }) {
  if (type === 'chaudiere') {
    return (
      <svg width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden="true">
        <defs>
          <linearGradient id="bird-boiler-body" x1="10" y1="12" x2="38" y2="42" gradientUnits="userSpaceOnUse">
            <stop stopColor="#ffffff" />
            <stop offset="1" stopColor="#e3ecfb" />
          </linearGradient>
          <linearGradient id="bird-boiler-dial" x1="18" y1="20" x2="30" y2="34" gradientUnits="userSpaceOnUse">
            <stop stopColor="#3f8cff" />
            <stop offset="1" stopColor="#0058d6" />
          </linearGradient>
          <linearGradient id="bird-boiler-flame" x1="24" y1="24" x2="24" y2="31" gradientUnits="userSpaceOnUse">
            <stop stopColor="#ffe08a" />
            <stop offset="1" stopColor="#ff9f0a" />
          </linearGradient>
        </defs>
        {/* conduit de fumée */}
        <path d="M18.5 12V7.5a1.5 1.5 0 0 1 1.5-1.5h8a1.5 1.5 0 0 1 1.5 1.5V12" fill="#c9d6ea" stroke="#0a6cff" strokeWidth="1.6" strokeLinejoin="round" />
        {/* corps de chaudière */}
        <rect x="8" y="12" width="32" height="30" rx="9" fill="url(#bird-boiler-body)" stroke="#0a6cff" strokeWidth="1.8" />
        {/* bandeau de commande */}
        <rect x="13" y="16" width="22" height="5" rx="2.5" fill="#0a6cff" opacity="0.16" />
        <circle cx="17" cy="18.5" r="1.3" fill="#34c759" />
        <path d="M22 18.5h10" stroke="#0a6cff" strokeWidth="1.6" strokeLinecap="round" opacity="0.6" />
        {/* cadran et flamme */}
        <circle cx="24" cy="27.5" r="7" fill="url(#bird-boiler-dial)" />
        <circle cx="24" cy="27.5" r="7" stroke="#ffffff" strokeWidth="1.4" opacity="0.55" />
        <path
          d="M24 23.6c2.2 2.5 3.3 4.2 3.3 5.9a3.3 3.3 0 0 1-6.6 0c0-1.7 1.1-3.4 3.3-5.9Z"
          fill="url(#bird-boiler-flame)"
        />
        {/* socle */}
        <path d="M15 37.5h18" stroke="#0a6cff" strokeWidth="1.8" strokeLinecap="round" opacity="0.45" />
      </svg>
    );
  }
  if (type === 'radiateur') {
    return (
      <svg width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden="true">
        <defs>
          <linearGradient id="bird-rad-fin" x1="0" y1="10" x2="0" y2="38" gradientUnits="userSpaceOnUse">
            <stop stopColor="#ffffff" />
            <stop offset="1" stopColor="#dbe7fb" />
          </linearGradient>
        </defs>
        {/* pieds et vannes */}
        <path d="M15 38v4.5M33 38v4.5" stroke="#0a6cff" strokeWidth="1.8" strokeLinecap="round" />
        <circle cx="11" cy="40" r="2.6" fill="#0a6cff" />
        <path d="M37 40h4" stroke="#0a6cff" strokeWidth="2" strokeLinecap="round" />
        {/* ailettes du radiateur */}
        {[9.5, 16.5, 23.5, 30.5].map((x) => (
          <rect
            key={x}
            x={x}
            y="11"
            width="6"
            height="27"
            rx="3"
            fill="url(#bird-rad-fin)"
            stroke="#0a6cff"
            strokeWidth="1.6"
          />
        ))}
        {/* grille du haut */}
        <rect x="9.5" y="7.5" width="27" height="5" rx="2.5" fill="#0a6cff" opacity="0.85" />
        <path d="M14 10h4M22 10h4M30 10h2" stroke="#ffffff" strokeWidth="1.3" strokeLinecap="round" opacity="0.8" />
        {/* chaleur */}
        <path d="M19 3.6c1 1.2 1.4 2 1.4 2.8a1.4 1.4 0 0 1-2.8 0c0-.8.4-1.6 1.4-2.8Z" fill="#ff9f0a" />
        <path d="M27 2.6c1.2 1.4 1.7 2.4 1.7 3.3a1.7 1.7 0 0 1-3.4 0c0-.9.5-1.9 1.7-3.3Z" fill="#ffb340" opacity="0.85" />
      </svg>
    );
  }
  if (type === 'vanne') {
    return (
      <svg width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden="true">
        <defs>
          <linearGradient id="bird-vanne-body" x1="8" y1="14" x2="40" y2="34" gradientUnits="userSpaceOnUse">
            <stop stopColor="#ffffff" />
            <stop offset="1" stopColor="#dbe7fb" />
          </linearGradient>
        </defs>
        {/* brides de raccordement */}
        <path d="M4 22v4M44 22v4" stroke="#0a6cff" strokeWidth="2.2" strokeLinecap="round" />
        <rect x="4" y="16" width="4" height="16" rx="2" fill="#0a6cff" opacity="0.35" />
        <rect x="40" y="16" width="4" height="16" rx="2" fill="#0a6cff" opacity="0.35" />
        {/* corps et papillon */}
        <circle cx="24" cy="24" r="12" fill="url(#bird-vanne-body)" stroke="#0a6cff" strokeWidth="1.8" />
        <ellipse cx="24" cy="24" rx="8" ry="4.5" transform="rotate(-28 24 24)" fill="#0a6cff" opacity="0.85" />
        <path d="M24 34v6" stroke="#0a6cff" strokeWidth="2.2" strokeLinecap="round" />
        {/* volant / poignée */}
        <path d="M16 40h16" stroke="#0a6cff" strokeWidth="2.6" strokeLinecap="round" />
        <circle cx="16" cy="40" r="2" fill="#0a6cff" />
        <circle cx="32" cy="40" r="2" fill="#0a6cff" />
        {/* goutte ACS */}
        <path d="M24 7.5c1.6 1.9 2.4 3.1 2.4 4.3a2.4 2.4 0 0 1-4.8 0c0-1.2.8-2.4 2.4-4.3Z" fill="#34c759" />
      </svg>
    );
  }
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="bird-ecs-tank" x1="12" y1="6" x2="36" y2="42" gradientUnits="userSpaceOnUse">
          <stop stopColor="#ffffff" />
          <stop offset="1" stopColor="#dce8fb" />
        </linearGradient>
        <linearGradient id="bird-ecs-drop" x1="24" y1="25" x2="24" y2="36" gradientUnits="userSpaceOnUse">
          <stop stopColor="#5ac8fa" />
          <stop offset="1" stopColor="#0071e3" />
        </linearGradient>
      </defs>
      {/* arrivées d'eau */}
      <path d="M18 38v5M30 38v5" stroke="#0a6cff" strokeWidth="1.8" strokeLinecap="round" />
      {/* ballon */}
      <rect x="12" y="6" width="24" height="36" rx="12" fill="url(#bird-ecs-tank)" stroke="#0a6cff" strokeWidth="1.8" />
      {/* reflet */}
      <path d="M17.5 13c0-2 1.5-3.5 3.5-3.5" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round" />
      {/* bandeau et témoin */}
      <rect x="17" y="11" width="14" height="4" rx="2" fill="#0a6cff" opacity="0.16" />
      <circle cx="20" cy="13" r="1.1" fill="#34c759" />
      <path d="M23.5 13h5" stroke="#0a6cff" strokeWidth="1.5" strokeLinecap="round" opacity="0.55" />
      {/* goutte d'eau chaude */}
      <path
        d="M24 23.2c3 3.6 4.6 5.9 4.6 8.3a4.6 4.6 0 0 1-9.2 0c0-2.4 1.6-4.7 4.6-8.3Z"
        fill="url(#bird-ecs-drop)"
      />
      <path d="M22 31.6a2.2 2.2 0 0 0 1.8 2.1" stroke="#ffffff" strokeWidth="1.4" strokeLinecap="round" opacity="0.8" />
      {/* flamme discrète */}
      <path d="M38 12c1.3 1.6 1.9 2.7 1.9 3.7a1.9 1.9 0 0 1-3.8 0c0-1 .6-2.1 1.9-3.7Z" fill="#ff9f0a" />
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
  onVannes: () => void;
  nbVannes: number;
};

export default function HomeMenu({
  families,
  renderCard,
  onBoiler,
  onRubis,
  onRadiateurs,
  nbRadiateurs,
  onVannes,
  nbVannes,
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
          {GAMMES.map(([code, label]) => (
            <span className="option-pill" key={code}>
              {label}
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

      <section className="card categorie-card">
        <div className="categorie-head">
          <span className="categorie-icone">
            <CategorieIcon type="vanne" />
          </span>
          <div className="categorie-titre">
            <h2>
              Vannes et équipements <MarqueChip marque="Sferaco · Tecofi · Watts" />
            </h2>
            <p className="hint">
              Robinetterie industrielle avec codes Cosmac, filtre DN / pouces et kits de raccordement automatiques.
            </p>
          </div>
        </div>
        <div className="options-liste">
          {FAMILLES.map((f) => (
            <span className="option-pill" key={f.id}>
              {f.label}
            </span>
          ))}
        </div>
        <div className="menu-actions">
          <button type="button" className="btn btn-primary" onClick={onVannes}>
            Configurer les vannes et équipements
          </button>
          {nbVannes > 0 && <span className="pack-tag">{nbVannes} choix dans le pack</span>}
        </div>
      </section>
    </div>
  );
}
