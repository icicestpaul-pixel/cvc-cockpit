import type { Product, SourceRef } from '../../core/types';
import type { BallonAttributes, BallonVariant, RubisAttributes, RubisVariant } from './types';

const SRC: SourceRef = { doc: 'Catalogue Atlantic Systèmes 2026/2027' };

type ModelRow = [t: 'i' | 'si', rang: number, modele: string, kw80: number, q80: number, kw70: number, q70: number, kw65: number, q65: number];

const MODELS: ModelRow[] = [
  ['i', 0, '006', 34, 0.6, 21, 0.4, 14, 0.2],
  ['i', 1, '010', 70, 1.2, 45, 0.8, 31, 0.5],
  ['i', 2, '014', 98, 1.7, 64, 1.1, 45, 0.8],
  ['i', 3, '018', 122, 2.1, 81, 1.4, 57, 1.0],
  ['i', 4, '022', 141, 2.4, 95, 1.6, 67, 1.2],
  ['i', 5, '026', 157, 2.7, 106, 1.8, 76, 1.3],
  ['i', 6, '030', 170, 2.9, 116, 2.0, 83, 1.4],
  ['i', 7, '108', 141, 2.4, 95, 1.7, 69, 1.2],
  ['i', 8, '112', 217, 3.8, 150, 2.6, 111, 1.9],
  ['i', 9, '116', 276, 4.8, 194, 3.4, 145, 2.5],
  ['i', 10, '120', 322, 5.6, 229, 4.0, 173, 3.0],
  ['i', 11, '124', 360, 6.2, 259, 4.5, 197, 3.4],
  ['i', 12, '128', 391, 6.8, 283, 4.9, 217, 3.8],
  ['i', 13, '132', 417, 7.2, 304, 5.3, 234, 4.1],
  ['i', 14, '136', 438, 7.6, 322, 5.6, 250, 4.3],
  ['i', 15, '140', 456, 7.9, 338, 5.9, 263, 4.6],
  ['i', 16, '420', 434, 7.5, 300, 5.2, 221, 3.8],
  ['i', 17, '424', 504, 8.7, 351, 6.1, 260, 4.5],
  ['i', 18, '428', 566, 9.8, 396, 6.9, 296, 5.1],
  ['i', 19, '432', 619, 10.7, 437, 7.6, 327, 5.7],
  ['i', 20, '436', 667, 11.6, 473, 8.2, 356, 6.2],
  ['i', 21, '440', 709, 12.3, 506, 8.8, 382, 6.6],
  ['i', 22, '2220', 607, 10.5, 410, 7.1, 292, 5.1],
  ['i', 23, '2224', 703, 12.2, 478, 8.3, 344, 6.0],
  ['i', 24, '2228', 786, 13.6, 538, 9.3, 389, 6.7],
  ['i', 25, '2232', 858, 14.9, 591, 10.3, 430, 7.4],
  ['i', 26, '2236', 922, 16.0, 639, 11.1, 466, 8.1],
  ['i', 27, '2240', 977, 16.9, 680, 11.8, 499, 8.6],
  ['i', 28, '2244', 1026, 17.8, 718, 12.4, 529, 9.2],
  ['i', 29, '2248', 1070, 18.5, 751, 13.0, 555, 9.6],
  ['i', 30, '2252', 1108, 19.2, 782, 13.5, 580, 10.1],
  ['si', 0, '206', 34, 0.6, 21, 0.4, 14, 0.2],
  ['si', 1, '210', 70, 1.2, 45, 0.8, 31, 0.5],
  ['si', 2, '214', 98, 1.7, 64, 1.1, 45, 0.8],
  ['si', 3, '218', 122, 2.1, 81, 1.4, 57, 1.0],
  ['si', 4, '222', 141, 2.4, 95, 1.6, 67, 1.2],
  ['si', 5, '226', 157, 2.7, 106, 1.8, 76, 1.3],
  ['si', 6, '230', 170, 2.9, 116, 2.0, 83, 1.4],
  ['si', 7, '608', 141, 2.4, 95, 1.7, 69, 1.2],
  ['si', 8, '612', 217, 3.8, 150, 2.6, 111, 1.9],
  ['si', 9, '616', 276, 4.8, 194, 3.4, 145, 2.5],
  ['si', 10, '620', 322, 5.6, 229, 4.0, 173, 3.0],
  ['si', 11, '624', 360, 6.2, 259, 4.5, 197, 3.4],
  ['si', 12, '628', 391, 6.8, 283, 4.9, 217, 3.8],
  ['si', 13, '632', 417, 7.2, 304, 5.3, 234, 4.1],
  ['si', 14, '636', 438, 7.6, 322, 5.6, 250, 4.3],
  ['si', 15, '640', 456, 7.9, 338, 5.9, 263, 4.6],
  ['si', 16, '820', 390, 6.8, 300, 5.2, 221, 3.8],
  ['si', 17, '824', 465, 8.1, 351, 6.1, 260, 4.5],
  ['si', 18, '828', 530, 9.2, 396, 6.9, 296, 5.1],
  ['si', 19, '832', 587, 10.2, 437, 7.6, 327, 5.7],
  ['si', 20, '836', 635, 11.0, 473, 8.2, 356, 6.2],
  ['si', 21, '840', 677, 11.7, 506, 8.8, 382, 6.6],
  ['si', 22, '2420', 607, 10.5, 410, 7.1, 292, 5.1],
  ['si', 23, '2424', 703, 12.2, 478, 8.3, 344, 6.0],
  ['si', 24, '2428', 786, 13.6, 538, 9.3, 389, 6.7],
  ['si', 25, '2432', 858, 14.9, 591, 10.3, 430, 7.4],
  ['si', 26, '2436', 922, 16.0, 639, 11.1, 466, 8.1],
  ['si', 27, '2440', 977, 16.9, 680, 11.8, 499, 8.6],
  ['si', 28, '2444', 1026, 17.8, 718, 12.4, 529, 9.2],
  ['si', 29, '2448', 1070, 18.5, 751, 13.0, 555, 9.6],
  ['si', 30, '2452', 1108, 19.2, 781.8, 13.5, 580, 10.1],
];

