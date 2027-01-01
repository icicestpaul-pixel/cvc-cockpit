import type { Product, SourceRef } from '../../core/types';

export const MANUFACTURER = 'Atlantic';

const SRC_CAT: SourceRef = {
  doc: 'Catalogue Atlantic Systèmes 2026/2027 — Chaudières gaz',
  ref: 'Tarif 2026/2027 (copie paclimservices.fr du catalogue)',
};
const SRC_CAT_REG: SourceRef = {
  doc: 'Catalogue Atlantic Systèmes 2026/2027 — Régulation et accessoires',
  ref: 'Tarif 2026/2027 (copie paclimservices.fr du catalogue)',
};
const SRC_VM: SourceRef = {
  doc: 'Notice Varmax 2 — Installation, Utilisation et Entretien',
  ref: '00U07924330-B du 05.03.2025',
};
const SRC_VF: SourceRef = {
  doc: 'Notice Varfree Evo — Installation, Utilisation et Entretien',
  ref: '00U07207420-E du 06.02.2023',
};
const SRC_NAVIPASS: SourceRef = {
  doc: 'Notice Navipass Modbus (Groupe Atlantic)',
  ref: 'Réf. 059833 — 076750 / 00ANO0019-E',
};

const COLUMN_NOTE =
  'Référence lue dans le tableau tarifaire Varmax 2 du catalogue. Correspondance de colonne à confirmer.';

/* ------------------------------------------------------------------ */
/* Varmax 2 : 12 modèles de 120 à 600 kW                              */
/* ------------------------------------------------------------------ */

type VarmaxRefs = {
  kW: number;
  p23g20: string;
  p4g20: string;
  p23g300: string;
  p4g300: string;
};

const VARMAX_REFS: VarmaxRefs[] = [
  { kW: 120, p23g20: '554 791', p4g20: '554 802', p23g300: '554 813', p4g300: '554 825' },
  { kW: 140, p23g20: '554 792', p4g20: '554 803', p23g300: '554 814', p4g300: '554 826' },
  { kW: 180, p23g20: '554 793', p4g20: '554 804', p23g300: '554 815', p4g300: '554 827' },
  { kW: 225, p23g20: '554 794', p4g20: '554 805', p23g300: '554 816', p4g300: '554 828' },
  { kW: 275, p23g20: '554 795', p4g20: '554 806', p23g300: '554 817', p4g300: '554 829' },
  { kW: 299, p23g20: '554 988', p4g20: '554 989', p23g300: '554 818', p4g300: '554 830' },
  { kW: 320, p23g20: '554 796', p4g20: '554 807', p23g300: '554 819', p4g300: '554 831' },
  { kW: 390, p23g20: '554 797', p4g20: '554 808', p23g300: '554 820', p4g300: '554 832' },
  { kW: 450, p23g20: '554 798', p4g20: '554 809', p23g300: '554 821', p4g300: '554 833' },
  { kW: 499, p23g20: '554 799', p4g20: '554 810', p23g300: '554 822', p4g300: '554 834' },
  { kW: 525, p23g20: '554 800', p4g20: '554 811', p23g300: '554 823', p4g300: '554 835' },
  { kW: 600, p23g20: '554 801', p4g20: '554 812', p23g300: '554 824', p4g300: '554 836' },
];

export const VARMAX_POWERS = VARMAX_REFS.map((r) => r.kW);

/* ------------------------------------------------------------------ */
/* Varfree Evo : 8 modèles de 35 à 150 kW                             */
/* ------------------------------------------------------------------ */

const VARFREE_REFS: { kW: number; reference: string }[] = [
  { kW: 35, reference: '082 605' },
  { kW: 40, reference: '082 606' },
  { kW: 60, reference: '082 607' },
  { kW: 70, reference: '082 608' },
  { kW: 80, reference: '082 609' },
  { kW: 100, reference: '082 610' },
  { kW: 120, reference: '082 611' },
  { kW: 150, reference: '082 612' },
];

export const VARFREE_POWERS = VARFREE_REFS.map((r) => r.kW);

/* ------------------------------------------------------------------ */
/* Catalogue                                                           */
/* ------------------------------------------------------------------ */

const products: Product[] = [];

