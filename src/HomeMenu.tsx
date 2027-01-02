import type { ReactNode } from 'react';
import type { CatalogFamily } from './modules/chaudieres-atlantic/catalogDb';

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
        <path d="M18.5 12V7.5a1.5 1.5 0 0 1 1.5-1.5h8a1.5 1.5 0 0 1 1.5 1.5V12" fill="#c9d6ea" stroke="#0a6cff" strokeWidth="1.6" strokeLinejoin="round" />
        <rect x="8" y="12" width="32" height="30" rx="9" fill="url(#bird-boiler-body)" stroke="#0a6cff" strokeWidth="1.8" />
        <rect x="13" y="16" width="22" height="5" rx="2.5" fill="#0a6cff" opacity="0.16" />
        <circle cx="17" cy="18.5" r="1.3" fill="#34c759" />
        <path d="M22 18.5h10" stroke="#0a6cff" strokeWidth="1.6" strokeLinecap="round" opacity="0.6" />
        <circle cx="24" cy="27.5" r="7" fill="url(#bird-boiler-dial)" />
        <circle cx="24" cy="27.5" r="7" stroke="#ffffff" strokeWidth="1.4" opacity="0.55" />
        <path
          d="M24 23.6c2.2 2.5 3.3 4.2 3.3 5.9a3.3 3.3 0 0 1-6.6 0c0-1.7 1.1-3.4 3.3-5.9Z"
          fill="url(#bird-boiler-flame)"
        />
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
        <path d="M15 38v4.5M33 38v4.5" stroke="#0a6cff" strokeWidth="1.8" strokeLinecap="round" />
        <circle cx="11" cy="40" r="2.6" fill="#0a6cff" />
        <path d="M37 40h4" stroke="#0a6cff" strokeWidth="2" strokeLinecap="round" />
        {[9.5, 16.5, 23.5, 30.5].map((x) => (
          <rect key={x} x={x} y="11" width="6" height="27" rx="3" fill="url(#bird-rad-fin)" stroke="#0a6cff" strokeWidth="1.6" />
        ))}
        <rect x="9.5" y="7.5" width="27" height="5" rx="2.5" fill="#0a6cff" opacity="0.85" />
        <path d="M14 10h4M22 10h4M30 10h2" stroke="#ffffff" strokeWidth="1.3" strokeLinecap="round" opacity="0.8" />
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
        <path d="M4 22v4M44 22v4" stroke="#0a6cff" strokeWidth="2.2" strokeLinecap="round" />
        <rect x="4" y="16" width="4" height="16" rx="2" fill="#0a6cff" opacity="0.35" />
        <rect x="40" y="16" width="4" height="16" rx="2" fill="#0a6cff" opacity="0.35" />
        <circle cx="24" cy="24" r="12" fill="url(#bird-vanne-body)" stroke="#0a6cff" strokeWidth="1.8" />
        <ellipse cx="24" cy="24" rx="8" ry="4.5" transform="rotate(-28 24 24)" fill="#0a6cff" opacity="0.85" />
        <path d="M24 34v6" stroke="#0a6cff" strokeWidth="2.2" strokeLinecap="round" />
        <path d="M16 40h16" stroke="#0a6cff" strokeWidth="2.6" strokeLinecap="round" />
        <circle cx="16" cy="40" r="2" fill="#0a6cff" />
        <circle cx="32" cy="40" r="2" fill="#0a6cff" />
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
      <path d="M18 38v5M30 38v5" stroke="#0a6cff" strokeWidth="1.8" strokeLinecap="round" />
      <rect x="12" y="6" width="24" height="36" rx="12" fill="url(#bird-ecs-tank)" stroke="#0a6cff" strokeWidth="1.8" />
      <path d="M17.5 13c0-2 1.5-3.5 3.5-3.5" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round" />
      <rect x="17" y="11" width="14" height="4" rx="2" fill="#0a6cff" opacity="0.16" />
      <circle cx="20" cy="13" r="1.1" fill="#34c759" />
      <path d="M23.5 13h5" stroke="#0a6cff" strokeWidth="1.5" strokeLinecap="round" opacity="0.55" />
      <path
        d="M24 23.2c3 3.6 4.6 5.9 4.6 8.3a4.6 4.6 0 0 1-9.2 0c0-2.4 1.6-4.7 4.6-8.3Z"
        fill="url(#bird-ecs-drop)"
      />
      <path d="M22 31.6a2.2 2.2 0 0 0 1.8 2.1" stroke="#ffffff" strokeWidth="1.4" strokeLinecap="round" opacity="0.8" />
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

