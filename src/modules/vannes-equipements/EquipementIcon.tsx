import type { FamilleId } from './vannesEquipementsData';

/** Pictogrammes des six familles d'équipements, dans le style des icônes de catégorie. */
export default function EquipementIcon({ famille, size = 40 }: { famille: FamilleId; size?: number }): JSX.Element {
  const id = `van-ic-${famille}`;
  const corps = `url(#${id})`;
  const trait = '#0a6cff';

  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden="true" className="van-icone">
      <defs>
        <linearGradient id={id} x1="10" y1="12" x2="38" y2="38" gradientUnits="userSpaceOnUse">
          <stop stopColor="#ffffff" />
          <stop offset="1" stopColor="#dbe7fb" />
        </linearGradient>
      </defs>

      {famille === 'papillons' && (
        <>
          {/* brides */}
          <rect x="4" y="14" width="4" height="20" rx="2" fill={trait} opacity="0.32" />
          <rect x="40" y="14" width="4" height="20" rx="2" fill={trait} opacity="0.32" />
          {/* corps et papillon */}
          <circle cx="24" cy="24" r="11" fill={corps} stroke={trait} strokeWidth="1.8" />
          <ellipse cx="24" cy="24" rx="8" ry="3.6" transform="rotate(-35 24 24)" fill={trait} opacity="0.85" />
          {/* tige et levier */}
          <path d="M24 13V7" stroke={trait} strokeWidth="2" strokeLinecap="round" />
          <path d="M16 7h16" stroke={trait} strokeWidth="2.8" strokeLinecap="round" />
        </>
      )}

      {famille === 'sphere' && (
        <>
          {/* tuyau */}
          <path d="M4 24h9M35 24h9" stroke={trait} strokeWidth="3" strokeLinecap="round" opacity="0.45" />
          {/* sphère et passage */}
          <circle cx="24" cy="24" r="11" fill={corps} stroke={trait} strokeWidth="1.8" />
          <circle cx="24" cy="24" r="4.4" fill={trait} opacity="0.3" />
          {/* tige et manette */}
          <path d="M24 13V8" stroke={trait} strokeWidth="2" strokeLinecap="round" />
          <path d="M24 8h13" stroke={trait} strokeWidth="2.8" strokeLinecap="round" />
        </>
      )}

      {famille === 'soupape' && (
        <>
          {/* tuyau */}
          <path d="M4 27h8M36 27h8" stroke={trait} strokeWidth="2.6" strokeLinecap="round" opacity="0.45" />
          {/* corps */}
          <path d="M12 19l12 8-12 8V19Z" fill={corps} stroke={trait} strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M36 19 24 27l12 8V19Z" fill={corps} stroke={trait} strokeWidth="1.8" strokeLinejoin="round" />
          <circle cx="24" cy="27" r="3.6" fill={trait} />
          {/* tige et volant */}
          <path d="M24 23V10" stroke={trait} strokeWidth="2" strokeLinecap="round" />
          <ellipse cx="24" cy="9" rx="8.5" ry="3.4" fill="none" stroke={trait} strokeWidth="2.2" />
          <circle cx="24" cy="9" r="1.7" fill={trait} />
        </>
      )}

      {famille === 'clapets' && (
        <>
          {/* tuyau */}
          <path d="M4 24h7M37 24h7" stroke={trait} strokeWidth="3" strokeLinecap="round" opacity="0.45" />
          {/* corps et battant */}
          <circle cx="24" cy="24" r="11" fill={corps} stroke={trait} strokeWidth="1.8" />
          <path d="M23 14v20" stroke={trait} strokeWidth="2.6" strokeLinecap="round" />
          {/* sens du flux */}
          <path
            d="M27 24h6m-2.4-2.6L33 24l-2.4 2.6"
            stroke={trait}
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity="0.7"
          />
        </>
      )}

      {famille === 'filtres' && (
        <>
          {/* tuyau */}
          <path d="M4 17h9M35 17h9" stroke={trait} strokeWidth="3" strokeLinecap="round" opacity="0.45" />
          {/* corps et tamis */}
          <circle cx="24" cy="17" r="8.5" fill={corps} stroke={trait} strokeWidth="1.8" />
          <circle cx="20.5" cy="20.5" r="1.1" fill={trait} opacity="0.55" />
          <circle cx="24" cy="21.5" r="1.1" fill={trait} opacity="0.55" />
          <circle cx="27.5" cy="20.5" r="1.1" fill={trait} opacity="0.55" />
          {/* branche du tamis et bouchon de purge */}
          <path d="M27 23.5 33.5 35.5" stroke={trait} strokeWidth="6" strokeLinecap="round" opacity="0.28" />
          <path d="M27 23.5 33.5 35.5" stroke={trait} strokeWidth="1.5" strokeLinecap="round" strokeDasharray="2 3.4" />
          <circle cx="34.6" cy="38" r="2.6" fill={trait} />
        </>
      )}

      {famille === 'manchettes' && (
        <>
          {/* brides */}
          <rect x="4" y="13" width="5" height="22" rx="2" fill={trait} opacity="0.32" />
          <rect x="39" y="13" width="5" height="22" rx="2" fill={trait} opacity="0.32" />
          {/* corps */}
          <rect x="9" y="17" width="30" height="14" rx="2.5" fill={corps} stroke={trait} strokeWidth="1.8" />
          {/* prise de purge */}
          <rect x="21" y="8" width="6" height="9" rx="1.5" fill={trait} opacity="0.85" />
          <rect x="19" y="6" width="10" height="3.2" rx="1.6" fill={trait} />
        </>
      )}
    </svg>
  );
}