function add(p: Product): void {
  products.push(p);
}

// --- Chaudières Varmax 2 ---
for (const r of VARMAX_REFS) {
  const variants: {
    piquages: '2/3' | '4';
    gas: '20' | '300';
    reference: string;
    status: Product['status'];
  }[] = [
    { piquages: '2/3', gas: '20', reference: r.p23g20, status: 'confirmed' },
    { piquages: '4', gas: '20', reference: r.p4g20, status: 'confirmed' },
    { piquages: '2/3', gas: '300', reference: r.p23g300, status: 'confirmed' },
    { piquages: '4', gas: '300', reference: r.p4g300, status: 'confirmed' },
  ];
  for (const v of variants) {
    const id = `vm-${r.kW}-p${v.piquages === '4' ? '4' : '23'}-g${v.gas}`;
    add({
      id,
      manufacturer: MANUFACTURER,
      designation: `Chaudière sol gaz à condensation Varmax 2 ${r.kW} — ${v.piquages} piquages — ${v.gas === '20' ? 'gaz naturel 20/25 mbar' : 'gaz naturel 300 mbar'}`,
      reference: v.reference,
      kind: 'equipement',
      unit: 'U',
      characteristics: `${r.kW} kW • modulation 20–100 % • pression de service 6 bar • régulation Navistem B4000 intégrée`,
      status: v.status,
      source:
        v.piquages === '2/3' && v.gas === '20'
          ? SRC_CAT
          : { ...SRC_CAT, note: COLUMN_NOTE },
    });
  }
}

// --- Chaudières Varfree Evo ---
for (const r of VARFREE_REFS) {
  add({
    id: `vf-${r.kW}`,
    manufacturer: MANUFACTURER,
    designation: `Chaudière murale gaz à condensation Varfree Evo ${r.kW}`,
    reference: r.reference,
    kind: 'equipement',
    unit: 'U',
    characteristics: `${r.kW} kW • modulation 20–100 % • pression de service ${r.kW <= 70 ? '4' : '6'} bar • régulation Navistem B3100 intégrée`,
    status: 'confirmed',
    source: SRC_CAT,
  });
}

// --- Fumisterie Varmax 2 ---
add({
  id: 'vm-kit-c13c33',
  manufacturer: MANUFACTURER,
  designation: 'Kit terminal ventouse C13/C33 Varmax 2 (terminal + adaptateur bi-flux + adaptateur Ø150/160)',
  reference: '041 421',
  kind: 'fumisterie',
  unit: 'U',
  characteristics: 'Obligatoire pour un raccordement C13 ou C33. Modèles 120 à 225 kW.',
  status: 'confirmed',
  source: { ...SRC_VM, note: '§ 4.10.5' },
});
add({
  id: 'vm-c53-120-225',
  manufacturer: MANUFACTURER,
  designation: 'Kit ventouse dissociée C53 — Varmax 2 120 à 225 kW',
  reference: '041 422',
  kind: 'fumisterie',
  unit: 'U',
  status: 'confirmed',
  source: { ...SRC_VM, note: '§ 4.10.6' },
});
add({
  id: 'vm-c53-275-320',
  manufacturer: MANUFACTURER,
  designation: 'Kit ventouse dissociée C53 — Varmax 2 275 à 320 kW',
  reference: '041 423',
  kind: 'fumisterie',
  unit: 'U',
  status: 'confirmed',
  source: { ...SRC_VM, note: '§ 4.10.6' },
});
add({
  id: 'vm-c53-390-600',
  manufacturer: MANUFACTURER,
  designation: 'Kit ventouse dissociée C53 — Varmax 2 390 à 600 kW',
  reference: '041 424',
  kind: 'fumisterie',
  unit: 'U',
  status: 'confirmed',
  source: { ...SRC_VM, note: '§ 4.10.6' },
});

