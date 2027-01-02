import { useState } from 'react';

/** Fichiers des logos officiels rangés dans public/marques/. */
const LOGOS = [
  'atlantic.svg',
  'brugman.svg',
  'codital.svg',
  'comap.svg',
  'danfoss.svg',
  'finimetal.svg',
  'giacomini.svg',
  'grundfos.svg',
  'oventrop.svg',
  'sferaco.svg',
  'tecofi.png',
  'wilo.svg',
];

/** Nom de marque sans accents, en minuscules et séparé par des tirets. */
function cleMarque(marque: string): string {
  return marque
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/** Logo de la marque, ou pastille texte si le logo manque ou ne charge pas. */
export function MarqueLogo({ marque, className }: { marque: string; className?: string }) {
  const [echec, setEchec] = useState(false);
  const nom = marque.trim();
  if (!nom) return null;
  const fichier = LOGOS.find((f) => f.startsWith(`${cleMarque(nom)}.`));
  const classes = className ? ` ${className}` : '';
  if (!fichier || echec) {
    return <span className={`marque-chip marque-logo-repli${classes}`}>{nom}</span>;
  }
  return (
    <span className={`marque-logo${classes}`}>
      <img
        src={`${import.meta.env.BASE_URL}marques/${fichier}`}
        alt={nom}
        onError={() => setEchec(true)}
      />
    </span>
  );
}