const CIRC: { t: 'i' | 'si'; code: string; base: number; cp: number; cs: number; texte: string }[] = [
  { t: 'i', code: 'p1', base: 0, cp: 1, cs: 0, texte: '1 circulateur primaire' },
  { t: 'i', code: 'p2', base: 31, cp: 2, cs: 0, texte: '2 circulateurs primaires' },
  { t: 'si', code: 'p1s1', base: 62, cp: 1, cs: 1, texte: '1 circulateur primaire, 1 secondaire' },
  { t: 'si', code: 'p2s1', base: 93, cp: 2, cs: 1, texte: '2 circulateurs primaires, 1 secondaire' },
  { t: 'si', code: 'p2s2', base: 124, cp: 2, cs: 2, texte: '2 circulateurs primaires, 2 secondaires' },
];

type BallonRow = [modele: string, litres: number, ouverture: 'bride' | 'trou', rSouple: string, rToilee: string, page: number];

const BALLONS: BallonRow[] = [
  ['Corhydro 500', 517, 'bride', '520 434', '520 446', 252],
  ['Corhydro 750', 768, 'bride', '520 435', '520 447', 252],
  ['Corhydro 900', 904, 'bride', '520 650', '520 652', 252],
  ['Corhydro 1000', 1022, 'bride', '520 436', '520 448', 252],
  ['Corhydro 1000 TB', 1020, 'bride', '520 437', '520 449', 252],
  ['Corhydro 1500', 1425, 'bride', '520 480', '520 481', 252],
  ['Corhydro 1500 TB', 1552, 'bride', '520 439', '520 451', 252],
  ['Corhydro 2000', 2077, 'bride', '520 440', '520 452', 252],
  ['Corhydro 2500', 2512, 'bride', '520 441', '520 453', 252],
  ['Corhydro 2500 TB', 2521, 'bride', '520 442', '520 454', 252],
  ['Corhydro 3000', 3025, 'bride', '520 443', '520 455', 252],
  ['Corhydro 3000 TB', 2904, 'bride', '520 444', '520 456', 252],
  ['Corhydro 750', 768, 'trou', '520 610', '520 620', 252],
  ['Corhydro 900', 904, 'trou', '520 651', '520 653', 252],
  ['Corhydro 1000', 1022, 'trou', '520 611', '520 621', 252],
  ['Corhydro 1000 TB', 1020, 'trou', '520 612', '520 622', 252],
  ['Corhydro 1500', 1425, 'trou', '520 654', '520 655', 252],
  ['Corhydro 1500 TB', 1552, 'trou', '520 614', '520 624', 252],
  ['Corhydro 2000', 2077, 'trou', '520 615', '520 625', 252],
  ['Corhydro 2500', 2512, 'trou', '520 616', '520 626', 252],
  ['Corhydro 2500 TB', 2521, 'trou', '520 617', '520 627', 252],
  ['Corhydro 3000', 3025, 'trou', '520 618', '520 628', 252],
  ['Corhydro 3000 TB', 2904, 'trou', '520 619', '520 629', 252],
  ['Corsi 300', 291, 'bride', '596 000', '596 009', 260],
  ['Corsi 500', 502, 'bride', '596 001', '596 010', 260],
  ['Corsi 750', 787, 'bride', '596 002', '596 011', 260],
  ['Corsi 1000', 1031, 'bride', '596 003', '596 012', 260],
  ['Corsi 500', 502, 'trou', '596 005', '596 014', 260],
  ['Corsi 750', 787, 'trou', '596 006', '596 015', 260],
  ['Corsi 1000', 1031, 'trou', '596 007', '596 016', 260],
];

function fr(n: number): string {
  return String(n).replace('.', ',');
}

function serieOf(modele: string): string {
  return (modele.length === 4 ? modele.slice(0, 2) : modele.slice(0, 1)) + '00';
}