// --- Fumisterie Varfree Evo ---
add({
  id: 'vf-adap-125',
  manufacturer: MANUFACTURER,
  designation: 'Kit d’adaptation cheminée Ø125 — Varfree Evo 35 à 70 kW',
  reference: '040 940',
  kind: 'fumisterie',
  unit: 'U',
  characteristics: 'Obligatoire pour un raccordement cheminée B23 (conduit Ø125 extérieur).',
  status: 'confirmed',
  source: { ...SRC_VF, note: '§ 4.3.1' },
});
add({
  id: 'vf-adap-160',
  manufacturer: MANUFACTURER,
  designation: 'Kit d’adaptation cheminée Ø160 — Varfree Evo 80 à 150 kW',
  reference: '041 050',
  kind: 'fumisterie',
  unit: 'U',
  characteristics: 'Obligatoire pour un raccordement cheminée B23 (conduit Ø160 extérieur).',
  status: 'confirmed',
  source: { ...SRC_VF, note: '§ 4.3.1' },
});
add({
  id: 'vf-b23p-80',
  manufacturer: MANUFACTURER,
  designation: 'Kit d’adaptation cheminée Ø80 (B23P, avec filtre à air) — Varfree Evo 35 à 70 kW',
  reference: '040 945',
  kind: 'fumisterie',
  unit: 'U',
  status: 'confirmed',
  source: { ...SRC_CAT, note: 'p. 134' },
});
add({
  id: 'vf-b23p-110',
  manufacturer: MANUFACTURER,
  designation: 'Kit d’adaptation cheminée Ø110 (B23P, avec filtre à air) — Varfree Evo 80 à 120 kW',
  reference: '041 052',
  kind: 'fumisterie',
  unit: 'U',
  characteristics: 'Sauf Varfree Evo 150 : utiliser le kit Ø125 (041 051).',
  status: 'confirmed',
  source: { ...SRC_CAT, note: 'p. 134' },
});
add({
  id: 'vf-b23p-125',
  manufacturer: MANUFACTURER,
  designation: 'Kit d’adaptation cheminée Ø125 (B23P, avec filtre à air) — Varfree Evo 80 à 150 kW',
  reference: '041 051',
  kind: 'fumisterie',
  unit: 'U',
  characteristics: 'À utiliser pour la Varfree Evo 150, exclue du kit Ø110.',
  status: 'confirmed',
  source: { ...SRC_CAT, note: 'p. 134' },
});
add({
  id: 'vf-c13-80',
  manufacturer: MANUFACTURER,
  designation: 'Kit ventouse horizontale C13 Ø80/125 — Varfree Evo 35 à 70 kW',
  reference: '040 946',
  kind: 'fumisterie',
  unit: 'U',
  status: 'confirmed',
  source: SRC_CAT,
});
add({
  id: 'vf-c13-100',
  manufacturer: MANUFACTURER,
  designation: 'Kit ventouse horizontale C13 Ø100/150 — Varfree Evo 80 à 150 kW',
  reference: '040 987',
  kind: 'fumisterie',
  unit: 'U',
  status: 'confirmed',
  source: SRC_CAT,
});
add({
  id: 'vf-c33-80',
  manufacturer: MANUFACTURER,
  designation: 'Kit ventouse verticale C33 noir Ø80/125 — Varfree Evo 35 à 70 kW',
  reference: '040 947',
  kind: 'fumisterie',
  unit: 'U',
  status: 'confirmed',
  source: SRC_CAT,
});
add({
  id: 'vf-c33-100',
  manufacturer: MANUFACTURER,
  designation: 'Kit ventouse verticale C33 noir Ø100/150 — Varfree Evo 80 à 150 kW',
  reference: '040 988',
  kind: 'fumisterie',
  unit: 'U',
  status: 'confirmed',
  source: SRC_CAT,
});
add({
  id: 'vf-c53-80',
  manufacturer: MANUFACTURER,
  designation: 'Kit ventouse dissociée C53 noir — Varfree Evo 35 à 70 kW',
  reference: '040 951',
  kind: 'fumisterie',
  unit: 'U',
  status: 'confirmed',
  source: SRC_CAT,
});
add({
  id: 'vf-c53-100',
  manufacturer: MANUFACTURER,
  designation: 'Kit ventouse dissociée C53 noir — Varfree Evo 80 à 150 kW',
  reference: '040 999',
  kind: 'fumisterie',
  unit: 'U',
  status: 'confirmed',
  source: SRC_CAT,
});

// --- Hydraulique Varfree Evo ---
const VF_GROUPS = ['35-60', '70-100', '120', '150'] as const;
type VfGroup = (typeof VF_GROUPS)[number];