/** Pictogrammes des catégories sans module (pompe, tube, calcul). */
function IconeOutil({ type, size = 34 }: { type: 'pompe' | 'tube' | 'calcul' | 'regulation'; size?: number }) {
  if (type === 'pompe') {
    return (
      <svg width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden="true">
        <path d="M6 24h36" stroke="#059669" strokeWidth="2.2" strokeLinecap="round" />
        <rect x="14" y="15" width="20" height="18" rx="6" fill="#ecfdf5" stroke="#059669" strokeWidth="1.8" />
        <circle cx="24" cy="24" r="5.5" fill="#10b981" />
        <path d="M24 17V9h8" stroke="#059669" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M36 24h6" stroke="#059669" strokeWidth="2.2" strokeLinecap="round" />
      </svg>
    );
  }
  if (type === 'regulation') {
    return (
      <svg width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden="true">
        <rect x="15" y="5" width="18" height="13" rx="3.5" fill="#e0edff" stroke="#2563eb" strokeWidth="1.8" />
        <path d="M24 18v9" stroke="#2563eb" strokeWidth="2" strokeLinecap="round" />
        <path d="M24 28L9 21v14zM24 28l15-7v14z" fill="#e0edff" stroke="#2563eb" strokeWidth="1.8" strokeLinejoin="round" />
        <path d="M24 28l-7 14h14z" fill="#2563eb" stroke="#2563eb" strokeWidth="1.8" strokeLinejoin="round" />
        <circle cx="24" cy="11.5" r="2.4" fill="#f97316" />
      </svg>
    );
  }
  if (type === 'tube') {
    return (
      <svg width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden="true">
        <path d="M8 32l24-20 8 10-24 20z" fill="#fffbeb" stroke="#d97706" strokeWidth="1.8" strokeLinejoin="round" />
        <path d="M14 27l8 9M22 21l8 9M8 32l8 10 24-20" stroke="#d97706" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden="true">
      <rect x="9" y="7" width="30" height="34" rx="6" fill="none" stroke="currentColor" strokeWidth="2.6" />
      <path d="M16 17h16M16 24h16M16 31h10" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
    </svg>
  );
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
  onPompes: () => void;
  nbPompes: number;
  onRegulation: () => void;
  nbRegulation: number;
  onListing: () => void;
  nbLignes: number;
};

/** Accueil du cockpit : catégories métier du site COSMAC. Les catégories sans module restent visibles, vides. */
export default function HomeMenu({
  families,
  renderCard,
  onBoiler,
  onRubis,
  onRadiateurs,
  nbRadiateurs,
  onVannes,
  nbVannes,
  onPompes,
  nbPompes,
  onRegulation,
  nbRegulation,
  onListing,
  nbLignes,
}: Props) {
  const chaudieres = families.filter((f) => familleDe(f) === 'chaudiere');
  const ecs = families.filter((f) => familleDe(f) === 'ecs');
  const cartesFamilles = [...chaudieres, ...ecs];

  return (
    <div className="config cosmac-hub">
      <section className="hub-hero">
        <div className="hub-hero-main">
          <span className="hub-pill">
            <span className="hub-dot" />
            Cockpit Chiffrage Chaufferie &amp; Génie Climatique
          </span>
          <h1>Que souhaitez-vous chiffrer ou dimensionner ?</h1>
          <p>
            Choisissez un module ci-dessous : chaque espace est dédié à une famille métier avec calcul
            automatique des accessoires, aperçu 3D et cumul direct vers votre devis.
          </p>
        </div>
        <div className="hub-quote">
          <div className="hub-quote-head">
            <span className="hub-quote-tag">Chantier / Devis actif</span>
            <span className="hub-quote-auto">Sauvegarde auto</span>
          </div>
          <div className="hub-quote-name">Pack en cours</div>
          <div className="hub-quote-stats">
            {nbLignes} poste(s) • {nbRadiateurs} radiateur(s) • {nbVannes} vanne(s) • {nbPompes} pompe(s) • {nbRegulation} régulation(s)
          </div>
          <div className="hub-quote-actions">
            <button type="button" className="hub-btn hub-btn-emerald" onClick={onListing}>
              Ouvrir le listing
            </button>
            <button type="button" className="hub-btn hub-btn-ghost" onClick={onVannes}>
              Vannes &amp; brides
            </button>
          </div>
        </div>
      </section>

      <section className="hub-section">
        <div className="hub-section-head">
          <h2>1. Configurateurs Produits &amp; Assemblages 3D</h2>
          <span>Sélectionnez une famille pour ouvrir son atelier</span>
        </div>
        <div className="hub-grid">
          <article className="hub-card hub-card-wide hub-rose">
            <div className="hub-card-top">
              <span className="hub-thumb">
                <CategorieIcon type="chaudiere" size={40} />
              </span>
              <span className="hub-badge hub-badge-rose">Atlantic 3D</span>
            </div>
            <div>
              <h3>Chaudières Atlantic</h3>
              <p>
                <b>Varmax 2</b> (sol 120–600 kW) &amp; <b>Varfree Evo</b> (murale 35–150 kW), packs
                cascade, fumisterie et régulations Navistem. <b>Rubis Evo</b> : producteur d’eau
                chaude sanitaire à échangeur à plaques.
              </p>
            </div>
            {cartesFamilles.length > 0 ? (
              <div className="hub-family-grid">{cartesFamilles.map(renderCard)}</div>
            ) : (
              <div className="hub-family-grid">
                <button type="button" className="choice menu-card" onClick={() => onBoiler('varmax')}>
                  <span className="choice-badge">Sol</span>
                  <strong>Varmax 2</strong>
                  <span className="choice-sub">Chaudière sol gaz à condensation</span>
                </button>
                <button type="button" className="choice menu-card" onClick={() => onBoiler('varfree')}>
                  <span className="choice-badge">Murale</span>
                  <strong>Varfree Evo</strong>
                  <span className="choice-sub">Chaudière murale gaz à condensation</span>
                </button>
                <button type="button" className="choice menu-card" onClick={onRubis}>
                  <span className="choice-badge">ECS</span>
                  <strong>Rubis Evo</strong>
                  <span className="choice-sub">Producteur d’eau chaude sanitaire</span>
                </button>
              </div>
            )}
            <div className="hub-card-foot">
              <span>Configurer Varmax 2 / Varfree Evo</span>
              <span>→</span>
            </div>
          </article>

          <button type="button" className="hub-card hub-blue" onClick={onVannes}>
            <div className="hub-card-top">
              <span className="hub-thumb">
                <CategorieIcon type="vanne" size={40} />
              </span>
              <span className="hub-badge hub-badge-blue">Robinetterie 3D</span>
            </div>
            <div>
              <h3>Vannes Papillon &amp; Brides</h3>
              <p>
                Robinetterie industrielle avec codes COSMAC, calcul automatique des contre-brides,
                tirants, écrous et kits de raccordement.
              </p>
            </div>
            <div className="hub-card-foot">
              <span>Ouvrir le configurateur{nbVannes > 0 ? ` (${nbVannes})` : ''}</span>
              <span>→</span>
            </div>
          </button>

          <button type="button" className="hub-card hub-emerald" onClick={onPompes}>
            <div className="hub-card-top">
              <span className="hub-thumb">
                <IconeOutil type="pompe" />
              </span>
              <span className="hub-badge hub-badge-emerald">Wilo • Grundfos</span>
            </div>
            <div>
              <h3>Circulateurs / Relevage / Surpression</h3>
              <p>
                Stratos, Yonos, MAGNA, TP, Rexa, Unilift : équivalence Wilo et Grundfos au point de
                fonctionnement, courbe de la pompe, 3D animée et kit de raccordement.
              </p>
            </div>
            <div className="hub-card-foot">
              <span>Choisir une pompe{nbPompes > 0 ? ` (${nbPompes})` : ''}</span>
              <span>→</span>
            </div>
          </button>

          <button type="button" className="hub-card hub-blue" onClick={onRegulation}>
            <div className="hub-card-top">
              <span className="hub-thumb">
                <IconeOutil type="regulation" />
              </span>
              <span className="hub-badge hub-badge-blue">Siemens • Belimo</span>
            </div>
            <div>
              <h3>Régulation</h3>
              <p>
                Vannes 2 et 3 voies, servomoteurs, régulateurs et sondes : la bonne vanne et son
                moteur selon le débit, en 3D animée, reliés aux réseaux de votre chaufferie.
              </p>
            </div>
            <div className="hub-card-foot">
              <span>Choisir une vanne motorisée{nbRegulation > 0 ? ` (${nbRegulation})` : ''}</span>
              <span>→</span>
            </div>
          </button>

          <button type="button" className="hub-card hub-orange" onClick={onRadiateurs}>
            <div className="hub-card-top">
              <span className="hub-thumb">
                <CategorieIcon type="radiateur" size={40} />
              </span>
              <span className="hub-badge hub-badge-orange">Finimetal 3D</span>
            </div>
            <div>
              <h3>Radiateurs</h3>
              <p>
                <b>Reggane 3010 Compact</b> &amp; <b>Lamella</b> : proposition selon la puissance, le
                régime d’eau et la place, fixations et robinetterie comprises.
              </p>
            </div>
            <div className="hub-card-foot">
              <span>Trouver un radiateur{nbRadiateurs > 0 ? ` (${nbRadiateurs})` : ''}</span>
              <span>→</span>
            </div>
          </button>

          <div className="hub-card hub-empty hub-amber" aria-disabled="true">
            <div className="hub-card-top">
              <span className="hub-thumb">
                <IconeOutil type="tube" />
              </span>
              <span className="hub-badge hub-badge-amber">Codes COSMAC</span>
            </div>
            <div>
              <h3>Tubes KDI &amp; Raccords</h3>
              <p>
                Raccords <b>noir</b>, <b>galva</b>, <b>cuivre</b> et <b>laiton</b> par matière, type et
                diamètre, plus les tubes acier KDI.
              </p>
            </div>
            <div className="hub-card-foot">
              <span>Aucun élément disponible</span>
              <span className="hub-soon">Bientôt</span>
            </div>
          </div>
        </div>
      </section>

      <section className="hub-section">
        <div className="hub-section-head">
          <h2>2. Outils de Calcul &amp; Saisie Comptoir AS400</h2>
        </div>
        <div className="hub-grid2">
          <div className="hub-tool hub-empty" aria-disabled="true">
            <div className="hub-tool-head">
              <span className="hub-tool-ic hub-tool-ic-indigo">
                <IconeOutil type="calcul" size={30} />
              </span>
              <div className="hub-tool-body">
                <div className="hub-tool-title">
                  <h3>Outils de Calcul &amp; Dimensionnement</h3>
                  <span className="hub-badge hub-badge-indigo">3 Calculateurs</span>
                </div>
                <p>
                  Espace dédié aux calculs hydrauliques : débit &amp; DN de tuyauterie (&lt; 1,2 m/s),
                  vase d’expansion &amp; soupape EN 12828, et contenance en eau des tubes acier.
                </p>
              </div>
            </div>
            <div className="hub-tool-actions">
              <div className="hub-tool-btn hub-disabled">
                <b>1. Débit Q &amp; Circulateur</b>
                <small>Puissance kW + ΔT → DN</small>
              </div>
              <div className="hub-tool-btn hub-disabled">
                <b>2. Vase &amp; Soupape</b>
                <small>Calcul EN 12828</small>
              </div>
              <div className="hub-tool-btn hub-disabled">
                <b>3. Abaques Tubes Acier</b>
                <small>Pouces ↔ DN ↔ Litres/m</small>
              </div>
            </div>
          </div>

          <button type="button" className="hub-tool hub-tool-click hub-emerald" onClick={onListing}>
            <div className="hub-tool-head">
              <span className="hub-tool-ic hub-tool-ic-as400">AS400</span>
              <div className="hub-tool-body">
                <div className="hub-tool-title">
                  <h3>Devis Multi-Chantiers &amp; Terminal AS400</h3>
                  <span className="hub-badge hub-badge-emerald">Cumul Auto</span>
                </div>
                <p>
                  Ajustez vos quantités, ajoutez des lignes libres et générez votre nomenclature
                  cumulée dans le listing, avec la demande de prix.
                </p>
              </div>
            </div>
            <div className="hub-tool-actions">
              <span className="hub-tool-btn hub-tool-btn-emerald">
                <b>Ouvrir le listing</b>
                <small>{nbLignes} ligne(s) dans le pack</small>
              </span>
              <span className="hub-tool-btn hub-tool-btn-rose">
                <b>Demande de prix</b>
                <small>Depuis le listing</small>
              </span>
            </div>
          </button>
        </div>
      </section>
    </div>
  );
}