/** Variantes Rubis Evo hors ligne (mêmes données que la base). */
export function offlineRubisVariants(): RubisVariant[] {
  const out: RubisVariant[] = [];
  for (const [t, rang, modele, kw80, q80, kw70, q70, kw65, q65] of MODELS) {
    for (const v of CIRC.filter((c) => c.t === t)) {
      const code = `rubis-${t}-${modele}-${v.code}`;
      const attributes: RubisAttributes = {
        type: t,
        modele,
        serie: serieOf(modele),
        kw_80: kw80,
        kw_70: kw70,
        kw_65: kw65,
        m3h_80: q80,
        m3h_70: q70,
        m3h_65: q65,
        circulateurs_primaires: v.cp,
        circulateurs_secondaires: v.cs,
      };
      out.push({
        code,
        reference: '057 ' + String(v.base + rang).padStart(3, '0'),
        designation:
          `Producteur d’ECS Rubis Evo ${modele} — ` +
          (t === 'i' ? 'instantané' : 'semi-instantané / semi-accumulé') +
          ' — ' +
          v.texte,
        attributes,
      });
    }
  }
  return out;
}

/** Ballons ECS hors ligne (mêmes données que la base). */
export function offlineBallons(): BallonVariant[] {
  const out: BallonVariant[] = [];
  for (const [modele, litres, ouverture, rSouple, rToilee] of BALLONS) {
    for (const j of [
      { code: 'souple', reference: rSouple, texte: 'jaquette souple M1 100 mm' },
      { code: 'tolee', reference: rToilee, texte: 'jaquette tôlée M0 100 mm' },
    ]) {
      out.push({
        code: `ballon-${modele.toLowerCase().replace(/ /g, '-')}-${ouverture}-${j.code}`,
        reference: j.reference,
        designation:
          `Ballon de stockage ECS ${modele} — ` +
          (ouverture === 'bride' ? 'bride' : 'trou d’homme') +
          ' — ' +
          j.texte,
        attributes: {
          gamme: modele.split(' ')[0],
          litres,
          ouverture,
          jaquette: j.code as BallonAttributes['jaquette'],
        },
      });
    }
  }
  out.push({
    code: 'ballon-cortek-300',
    reference: '896 235',
    designation: 'Ballon de stockage ECS Cortek 300 — bride',
    attributes: { gamme: 'Cortek', litres: 300, ouverture: 'bride', jaquette: 'integree' },
  });
  return out;
}

const KITS: { id: string; reference: string; designation: string; characteristics: string; page: number }[] = [
  {
    id: 'rubis-kit-eco',
    reference: '069 484',
    designation: 'Kit économies et performances — Rubis Evo',
    characteristics: '2 sondes de température pour ballon PT 100, câble 15 m',
    page: 236,
  },
  {
    id: 'rubis-kit-surveillance',
    reference: '069 994',
    designation: 'Kit de surveillance du service — Rubis Evo',
    characteristics: '1 sonde immergée PT 1000 en entrée primaire, câble 1,3 m',
    page: 236,
  },
  {
    id: 'rubis-kit-bouclage',
    reference: '069 989',
    designation: 'Kit contrôle du bouclage — Rubis Evo',
    characteristics: '1 sonde applique PT 1000 sur retour de boucle, câble 15 m',
    page: 236,
  },
];

/** Produits hors ligne Rubis, ballons et kits. */
export function offlineRubisProducts(): Product[] {
  const out: Product[] = [];
  for (const v of offlineRubisVariants()) {
    const a = v.attributes;
    out.push({
      id: v.code,
      manufacturer: 'Atlantic',
      designation: v.designation,
      reference: v.reference,
      kind: 'equipement',
      category: 'ecs',
      unit: 'U',
      characteristics: `${fr(a.kw_80)} kW à 80 °C primaire • ${fr(a.m3h_80)} m³/h en 10/60 °C • 10 bar • régulation Navistem W3100 intégrée`,
      status: 'confirmed',
      source: { ...SRC, ref: `p. ${a.type === 'i' ? 229 : 231}` },
      priceHt: null,
    });
  }
  for (const b of offlineBallons()) {
    out.push({
      id: b.code,
      manufacturer: 'Atlantic',
      designation: b.designation,
      reference: b.reference,
      kind: 'equipement',
      category: 'ballon',
      unit: 'U',
      characteristics: `${b.attributes.litres} L utiles`,
      status: 'confirmed',
      source: { ...SRC, ref: `p. ${b.attributes.gamme === 'Corsi' ? 260 : b.attributes.gamme === 'Cortek' ? 262 : 252}` },
      priceHt: null,
    });
  }
  for (const k of KITS) {
    out.push({
      id: k.id,
      manufacturer: 'Atlantic',
      designation: k.designation,
      reference: k.reference,
      kind: 'regulation',
      category: 'regulation',
      unit: 'U',
      characteristics: k.characteristics,
      status: 'confirmed',
      source: { ...SRC, ref: `p. ${k.page}` },
      priceHt: null,
    });
  }
  return out;
}