export function varfreeGroup(kW: number): VfGroup {
  if (kW <= 60) return '35-60';
  if (kW <= 100) return '70-100';
  if (kW === 120) return '120';
  return '150';
}

const VF_SOLO_KITS: Record<VfGroup, { ref: string; label: string }> = {
  '35-60': { ref: '083 808', label: 'Varfree Evo 35, 40 et 60' },
  '70-100': { ref: '083 809', label: 'Varfree Evo 70, 80 et 100' },
  '120': { ref: '083 810', label: 'Varfree Evo 120' },
  '150': { ref: '083 811', label: 'Varfree Evo 150' },
};
for (const g of VF_GROUPS) {
  add({
    id: `vf-solo-${g}`,
    manufacturer: MANUFACTURER,
    designation: `Kit hydraulique chaudière seule — ${VF_SOLO_KITS[g].label}`,
    reference: VF_SOLO_KITS[g].ref,
    kind: 'hydraulique',
    unit: 'U',
    characteristics:
      'Bouteille de découplage isolée + circulateur haut rendement + tubulures isolées + manomètre + purgeur + vanne de vidange + sonde de température',
    status: 'confirmed',
    source: SRC_CAT,
  });
}

const VF_PACK_REFS: Record<VfGroup, Record<'DUO' | 'TRIO' | 'QUATRO', string>> = {
  '35-60': { DUO: '083 784', TRIO: '083 785', QUATRO: '083 786' },
  '70-100': { DUO: '083 787', TRIO: '083 788', QUATRO: '083 789' },
  '120': { DUO: '083 790', TRIO: '083 791', QUATRO: '083 792' },
  '150': { DUO: '083 793', TRIO: '083 794', QUATRO: '083 795' },
};
const PACK_NAME: Record<'DUO' | 'TRIO' | 'QUATRO', string> = {
  DUO: 'DUO (2 chaudières)',
  TRIO: 'TRIO (3 chaudières)',
  QUATRO: 'QUATRO (4 chaudières)',
};
for (const g of VF_GROUPS) {
  for (const n of ['DUO', 'TRIO', 'QUATRO'] as const) {
    add({
      id: `vf-pack-${n}-${g}`,
      manufacturer: MANUFACTURER,
      designation: `Pack hydraulique cascade en ligne ${PACK_NAME[n]} — ${VF_SOLO_KITS[g].label}`,
      reference: VF_PACK_REFS[g][n],
      kind: 'hydraulique',
      unit: 'U',
      characteristics:
        'Châssis + bouteille de découplage DN100 PN16 + collecteurs DN80 + circulateurs HR + robinet/filtre gaz + OCI 345 par chaudière + sonde QAD 36. Prévu pour 20 mbar.',
      status: 'confirmed',
      source: SRC_CAT,
    });
  }
}
const VF_ISO_REFS: Record<'DUO' | 'TRIO' | 'QUATRO', string> = {
  DUO: '002 605',
  TRIO: '002 606',
  QUATRO: '002 607',
};
for (const n of ['DUO', 'TRIO', 'QUATRO'] as const) {
  add({
    id: `vf-iso-${n}`,
    manufacturer: MANUFACTURER,
    designation: `Isolation du pack cascade ${PACK_NAME[n]} (bouteille, collecteurs, vannes)`,
    reference: VF_ISO_REFS[n],
    kind: 'hydraulique',
    unit: 'U',
    status: 'confirmed',
    source: SRC_CAT,
  });
}

// --- Régulation ---
add({
  id: 'reg-qac34',
  manufacturer: MANUFACTURER,
  designation: 'Kit sonde extérieure QAC 34',
  reference: '059 260',
  kind: 'regulation',
  unit: 'U',
  characteristics: 'Sonde extérieure pour la régulation sur température extérieure.',
  status: 'confirmed',
  source: { ...SRC_VM, note: '§ 9 — accessoires de régulation nécessaires' },
});
add({
  id: 'reg-qad36',
  manufacturer: MANUFACTURER,
  designation: 'Sonde d’applique QAD 36 (départ réseau / départ cascade)',
  reference: '059 592',
  kind: 'regulation',
  unit: 'U',
  status: 'confirmed',
  source: { ...SRC_VM, note: '§ 9 — cascade de chaudières' },
});
add({
  id: 'reg-qaz36',
  manufacturer: MANUFACTURER,
  designation: 'Sonde à plongeur QAZ 36 (ECS, réseau de chauffage)',
  reference: '059 261',
  kind: 'regulation',
  unit: 'U',
  status: 'confirmed',
  source: SRC_CAT_REG,
});
add({
  id: 'reg-avs75',
  manufacturer: MANUFACTURER,
  designation: 'Kit module d’extension AVS 75 (avec sonde réseau QAD 36) — circuit vanne 3 voies',
  reference: '059 751',
  kind: 'regulation',
  unit: 'U',
  characteristics: 'Pour Navistem B4000 (Varmax 2). 1 module par circuit régulé.',
  status: 'confirmed',
  source: { ...SRC_VM, note: '§ 9 — 1 réseau régulé par vanne trois voies' },
});
add({
  id: 'reg-agu2550',
  manufacturer: MANUFACTURER,
  designation: 'Kit AGU 2.550 (module d’extension pour circuit vanne 3 voies) — à intégrer à la chaudière',
  reference: '082 734',
  kind: 'regulation',
  unit: 'U',
  characteristics: 'Pour Navistem B3100 (Varfree Evo). 1 module par circuit régulé.',
  status: 'confirmed',
  source: { ...SRC_CAT_REG, note: 'p. 180' },
});
add({
  id: 'reg-oci345',
  manufacturer: MANUFACTURER,
  designation: 'Kit communication OCI 345 (bus LPB)',
  reference: '059 752',
  kind: 'regulation',
  unit: 'U',
  characteristics: '1 module par chaudière en cascade. Permet la communication GTC/GTB par bus LPB.',
  status: 'confirmed',
  source: { ...SRC_VM, note: '§ 9 — cascade de chaudières' },
});
add({
  id: 'reg-navipass',
  manufacturer: MANUFACTURER,
  designation: 'Navipass Modbus — passerelle de communication Modbus',
  reference: '059 833',
  kind: 'regulation',
  unit: 'U',
  status: 'confirmed',
  source: SRC_NAVIPASS,
});
add({
  id: 'reg-kit-reg300',
  manufacturer: MANUFACTURER,
  designation: 'Kit régulateur gaz pour packs hydrauliques en 300 mbar',
  reference: '059 772',
  kind: 'regulation',
  unit: 'U',
  characteristics: 'Les packs cascade sont prévus pour 20 mbar. Requis pour une installation en 300 mbar.',
  status: 'confirmed',
  source: SRC_CAT_REG,
});

// --- Condensats ---
add({
  id: 'reg-neutra',
  manufacturer: MANUFACTURER,
  designation: 'Neutra N 70 — kit de neutralisation des condensats (sans pompe de relevage)',
  reference: '059 563',
  kind: 'condensats',
  unit: 'U',
  characteristics: '70 L/h — 500 kW maxi',
  status: 'confirmed',
  source: { ...SRC_CAT_REG, note: 'p. 133' },
});
add({
  id: 'reg-neutra-210',
  manufacturer: MANUFACTURER,
  designation: 'Neutra N 210 — kit de neutralisation des condensats (sans pompe de relevage)',
  reference: '059 564',
  kind: 'condensats',
  unit: 'U',
  characteristics: '210 L/h — 1500 kW maxi',
  status: 'confirmed',
  source: { ...SRC_CAT_REG, note: 'p. 151' },
});

const byId = new Map(products.map((p) => [p.id, p]));

export function getProduct(id: string): Product | undefined {
  return byId.get(id);
}

export function allProducts(): Product[] {
  return products;
}

export const OFFLINE_PRODUCTS: Product[] = products;

export function varmaxRef(
  kW: number,
  piquages: '2/3' | '4',
  gas: '20' | '300',
): string | undefined {
  const r = VARMAX_REFS.find((x) => x.kW === kW);
  if (!r) return undefined;
  if (piquages === '4') return gas === '20' ? r.p4g20 : r.p4g300;
  return gas === '20' ? r.p23g20 : r.p23g300;
}
