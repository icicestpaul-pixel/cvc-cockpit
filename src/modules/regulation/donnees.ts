/**
 * Régulation : pages 119 à 138 du catalogue Chauffage Collectif 2026-2027 (Siemens et Belimo).
 * Les références et les pressions sont celles imprimées ; les anomalies d'impression sont signalées en note.
 */
import { PRESSION_P126, SONDES_P125 } from './sondes';

export type Tension = '230' | '24';
export type Signal = '2pts' | '3pts' | 'prop' | 'modbus' | 'knx';

/** Série de servomoteur = une colonne des tableaux de compatibilité. */
export type SerieServo =
  | 'STA' | 'STA65' | 'STP' | 'SSA' | 'SAY' | 'SSBH' | 'SSB1' | 'SFP' | 'SSP' | 'SFA' | 'SAS' | 'SASR'
  | 'SAX' | 'SKD' | 'SKB' | 'SAV' | 'SKC' | 'SAL10' | 'SAL10F' | 'SAL20' | 'SAL40'
  | 'SQL25' | 'SQL40' | 'SQL100' | 'SQL400' | 'SQL1200' | 'G2' | 'G5' | 'G7' | 'G10' | 'RTN';

export type Servo = {
  id: string; ref: string; serie: SerieServo; tension: Tension | ''; alim: string; signaux: Signal[]; commande: string;
  /** Temps de course en secondes. */
  course: number | null;
  /** Fermeture d'urgence (retour à zéro hors tension), en secondes. */
  secu?: string;
  page: number; note?: string;
};

export type FormeVanne =
  | 'fil' | 'petite' | 'terminale' | 'bride' | 'secteur' | 'sphereG' | 'sphereRp' | 'papillon' | 'papillonLug'
  | 'picv' | 'radiateur' | 'magBride' | 'magInoxBride' | 'magFonte' | 'magBronze' | 'magInox' | 'belimo';
export type Raccord = 'G' | 'Rp' | 'bride' | 'papillon' | 'papillonLug' | 'radiateur';
export type Motorisation = { serie: SerieServo; /** Pression de fermeture, kPa. */ dps: number | null; /** Pression différentielle maxi en service, kPa. */ dpmax: number | null };

export type Vanne = {
  id: string; ref: string; marque: 'Siemens' | 'Belimo'; gamme: string; forme: FormeVanne; voies: 2 | 3;
  dn: number; racc: Raccord; filetage: string; pn: number; tmin: number; tmax: number;
  /** Débit nominal kvs, m³/h sous 1 bar. 0 pour les vannes combinées. */
  kvs: number;
  /** Vannes combinées : plage de débit en l/h et pression mini en kPa. */
  vmin?: number; vmax?: number; dpmin?: number;
  tor: boolean;
  montage: 'melange' | 'repartition' | 'tous' | '';
  moteurs: Motorisation[];
  /** Commande comprise avec la vanne (magnétique, Belimo). */
  integre?: { ref: string; tension: Tension | '230/24'; signaux: Signal[]; commande: string };
  page: number; note?: string; aPreciser?: boolean;
};

// ---------- Servomoteurs ----------

const T230 = 'AC 230 V';
const T24 = 'AC 24 V';
const TDC = 'AC/DC 24 V';
const COMMANDE: Record<Signal, string> = { '2pts': 'tout ou rien (2 points)', '3pts': '3 points', prop: '0...10 V', modbus: 'Modbus', knx: 'KNX' };
const PROP_MA = '0...10 V, 4...20 mA';

type L = [ref: string, alim: string, sig: Signal | Signal[], course: number | null, secu?: string, commande?: string, note?: string];
const serie = (s: SerieServo, page: number, lignes: L[]): Servo[] => lignes.map(([ref, alim, sig, course, secu, commande, note]) => {
  const signaux = Array.isArray(sig) ? sig : [sig];
  return {
    id: `${s}:${ref}`, ref, serie: s, page, alim, course, secu, note, signaux,
    tension: alim.includes('230') || alim.includes('240') ? '230' : alim ? '24' : '',
    commande: commande ?? signaux.map((x) => COMMANDE[x]).join(' ou '),
  };
});

const TERMINE = 'Le catalogue imprime la référence abrégée « .. » : suffixe à préciser à la commande.';
const SSA: L[] = [
  ['SSA331.00', T230, '3pts', 67.5], ['SSA131.00', T24, '3pts', 67.5], ['SSA161.05', TDC, 'prop', 25],
  ['SSA151.05HF', TDC, 'prop', 25, undefined, '4...20 mA'], ['SSA161.05HF', TDC, 'prop', 25],
  ['SSA161E.05HF', TDC, 'prop', 25, undefined, '0...10 V, égal-pourcentage'], ['SSA118.09HKN', TDC, 'knx', 50, undefined, 'KNX S/LTE, PL-Link'],
];
const g = (force: string): L[] => [
  [`G${force}B341.9E`, 'AC 100...240 V', ['2pts', '3pts'], 150], [`G${force}B141.9E`, TDC, ['2pts', '3pts'], 150],
  [`G${force}B111.9E/KN`, T24, 'knx', 150, undefined, 'KNX S/LTE, PL-Link'], [`G${force}B161.9E/MO`, T24, 'modbus', 150],
];
const sk = (x: 'SKB' | 'SKC', h: string): L[] => [
  [`${x}32.${h}0`, T230, '3pts', 120], [`${x}32.${h}1`, T230, '3pts', 120, x === 'SKB' ? '10' : '18'],
  [`${x}62`, T24, 'prop', 120, x === 'SKB' ? '10' : '20', PROP_MA], [`${x}62/MO`, TDC, 'modbus', 120],
];
const sal = (suffixe: string, c: string, course: number): L[] => [
  [`SAL31.${c}${suffixe}`, T230, '3pts', course], [`SAL81.${c}${suffixe}`, TDC, '3pts', course], [`SAL61.${c}${suffixe}`, TDC, 'prop', course, undefined, PROP_MA],
];
const sql = (n: number, course: number): L[] => [
  [`SQL341E${n}`, T230, '3pts', course], [`SQL361E${n}`, T230, 'prop', course, undefined, PROP_MA],
];

export const SERVOS: Servo[] = [
  ...serie('STA', 128, [['STA321', T230, '2pts', 270, undefined, undefined, TERMINE], ['STA161', T24, 'prop', 195, undefined, undefined, TERMINE], ['STA121', 'AC/DC 24 V', '2pts', 270, undefined, undefined, TERMINE]]),
  ...serie('STA65', 128, [['STA321.65', T230, '2pts', 270, undefined, undefined, TERMINE], ['STA161.65', T24, 'prop', 195, undefined, undefined, TERMINE], ['STA121.65', TDC, '2pts', 270, undefined, undefined, TERMINE]]),
  ...serie('SSA', 128, SSA),
  ...serie('SAY', 128, [['SAY31P03', T230, '3pts', 30], ['SAY81P03', TDC, '3pts', 30], ['SAY61P03', TDC, 'prop', 30], ['SAY61P03/MO', TDC, 'modbus', 30]]),
  ...serie('SSBH', 129, [['SSB331.09H', T230, '3pts', 100], ['SSB131.09H', T24, '3pts', 150], ['SSB161.05', TDC, 'prop', 30, undefined, undefined, TERMINE]]),
  ...serie('SSB1', 129, [['SSB31.1', T230, '3pts', 100, undefined, '3 points, contact auxiliaire'], ['SSB81.1', T24, '3pts', 150, undefined, '3 points, contact auxiliaire']]),
  ...serie('STP', 129, [['STP321', T230, '2pts', 210, undefined, undefined, TERMINE], ['STP161', T24, 'prop', 195, undefined, undefined, TERMINE], ['STP121', TDC, '2pts', 270, undefined, undefined, TERMINE]]),
  ...serie('SFP', 129, [['SFP21/18', T230, '2pts', 10, '30 à 50'], ['SFP71/18', T24, '2pts', 10, '30 à 50']]),
  ...serie('SSP', 129, [['SSP31', T230, '3pts', 150], ['SSP81.04', T24, '3pts', 43], ['SSP81', T24, '3pts', 150], ['SSF161.05HF', TDC, 'prop', 30]]),
  ...serie('SFA', 130, [['SFA21/18', T230, '2pts', 10, '30 à 50'], ['SFA71/18', T24, '2pts', 10, '30 à 50']]),
  ...serie('SAS', 130, [
    ['SAS31.00', T230, '3pts', 120], ['SAS31.03', T230, '3pts', 30], ['SAS61.03', TDC, 'prop', 30, undefined, '0...10 V, 0...1000 Ω'],
    ['SAS81.00', TDC, '3pts', 120], ['SAS81.03', TDC, '3pts', 30], ['SAS61.03/MO', TDC, 'modbus', 30],
  ]),
  ...serie('SASR', 130, [
    ['SAS31.50', T230, '3pts', 120, '28'], ['SAS31.53', T230, '3pts', 30, '14'], ['SAS61.53', TDC, 'prop', 30, '14', '0...10 V, 0...1000 Ω'], ['SAS61.33/MO', TDC, 'modbus', 30, '14'],
  ]),
  ...serie('SAX', 131, [
    ['SAX31.00', T230, '3pts', 120], ['SAX31.03', T230, '3pts', 30], ['SAX81.00', TDC, '3pts', 120], ['SAX81.03', TDC, '3pts', 30],
    ['SAX61.03', TDC, 'prop', 30, undefined, PROP_MA], ['SAX61.03/MO', TDC, 'modbus', 30],
  ]),
  ...serie('SKD', 131, [
    ['SKD32.50', T230, '3pts', 120], ['SKD32.51', T230, '3pts', 120, '8'], ['SKD32.21', T230, '3pts', 30, '8'], ['SKD82.50', T24, '3pts', 120], ['SKD82.51', T24, '3pts', 120, '8'],
    ['SKD60', T24, 'prop', 30, undefined, PROP_MA], ['SKD62', T24, 'prop', 30, '15', PROP_MA, TERMINE], ['SKD62/MO', TDC, 'modbus', 30],
  ]),
  ...serie('SKB', 131, [...sk('SKB', '5'), ['SKB82.50', T24, '3pts', 120], ['SKB82.51', T24, '3pts', 120, '10'], ['SKB60', T24, 'prop', 120, undefined, PROP_MA]]),
  ...serie('SAV', 132, [['SAV31.00', T230, '3pts', 120], ['SAV81.00', T24, '3pts', 120], ['SAV61.00', TDC, 'prop', 120, undefined, PROP_MA], ['SAV61.00/MO', TDC, 'modbus', 120]]),
  ...serie('SKC', 132, sk('SKC', '6')),
  ...serie('SAL10', 134, [...sal('T10', '00', 120), ...sal('T10', '03', 30)]),
  ...serie('SAL10F', 137, sal('T10/F05', '03', 30)),
  ...serie('SAL20', 137, sal('T20', '00', 120)),
  ...serie('SAL40', 137, sal('T40', '00', 120)),
  ...serie('SQL25', 137, sql(25, 11)), ...serie('SQL40', 137, sql(40, 22)), ...serie('SQL100', 137, sql(100, 39)), ...serie('SQL400', 137, sql(400, 47)), ...serie('SQL1200', 137, sql(1200, 47)),
  ...serie('G2', 135, [['GQD321.9A', T230, '2pts', 30, '15'], ['GSD341.9A', T230, '2pts', 30], ['GQD121.9A', TDC, '2pts', 30, '15'], ['GSD141.9A', TDC, '2pts', 30]]),
  ...serie('G5', 135, g('D')), ...serie('G10', 135, g('L')),
  ...serie('G7', 135, [['GMA321.9E', T230, '2pts', 90, '15'], ['GMA121.9E', TDC, '2pts', 90, '15']]),
  ...serie('RTN', 128, [['RTN51', '', [], null, undefined, 'tête thermostatique', TERMINE], ['RTN71', '', [], null, undefined, 'tête thermostatique'], ['RTN81', '', [], null, undefined, 'tête thermostatique']]),
];

export const FORCES: Record<SerieServo, { f: number; label: string; course: string }> = {
  STA: { f: 100, label: '100 à 125 N', course: '4 à 6,5 mm' }, STA65: { f: 125, label: '125 N', course: '6,5 mm' }, STP: { f: 100, label: '100 à 125 N', course: '4 à 6,5 mm' },
  SSA: { f: 101, label: '100 N', course: '2,5 à 5 mm' }, SAY: { f: 200, label: '200 N', course: '15 mm' }, SSBH: { f: 200, label: '200 N', course: '6,5 mm' }, SSB1: { f: 201, label: '200 N', course: '5,5 mm' },
  SFP: { f: 135, label: '135 N', course: '2,5 mm' }, SSP: { f: 160, label: '160 N', course: '2,5 mm' }, SFA: { f: 200, label: '200 N', course: '2,5 mm' },
  SAS: { f: 400, label: '400 N', course: '5,5 mm' }, SASR: { f: 401, label: '400 N', course: '5,5 mm' },
  SAX: { f: 800, label: '800 N', course: '20 mm' }, SKD: { f: 1000, label: '1000 N', course: '20 mm' }, SKB: { f: 2800, label: '2800 N', course: '20 mm' },
  SAV: { f: 1600, label: '1600 N', course: '40 mm' }, SKC: { f: 2801, label: '2800 N', course: '40 mm' },
  SAL10: { f: 10, label: '10 Nm', course: '90°' }, SAL10F: { f: 10, label: '10 Nm', course: '90°' }, SAL20: { f: 20, label: '20 Nm', course: '90°' }, SAL40: { f: 40, label: '40 Nm', course: '90°' },
  SQL25: { f: 25, label: '25 Nm', course: '90°' }, SQL40: { f: 41, label: '40 Nm', course: '90°' }, SQL100: { f: 100, label: '100 Nm', course: '90°' }, SQL400: { f: 400, label: '400 Nm', course: '90°' }, SQL1200: { f: 1200, label: '1200 Nm', course: '90°' },
  G2: { f: 2, label: '2 Nm', course: '90°' }, G5: { f: 5, label: '5 Nm', course: '90°' }, G7: { f: 7, label: '7 Nm', course: '90°' }, G10: { f: 10, label: '10 Nm', course: '90°' },
  RTN: { f: 1, label: 'Tête', course: '' },
};

// ---------- Vannes ----------

type Gamme = {
  gamme: string; forme: FormeVanne; racc: Raccord; page: number; pn: number; t: [number, number]; voies: 2 | 3; cols: SerieServo[];
  tor?: boolean; montage?: Vanne['montage']; note?: string; G?: Record<number, string>; marque?: Vanne['marque']; integre?: Vanne['integre']; aPreciser?: boolean;
};
const G_PETIT: Record<number, string> = { 10: 'G ½', 15: 'G ¾', 20: 'G 1', 25: 'G 1¼' };
const G_STD: Record<number, string> = { 15: 'G 1', 20: 'G 1¼', 25: 'G 1½', 32: 'G 2', 40: 'G 2¼', 50: 'G 2¾' };
const RP: Record<number, string> = { 10: 'Rp ⅜', 15: 'Rp ½', 20: 'Rp ¾', 25: 'Rp 1', 32: 'Rp 1¼', 40: 'Rp 1½', 50: 'Rp 2' };
const nb = (s: string): number | null => (s === '-' ? null : Number(s));

/**
 * Lignes : « référence DN kvs[/kvs…] Δps:Δpmax … » (une paire par colonne de servomoteur, « - » si impossible).
 * Une référence terminée par « -.. » est complétée par le kvs, comme l'indique le catalogue.
 */
function gamme(o: Gamme, texte: string): Vanne[] {
  return texte.trim().split('\n').flatMap((ligne) => {
    const [base, dnT, kvsT, ...cols] = ligne.trim().split(/\s+/);
    const dn = Number(dnT);
    return kvsT.split('/').map((k): Vanne => {
      const ref = base.replace(/\.\.$/, k);
      return {
        id: `${ref}${ref === 'MXG462S40-20' && dn === 50 ? ' DN50' : ''}`, ref, marque: o.marque ?? 'Siemens', gamme: o.gamme, forme: o.forme, voies: o.voies, dn, racc: o.racc,
        filetage: o.racc === 'G' ? (o.G ?? G_STD)[dn] : o.racc === 'Rp' ? RP[dn] : '', pn: o.pn, tmin: o.t[0], tmax: o.t[1], kvs: Number(k),
        tor: o.tor ?? false, montage: o.voies === 3 ? o.montage ?? 'tous' : '', page: o.page, note: o.note, integre: o.integre, aPreciser: o.aPreciser,
        moteurs: o.cols.flatMap((serieCol, i) => {
          const c = cols[i];
          if (!c || c === '-') return [];
          const [a, b] = c.split(':');
          return [{ serie: serieCol, dps: o.voies === 3 ? null : nb(a), dpmax: nb(b) }];
        }),
      };
    });
  });
}
/** Gammes jumelles 2 voies (VV) et 3 voies (VX) décrites par les mêmes lignes ; « 2| » : 2 voies seulement. */
function jumelles(o: Omit<Gamme, 'voies' | 'gamme'>, deux: string, trois: string, texte: string): Vanne[] {
  const l = texte.trim().split('\n').map((x) => x.trim());
  return [
    ...gamme({ ...o, gamme: trois, voies: 3 }, l.filter((x) => !x.startsWith('2|')).map((x) => trois + x).join('\n')),
    ...gamme({ ...o, gamme: deux, voies: 2 }, l.map((x) => deux + x.replace('2|', '')).join('\n')),
  ];
}

const P5: SerieServo[] = ['SAX', 'SKD', 'SKB', 'SAV', 'SKC'];
const magnetique = (ref: string, tension: string, commande: string): Vanne['integre'] => ({ ref, tension: '24', signaux: ['prop'], commande: `${tension}, ${commande}` });
const MAG_A = '0...10 V, 2...10 V, 4...20 mA';
const MAG_B = '0...10 V, 2...10 V, 0...20 mA, 4...20 mA';
const MELANGE_2V = 'Utilisable en 2 voies ou en mélange, jamais en répartition.';

/** Vanne combinée : ligne « référence DN Vmin Vmax Δpmin » en l/h et kPa. */
const picv = (racc: Raccord, filet: Record<number, string>, texte: string): Vanne[] => texte.trim().split('\n').flatMap((ligne) => {
  const [base, dnT, a, b, c] = ligne.trim().split(/\s+/);
  const dn = Number(dnT);
  const grande = dn >= 40;
  return (grande ? [`${base}Q`] : [base, `${base}Q`]).map((ref): Vanne => ({
    id: ref, ref, marque: 'Siemens', gamme: base.split('.')[0], forme: 'picv', voies: 2, dn, racc, filetage: filet[dn], pn: 25, tmin: 1, tmax: 120, kvs: 0,
    vmin: Number(a), vmax: Number(b), dpmin: Number(c), tor: false, montage: '', page: 128,
    note: ref.endsWith('Q') ? 'Avec points de mesure de pression.' : 'Sans point de mesure de pression.',
    moteurs: (grande ? ['SAY'] : ['STA65', 'SSA']).map((s) => ({ serie: s as SerieServo, dps: 600, dpmax: 600 })),
  }));
});

const PAPILLONS = `
40 40 1600:1600 - 1600:1600
50 100 1600:1600 - 1600:1600
65 155 1600:1600 - 1600:1600
80 260 - 1600:1600 - 1600:1600
100 520 - 1200:1200 - 1600:1600
125 820 - 800:800 - 1000:1000
150 1600 - - - - 1600:1600
200 4000 - - - - 1000:1000
250 4550 - - - - - 1000:1000
300 7200 - - - - - 1000:1000
350 10250 - - - - - 600:600
400 14100 - - - - - 300:300
450 18500 - - - - - - 300:300
500 24000 - - - - - - 300:300
600 31000 - - - - - - 300:300`;
const papillons = (base: string): string => PAPILLONS.trim().split('\n').map((l) => `${base}.${l.split(' ')[0]} ${l}`).join('\n');
const COLS_PAP: SerieServo[] = ['SAL20', 'SAL40', 'SQL25', 'SQL40', 'SQL100', 'SQL400', 'SQL1200'];

const SPHERE_COLS: SerieServo[] = ['G2', 'G5', 'G7', 'G10'];
/** Boisseau sphérique : Δps par DN identique sur toutes les gammes de la page 135. */
const sphere = (base: string, kvs: number[], suffixe = ''): string => [15, 20, 25, 32, 40, 50].map((dn, i) => {
  const ps = [1400, 1400, 1400, 1000, 800, 600][i];
  const c = `${ps}:350`;
  return `${base}.${dn}-${kvs[i]}${suffixe} ${dn} ${kvs[i]} ${i < 3 ? `${c} ${c}` : '- -'} ${c} ${c}`;
}).join('\n');

const belimo = (ref: string, dn: number, kv: number, tension: '230' | '24' | '230/24'): Vanne => ({
  id: ref, ref, marque: 'Belimo', gamme: 'D6..N motorisée', forme: 'belimo', voies: 2, dn, racc: 'papillon', filetage: '', pn: 16, tmin: 0, tmax: 0, kvs: kv, tor: true, montage: '', page: 138, moteurs: [],
  integre: { ref: ref.split('+')[1], tension, signaux: ['2pts'], commande: 'tout ou rien' },
  note: dn === 150 ? 'Deux contacts de fin de course intégrés. Température de service non imprimée au catalogue.' : 'Température de service non imprimée au catalogue.',
});

export const VANNES: Vanne[] = [
  // p. 130 : filetées, course 5,5 mm
  ...jumelles({ forme: 'fil', racc: 'G', page: 130, pn: 16, t: [1, 120], cols: ['SAS', 'SASR'] }, 'VVG44', 'VXG44', `
.15-.. 15 0.25/0.4/0.63 1600:400 1600:400
.15-.. 15 1/1.6 725:400 725:400
.15-.. 15 2.5/4 400:400 400:400
.20-6.3 20 6.3 750:400 750:400
.25-10 25 10 400:400 400:400
.32-16 32 16 250:250 250:250
.40-25 40 25 125:125 125:125`),
  // p. 131 : filetées, course 20 mm
  ...gamme({ gamme: 'VXG41', forme: 'fil', racc: 'G', page: 131, pn: 16, t: [-25, 150], voies: 3, cols: ['SAX', 'SKD', 'SKB'] }, `
VXG41.15 15 4 -:800 -:800 -:800
VXG41.20 20 6.3 -:800 -:800 -:800
VXG41.25 25 10 -:800 -:800 -:800
VXG41.32 32 16 -:800 -:800 -:800
VXG41.40 40 25 -:525 -:775 -:800
VXG41.50 50 40 -:300 -:450 -:800`),
  ...gamme({ gamme: 'VXG41..01', forme: 'fil', racc: 'G', page: 131, pn: 16, t: [-25, 90], voies: 3, cols: ['SAX', 'SKD', 'SKB'], note: 'Version DVGW, 90 °C maxi.' }, `
VXG41.1301 15 1.6 -:800 -:800 -:800
VXG41.1401 15 2.5 -:800 -:800 -:800
VXG41.1501 15 4 -:800 -:800 -:800
VXG41.2001 20 6.3 -:800 -:800 -:800
VXG41.2501 25 10 -:800 -:800 -:800
VXG41.3201 32 16 -:800 -:800 -:800
VXG41.4001 40 25 -:525 -:775 -:800
VXG41.5001 50 40 -:300 -:450 -:800`),
  ...gamme({ gamme: 'VVG41', forme: 'fil', racc: 'G', page: 131, pn: 16, t: [-25, 150], voies: 2, cols: ['SAX', 'SKD', 'SKB'] }, `
VVG41.11 15 0.63 1600:800 1600:800 1600:800
VVG41.12 15 1 1600:800 1600:800 1600:800
VVG41.13 15 1.6 1600:800 1600:800 1600:800
VVG41.14 15 2.5 1600:800 1600:800 1600:800
VVG41.15 15 4 1600:800 1600:800 1600:800
VVG41.20 20 6.3 1600:800 1600:800 1600:800
VVG41.25 25 10 1550:800 1600:800 1600:800
VVG41.32 32 16 875:800 1275:800 1600:800
VVG41.40 40 25 525:525 775:775 1600:800
VVG41.50 50 40 300:300 450:450 1225:800`),
  // p. 132 : brides PN 16, PN 10, PN 6
  ...jumelles({ forme: 'bride', racc: 'bride', page: 132, pn: 16, t: [-10, 150], cols: P5 }, 'VVF42', 'VXF42', `
.15-.. 15 1.6/2.5/4 1600:400 1600:400 1600:400
.20-6.3 20 6.3 1600:400 1600:400 1600:400
.25-.. 25 6.3/10 1600:400 1600:400 1600:400
.32-16 32 16 900:400 1200:400 1600:400
.40-.. 40 16/25 550:400 750:400 1600:400 1250:400
.50-.. 50 31.5/40 350:300 450:400 1200:400 750:400
.65-.. 65 50/63 200:150 250:200 700:400 450:400
.80-.. 80 80/100 125:75 175:125 450:400 250:225
.100-.. 100 125/160 - - - 160:125 300:250
.125-.. 125 200/250 - - - 125:90 190:160
.150-.. 150 315/400 - - - 80:60 125:100
2|.50-40K 50 40 1600:400 1600:400 1600:400
2|.65-63K 65 63 1600:400 1600:400 1600:400
2|.80-100K 80 100 1600:400 1600:400 1600:400
2|.100-160K 100 160 - - - 1600:400 1600:400
2|.125-250K 125 250 - - - 1600:400 1600:400
2|.150-360K 150 360 - - - 1400:400 1600:400`),
  ...jumelles({ forme: 'bride', racc: 'bride', page: 132, pn: 10, t: [-10, 150], cols: P5 }, 'VVF32', 'VXF32', `
.15-.. 15 1.6/2.5/4 1000:400 1000:400 1000:400
.25-.. 25 6.3/10 1000:400 1000:400 1000:400
.40-.. 40 16/25 550:400 750:400 1000:400 1000:400
.50-40 50 40 350:300 450:400 1000:400 750:400
.65-63 65 63 200:150 250:200 700:400 450:400
.80-100 80 100 125:75 175:125 450:400 250:225
.100-160 100 160 - - - 160:125 300:250
.125-250 125 250 - - - 125:90 190:160
.150-400 150 400 - - - 80:60 125:100`),
  ...jumelles({ forme: 'bride', racc: 'bride', page: 132, pn: 6, t: [-10, 130], cols: P5 }, 'VVF22', 'VXF22', `
.25-.. 25 2.5/4/6.3/10 600:300 600:300 600:300
.40-.. 40 16/25 550:300 600:300 600:300 600:300
.50-40 50 40 350:300 450:300 600:300 600:300
.65-63 65 63 200:150 250:200 600:300 450:300
.80-100 80 100 125:75 175:125 450:300 250:225
.100-160 100 160 - - - 160:125 300:250`),
  ...jumelles({ forme: 'bride', racc: 'bride', page: 132, pn: 16, t: [-20, 220], cols: P5 }, 'VVF43', 'VXF43', `
.65-.. 65 50/63 - - - 450:400 700:650
.80-.. 80 80/100 - - - 250:225 450:400
.100-.. 100 125/160 - - - 160:125 300:250
.125-.. 125 200/250 - - - 125:90 190:160
.150-.. 150 315/400 - - - 80:60 125:100
2|.65-63K 65 63 - - - - 1600:800
2|.80-100K 80 100 - - - - 1600:800
2|.100-150K 100 150 - - - - 1600:800
2|.125-220K 125 220 - - - - 1600:800
2|.150-315K 150 315 - - - - 1600:800
2|.200-450K 200 450 - - - - 1200:800
2|.250-630K 250 630 - - - - 1000:800`),
  // p. 133 et 134 : brides PN 25 et PN 40
  ...jumelles({ forme: 'bride', racc: 'bride', page: 133, pn: 25, t: [-20, 220], cols: P5 }, 'VVF53', 'VXF53', `
2|.15-.. 15 0.16/0.2/0.25/0.32/0.4/0.5/0.63/0.8/1/1.25/2/3.2 2500:1200 2500:1200 2500:1200
.15-.. 15 1.6/2.5/4 2500:1200 2500:1200 2500:1200
.20-6.3 20 6.3 2500:1200 2500:1200 2500:1200
2|.25-.. 25 5/8 1600:1200 2100:1200 2500:1200
.25-.. 25 6.3/10 1600:1200 2100:1200 2500:1200
.32-16 32 16 900:750 1200:1100 2500:1200
2|.40-.. 40 12.5/20 550:500 750:650 2000:1200
.40-.. 40 16/25 550:500 750:650 2000:1200 1250:1150
2|.50-31.5 50 31.5 350:300 450:400 1200:1150 750:700
.50-40 50 40 350:300 450:400 1200:1150 750:700
.65-63 65 63 - - - 450:400 700:650
.80-100 80 100 - - - 250:225 450:400
.100-160 100 160 - - - 160:125 300:250
.125-250 125 250 - - - 125:90 190:160
.150-400 150 400 - - - 80:60 125:100
2|.50-40K 50 36 - 2500:1250 2500:1250
2|.65-63K 65 63 - - - - 2500:1250
2|.80-100K 80 100 - - - - 2500:1250
2|.100-150K 100 150 - - - - 2500:1250
2|.125-220K 125 220 - - - - 2500:1250
2|.150-315K 150 315 - - - - 2500:1250
2|.200-450K 200 450 - - - - 1200:800
2|.250-630K 250 630 - - - - 1200:800`),
  ...gamme({ gamme: 'VXF63', forme: 'bride', racc: 'bride', page: 134, pn: 40, t: [-25, 220], voies: 3, cols: ['SKD', 'SKB', 'SKC'], note: 'Pression maxi imprimée en mélange ; en répartition, 200 kPa jusqu’au DN 80, puis 150, 100 et 70 kPa.' }, `
VXF63.15-.. 15 1.6/2.5/4 -:2000 -:2000
VXF63.20-6.3 20 6.3 -:2000 -:2000
VXF63.25-.. 25 6.3/10 -:2000 -:2000
VXF63.32-16 32 16 -:1100 -:2000
VXF63.40-.. 40 16/25 -:650 -:2000
VXF63.50-31.5 50 31.5 -:400 -:1150
VXF63.65-50 65 50 - - -:650
VXF63.80-80 80 80 - - -:400
VXF63.100-125 100 125 - - -:250
VXF63.125-200 125 200 - - -:160
VXF63.150-315 150 315 - - -:100`),
  ...gamme({ gamme: 'VVF63', forme: 'bride', racc: 'bride', page: 133, pn: 40, t: [-25, 220], voies: 2, cols: P5 }, `
VVF63.15-.. 15 0.2/0.32/0.5/0.8/1.25/2/3.2 - 4000:2000 4000:2000
VVF63.20-6.3 20 5 - 3500:2000 4000:2000
VVF63.25-.. 25 5/8 - 2100:2000 4000:2000
VVF63.32-16 32 15 - 1200:1100 3200:2000
VVF63.40-.. 40 12.5/20 - 750:650 2000:1800
VVF63.50-31.5 50 31.5 - 450:400 1200:1150
VVF63.65-50 65 50 - - - - 700:650
VVF63.80-80 80 80 - - - - 450:400
VVF63.100-125 100 125 - - - - 300:250
VVF63.125-200 125 200 - - - - 175:160
VVF63.150-315 150 315 - - - - 125:100
VVF63.50-40K 50 36 - 4000:1500 4000:2000
VVF63.65-63K 65 63 - - - - 4000:2000
VVF63.80-100K 80 100 - - - - 4000:2000
VVF63.100-150K 100 150 - - - - 4000:2000
VVF63.125-220K 125 220 - - - - 4000:2000
VVF63.150-315K 150 315 - - - - 4000:2000`),
  // p. 134 : secteur
  ...gamme({ gamme: 'VBF21', forme: 'secteur', racc: 'bride', page: 134, pn: 6, t: [1, 120], voies: 3, cols: ['SAL10'], montage: 'melange', note: 'Kit de montage du servomoteur compris dans le calcul.' }, `
VBF21.40 40 25 -:30
VBF21.50 50 40 -:30
VBF21.65 65 63 -:30
VBF21.80 80 100 -:30
VBF21.100 100 160 -:30
VBF21.125 125 550 -:30
VBF21.150 150 820 -:30`),
  // p. 129 : petites vannes
  ...gamme({ gamme: 'VXP45', forme: 'petite', racc: 'G', G: G_PETIT, page: 129, pn: 16, t: [1, 110], voies: 3, cols: ['SSBH', 'SSB1'], montage: 'melange' }, `
VXP45.10-.. 10 0.25/0.4/0.63/1/1.6 -:400 -:400
VXP45.15-2.5 15 2.5 -:350 -:350
VXP45.20-4 20 4 -:350 -:350
VXP45.25-6.3 25 6.3 -:300 -:300`),
  ...gamme({ gamme: 'VMP45', forme: 'petite', racc: 'G', G: G_PETIT, page: 129, pn: 16, t: [1, 110], voies: 3, cols: ['SSBH', 'SSB1'], montage: 'melange', note: 'Vanne 3 voies avec té de bipasse intégré (4 raccords).' }, `
VMP45.10-.. 10 0.25/0.4/0.63/1/1.6 -:400 -:400
VMP45.15-2.5 15 2.5 -:350 -:350
VMP45.20-4 20 4 -:350 -:350`),
  ...gamme({ gamme: 'VVP45', forme: 'petite', racc: 'G', G: G_PETIT, page: 129, pn: 16, t: [1, 110], voies: 2, cols: ['SSBH', 'SSB1'] }, `
VVP45.10-.. 10 0.25/0.4/0.63/1/1.6 725:400 725:400
VVP45.15-2.5 15 2.5 350:350 350:350
VVP45.20-4 20 4 350:350 350:350
VVP45.25-6.3 25 6.3 300:300 300:300`),
  ...gamme({ gamme: 'VXP47', forme: 'petite', racc: 'G', G: G_PETIT, page: 129, pn: 16, t: [1, 110], voies: 3, cols: ['STP', 'SFP', 'SSP'], montage: 'melange' }, `
VXP47.10-.. 10 0.25/0.4 -:400 -:400 -:400
VXP47.10-.. 10 0.63/1 -:250 -:400 -:400
VXP47.10-1.6 10 1.6 -:150 -:300 -:300
VXP47.15-2.5 15 2.5 -:150 -:300 -:300
VXP47.20-4 20 4 -:100 -:175 -:175`),
  ...gamme({ gamme: 'VMP47', forme: 'petite', racc: 'G', G: G_PETIT, page: 129, pn: 16, t: [1, 110], voies: 3, cols: ['STP', 'SFP', 'SSP'], montage: 'melange', note: 'Vanne 3 voies avec té de bipasse intégré (4 raccords).' }, `
VMP47.10-.. 10 0.25/0.4 -:400 -:400 -:400
VMP47.10-.. 10 0.63/1 -:250 -:400 -:400
VMP47.10-1.6 10 1.6 -:150 -:300 -:300
VMP47.15-2.5 15 2.5 -:150 -:300 -:300`),
  ...gamme({ gamme: 'VVP47', forme: 'petite', racc: 'G', G: G_PETIT, page: 129, pn: 16, t: [1, 110], voies: 2, cols: ['STP', 'SFP', 'SSP'] }, `
VVP47.10-.. 10 0.25/0.4 700:400 1000:400 1000:400
VVP47.10-.. 10 0.63/1 250:250 500:400 500:400
VVP47.10-1.6 10 1.6 150:150 300:300 300:300
VVP47.15-2.5 15 2.5 150:150 300:300 300:300
VVP47.20-4 20 4 100:100 175:175 175:175`),
  // p. 130 : zones tout ou rien
  ...gamme({ gamme: 'VXI46', forme: 'terminale', racc: 'Rp', page: 130, pn: 16, t: [1, 110], voies: 3, cols: ['SFA', 'STA'], tor: true, montage: 'repartition', note: 'Montage en répartition exclusivement. Bipasse à 70 % du kvs, fuite de 2 à 5 %.' }, `
VXI46.15/2 15 2 -:300 -:200
VXI46.20/2 20 3.5 -:300 -:200
VXI46.25/2 25 5 -:250 -:150`),
  ...gamme({ gamme: 'VVI46', forme: 'terminale', racc: 'Rp', page: 130, pn: 16, t: [1, 110], voies: 2, cols: ['SFA', 'STA'], tor: true }, `
VVI46.15/2 15 2 300:300 200:200
VVI46.20/2 20 3.5 300:300 200:200
VVI46.25/2 25 5 250:250 150:150`),
  // p. 135 : boisseau sphérique
  ...gamme({ gamme: 'VAG60', forme: 'sphereG', racc: 'G', page: 135, pn: 40, t: [5, 120], voies: 2, cols: SPHERE_COLS, tor: true }, sphere('VAG60', [9, 17, 22, 35, 68, 96])),
  ...gamme({ gamme: 'VAI60', forme: 'sphereRp', racc: 'Rp', page: 135, pn: 40, t: [5, 120], voies: 2, cols: SPHERE_COLS, tor: true }, sphere('VAI60', [15, 22, 22, 35, 68, 96])),
  ...gamme({ gamme: 'VBG60 L', forme: 'sphereG', racc: 'G', page: 135, pn: 40, t: [5, 120], voies: 3, cols: SPHERE_COLS, tor: true, note: 'Perçage en L : inversion entre deux voies.' }, sphere('VBG60', [5, 8, 9, 13, 25, 37], 'L')),
  ...gamme({ gamme: 'VBG60 T', forme: 'sphereG', racc: 'G', page: 135, pn: 40, t: [5, 120], voies: 3, cols: SPHERE_COLS, tor: true, note: 'Perçage en T.' }, sphere('VBG60', [8, 13, 13, 25, 49, 73], 'T')),
  ...gamme({ gamme: 'VBI60 L', forme: 'sphereRp', racc: 'Rp', page: 135, pn: 40, t: [5, 120], voies: 3, cols: SPHERE_COLS, tor: true, note: 'Perçage en L : inversion entre deux voies.' }, sphere('VBI60', [5, 9, 9, 13, 25, 37], 'L')),
  ...gamme({ gamme: 'VBI60 T', forme: 'sphereRp', racc: 'Rp', page: 135, pn: 40, t: [5, 120], voies: 3, cols: SPHERE_COLS, tor: true, note: 'Perçage en T.' }, sphere('VBI60', [12, 16, 16, 25, 49, 73], 'T')),
  // p. 137 et 138 : papillon
  ...gamme({ gamme: 'VFW41..U', forme: 'papillon', racc: 'papillon', page: 137, pn: 16, t: [-20, 120], voies: 2, cols: ['SAL10F'], tor: true, note: 'Vitesse maxi 1,5 à 4 m/s selon le DN et le servomoteur.' }, `
VFW41.40U 40 40 500:500
VFW41.50U 50 100 500:500
VFW41.65U 65 155 500:500
VFW41.80U 80 260 500:500
VFW41.100U 100 520 500:500
VFW41.125U 125 820 300:300
VFW41.150U 150 1600 250:250
VFW41.200U 200 4000 125:125`),
  ...gamme({ gamme: 'VFW41', forme: 'papillon', racc: 'papillon', page: 137, pn: 16, t: [-20, 120], voies: 2, cols: COLS_PAP, tor: true, note: 'Vitesse maxi 4,5 m/s.' }, papillons('VFW41')),
  ...gamme({ gamme: 'VFL41', forme: 'papillonLug', racc: 'papillonLug', page: 137, pn: 16, t: [-20, 120], voies: 2, cols: COLS_PAP, tor: true, note: 'Oreilles taraudées. Vitesse maxi 4,5 m/s.' }, papillons('VFL41')),
  belimo('D650N+SR230A-5', 50, 90, '230'), belimo('D665N+SR230A-5', 65, 180, '230'), belimo('D680N+GR230A-5', 80, 300, '230'), belimo('D6100N+DR230A-5', 100, 580, '230'), belimo('D6125N+DR230A-7', 125, 820, '230'),
  belimo('D650N+SR24A-5', 50, 90, '24'), belimo('D665N+SR24A-5', 65, 180, '24'), belimo('D680N+GR24A-5', 80, 300, '24'), belimo('D6125N+DR24A-7', 125, 820, '24'), belimo('D6150N+PRCA-S2-T', 150, 1600, '230/24'),
  // p. 128 : vannes combinées
  ...picv('Rp', RP, `
VPI46.15L0.2 15 30 200 16
VPI46.15L0.6 15 100 575 19
VPI46.20F1.4 20 220 1330 22
VPI46.25F1.8 25 250 1800 40
VPI46.32F4 32 550 4001 28
VPI46.40F9.5 40 1370 9500 25
VPI46.50F12 50 1400 11500 36`),
  ...picv('G', { 10: 'G ½', 15: 'G ¾', 20: 'G 1', 25: 'G 1¼', 32: 'G 1½' }, `
VPP46.10L0.2 10 30 200 16
VPP46.10L0.4 10 65 370 18
VPP46.15L0.2 15 30 200 16
VPP46.15L0.6 15 100 575 19
VPP46.20F1.4 20 220 1330 22
VPP46.25F1.8 25 250 1800 40
VPP46.32F4 32 550 4001 28`),
  ...(['D', 'E', 'U'] as const).flatMap((f) => [1, 2].flatMap((n) => [10, 15, 20].map((dn): Vanne => ({
    id: `VP${f}${n}${dn}A-135`, ref: `VP${f}${n}${dn}A-135`, marque: 'Siemens', gamme: `VP${f}`, forme: 'radiateur', voies: 2, dn, racc: 'radiateur', filetage: RP[dn].replace('Rp', 'Rp/R'), pn: 10, tmin: 2, tmax: 95, kvs: 0,
    vmin: 25, vmax: 135, dpmin: 10, tor: false, montage: '', page: 128, aPreciser: true,
    note: `Corps ${f === 'D' ? 'droit' : f === 'E' ? 'équerre' : 'équerre inversée'}, norme ${n === 1 ? 'DIN' : 'NF'}. Le catalogue imprime « VP..${n}${dn}A-135 » : forme à confirmer.`,
    moteurs: (['STA', 'SSA', 'RTN'] as SerieServo[]).map((s) => ({ serie: s, dps: 60, dpmax: 60 })),
  })))),
  // p. 136 : commande magnétique
  ...gamme({ gamme: 'MXG461', forme: 'magFonte', racc: 'G', page: 136, pn: 16, t: [1, 130], voies: 3, cols: [], montage: 'melange', note: MELANGE_2V, integre: magnetique('tête magnétique', 'AC/DC 24 V', MAG_A) }, 'MXG461.15-.. 15 0.6/1.5/3\nMXG461.20-5.0 20 5\nMXG461.25-8.0 25 8\nMXG461.32-12 32 12\nMXG461.40-20 40 20\nMXG461.50-30 50 30'),
  ...gamme({ gamme: 'MXG461B', forme: 'magBronze', racc: 'G', page: 136, pn: 16, t: [-20, 130], voies: 3, cols: [], montage: 'melange', note: 'Corps bronze, version DVGW.', integre: magnetique('tête magnétique', 'AC/DC 24 V', MAG_B) }, 'MXG461B15-.. 15 0.6/1.5/3\nMXG461B20-5 20 5\nMXG461B25-8 25 8\nMXG461B32-12 32 12\nMXG461B40-20 40 20\nMXG461B50-30 50 30'),
  ...gamme({ gamme: 'MXG461S / 462S', forme: 'magInox', racc: 'G', page: 136, pn: 16, t: [1, 130], voies: 3, cols: [], montage: 'melange', note: `Inox au contact du fluide. ${MELANGE_2V}`, integre: magnetique('tête magnétique', 'AC/DC 24 V', MAG_A) }, 'MXG461S15-1.5 15 1.5\nMXG461S20-5.0 20 5\nMXG461S25-8.0 25 8\nMXG461S32-12 32 12\nMXG462S40-20 40 20\nMXG462S40-20 50 30'),
  ...gamme({ gamme: 'MXF461 / M3P', forme: 'magBride', racc: 'bride', page: 136, pn: 16, t: [1, 130], voies: 3, cols: [], montage: 'melange', note: MELANGE_2V, integre: magnetique('tête magnétique', 'AC/DC 24 V', MAG_A) }, 'MXF461.15-.. 15 0.6/1.5/3\nMXF461.20-5.0 20 5\nMXF461.25-8.0 25 8\nMXF461.32-12 32 12\nMXF461.40-20 40 20\nMXF461.50-30 50 30\nMXF461.65-50 65 50\nM3P80FY 80 80\nM3P100FY 100 130'),
  ...gamme({ gamme: 'MVF461H', forme: 'magInoxBride', racc: 'bride', page: 136, pn: 16, t: [1, 180], voies: 2, cols: [], integre: magnetique('tête magnétique', 'AC/DC 24 V', MAG_B) }, 'MVF461H15-.. 15 0.6/1.5/3\nMVF461H20-5 20 5\nMVF461H25-8 25 8\nMVF461H32-12 32 12\nMVF461H40-20 40 20\nMVF461H50-30 50 30'),
];

/** Vannes magnétiques : pression maxi imprimée p. 136, en kPa. */
const DP_MAG: Record<string, (v: Vanne) => number> = {
  MXG461: () => 300, 'MXG461S / 462S': (v) => (v.dn >= 40 ? 600 : 300), 'MXF461 / M3P': (v) => (v.dn === 100 ? 200 : 300), MVF461H: () => 1000,
  MXG461B: (v) => ({ 15: 1000, 20: 800, 25: 700 } as Record<number, number>)[v.dn] ?? 600,
};
export const dpIntegre = (v: Vanne): number | null => DP_MAG[v.gamme]?.(v) ?? null;

// Retouches ponctuelles imprimées au catalogue.
for (const v of VANNES) {
  if (v.id === 'MXG462S40-20 DN50') { v.note = 'Le catalogue imprime deux fois MXG462S40-20 (DN 40 et DN 50) : référence DN 50 à confirmer chez Siemens.'; v.aPreciser = true; }
  if (v.ref.startsWith('MXG462S')) { v.tmin = -20; v.integre = magnetique('tête magnétique', 'AC/DC 24 V', MAG_B); }
  if (v.ref.startsWith('M3P')) { v.tmax = 120; v.integre = magnetique('tête magnétique', 'AC 24 V', '0...10 V, 4...20 mA'); }
  if (/^VVF63\.(20-6\.3|32-16)$/.test(v.ref)) v.note = `Le catalogue imprime un kvs de ${String(v.kvs).replace('.', ',')} pour cette référence.`;
  if (v.ref.endsWith('K') && v.tmin < -5) v.tmin = -5;
}

export const VANNE_PAR_ID = new Map(VANNES.map((v) => [v.id, v]));
export const SERVO_PAR_ID = new Map(SERVOS.map((s) => [s.id, s]));

// ---------- Raccords à vis et kits ----------

/** Raccords à vis p. 131 : lot de 2, lot de 3, côté tube. */
export const RACCORDS: Record<string, { laiton?: [string, string, string]; fonte?: [string, string, string] }> = {
  'G ½': { laiton: ['ALG132', 'ALG133', 'R ⅜ mâle'] },
  'G ¾': { laiton: ['ALG142', 'ALG143', 'R ½ mâle'], fonte: ['ALG122', 'ALG123', 'Rp ⅜'] },
  'G 1': { laiton: ['ALG152B', 'ALG153B', 'Rp ½'], fonte: ['ALG152', 'ALG153', 'Rp ½'] },
  'G 1¼': { laiton: ['ALG202B', 'ALG203B', 'Rp ¾'], fonte: ['ALG202', 'ALG203', 'Rp ¾'] },
  'G 1½': { laiton: ['ALG252B', 'ALG253B', 'Rp 1'], fonte: ['ALG252', 'ALG253', 'Rp 1'] },
  'G 2': { laiton: ['ALG322B', 'ALG323B', 'Rp 1¼'], fonte: ['ALG322', 'ALG323', 'Rp 1¼'] },
  'G 2¼': { laiton: ['ALG402B', 'ALG403B', 'Rp 1½'], fonte: ['ALG402', 'ALG403', 'Rp 1½'] },
  'G 2¾': { laiton: ['ALG502B', 'ALG503B', 'Rp 2'], fonte: ['ALG502', 'ALG503', 'Rp 2'] },
};

// ---------- Régulateurs, thermostats, sondes, registres ----------

export type FormeAppareil =
  | 'rvl' | 'synco' | 'thermostat' | 'thermostatLarge' | 'rev' | 'recepteur' | 'ambiance' | 'applique' | 'plongeur' | 'exterieure' | 'gaine' | 'cable' | 'condensation'
  | 'pression' | 'pressostat' | 'registreRessort' | 'registre' | 'retrofit' | 'contact' | 'servo';
export type GroupeAppareil = 'chauffage' | 'synco' | 'thermostats' | 'ambiance' | 'exterieure' | 'plongeur' | 'applique' | 'gaine' | 'chemisee' | 'pression' | 'registreRessort' | 'registre' | 'retrofit' | 'servosSeuls';
export type Appareil = { id: string; ref: string; code: string; nom: string; marque: 'Siemens' | 'Belimo'; groupe: GroupeAppareil; forme: FormeAppareil; detail: string; page: number; note?: string; aPreciser?: boolean };

export const GROUPES: Record<GroupeAppareil, string> = {
  chauffage: 'Régulateurs RVL', synco: 'Synco 700', thermostats: 'Thermostats', ambiance: 'Sondes d’ambiance', exterieure: 'Sondes extérieures', plongeur: 'Sondes à plongeur', applique: 'Sondes d’applique',
  gaine: 'Sondes de gaine', chemisee: 'Sondes chemisées', pression: 'Pression d’air', registreRessort: 'Registre avec ressort', registre: 'Registre standard', retrofit: 'Retrofit et contacts', servosSeuls: 'Servomoteurs seuls',
};
const a = (ref: string, code: string, nom: string, groupe: GroupeAppareil, forme: FormeAppareil, detail: string, page: number, plus: Partial<Appareil> = {}): Appareil =>
  ({ id: ref, ref, code, nom, marque: 'Siemens', groupe, forme, detail, page, ...plus });

const CODES: Record<string, string> = { QAC22: 'C10907', QAD22: 'C02487', 'QAE2120.010': 'C25432', QAA24: 'C01759' };
const NOM_SONDE: Record<string, [string, FormeAppareil]> = {
  ambiance: ['Sonde d’ambiance', 'ambiance'], gaine: ['Sonde de gaine', 'gaine'], plongeur: ['Sonde à plongeur', 'plongeur'], applique: ['Sonde d’applique', 'applique'], exterieure: ['Sonde extérieure', 'exterieure'], chemisee: ['Sonde chemisée', 'cable'],
};
const registre = (ref: string, tension: string, commande: string, surface: string, groupe: 'registreRessort' | 'registre', aux = false): Appareil =>
  a(ref, '', `Servomoteur de registre ${ref}`, groupe, groupe, `${tension} • ${commande} • volet jusqu’à ${surface} m²${aux ? ' • contact auxiliaire' : ''}${groupe === 'registreRessort' ? ' • retour par ressort' : ''}`, 138, { marque: 'Belimo' });
const TOR = 'tout ou rien';
const P3 = 'tout ou rien, 3 points';
const MOD = '0-10 V / 2-10 V';
const seul = (ref: string, nom: string, detail: string): Appareil => a(ref, '', nom, 'servosSeuls', 'servo', detail, 122);

export const APPAREILS: Appareil[] = [
  a('RVL480', 'C10469', 'Régulateur de chauffage RVL480', 'chauffage', 'rvl', '1 circuit de chauffage • loi d’eau • bus LPB', 123),
  a('RVL481', 'C10470', 'Régulateur de chauffage RVL481', 'chauffage', 'rvl', '1 circuit de chauffage et ECS', 123),
  a('RVL482', 'C10471', 'Régulateur de chauffage RVL482', 'chauffage', 'rvl', '1 circuit de chauffage et eau chaude sanitaire', 123),
  a('RMK770-1', '', 'Régulateur Synco 700 RMK770-1', 'synco', 'synco', 'Production de chaleur, cascade de chaudières • bus Konnex', 124),
  a('RMH760-B', '', 'Régulateur Synco 700 RMH760-B', 'synco', 'synco', 'Distribution : circuits de chauffage, eau chaude sanitaire • bus Konnex', 124),
  a('RMU7x0B-1', '', 'Régulateur Synco 700 RMU7x0B-1', 'synco', 'synco', 'Ventilation, centrale de traitement d’air • bus Konnex', 124, { aPreciser: true, note: 'Référence générique au catalogue : modèle à préciser.' }),
  a('OZW772.xxx', '', 'Serveur web OZW772', 'synco', 'synco', 'Accès à distance de l’installation Synco, portail Synco IC', 124, { aPreciser: true, note: 'Référence générique au catalogue : nombre d’appareils à préciser.' }),
  a('RLD211', '', 'Thermostat d’ambiance programmable RLD211', 'thermostats', 'thermostat', 'Chauffage et refroidissement • piles AA', 121),
  a('RDL211RF.ST', '', 'Thermostat programmable radio RDL211RF.ST', 'thermostats', 'recepteur', 'Chauffage et refroidissement • pack RF', 121),
  a('RDL211/H', '', 'Thermostat programmable horizontal RDL211/H', 'thermostats', 'thermostatLarge', 'Chauffage et refroidissement • piles AA', 121),
  a('REV24RF/SET-XA', 'C28477', 'Régulateur d’ambiance hebdomadaire radio REV24RF', 'thermostats', 'rev', 'Programmation hebdomadaire • liaison RF', 121),
  a('S55770-T275', 'C32380', 'Thermostat d’ambiance LCD RDD100', 'thermostats', 'thermostat', '230 V', 121),
  a('S55770-T276', 'C42208', 'Thermostat d’ambiance LCD RDD100.1', 'thermostats', 'thermostat', 'Piles AAA', 121),
  a('S55770-T279', 'C30995', 'Thermostat d’ambiance programmable RDE100.1', 'thermostats', 'thermostat', 'Piles AAA', 121),
  ...SONDES_P125.map(([g0, ref, detail]) => a(ref, CODES[ref] ?? '', `${NOM_SONDE[g0][0]} ${ref}`, g0 as GroupeAppareil, NOM_SONDE[g0][1], detail, ref in CODES ? 123 : 125)),
  a('QAA32', '', 'Sonde d’ambiance QAA32', 'ambiance', 'ambiance', 'NTC 3 kΩ à 25 °C', 121),
  a('QXA2100', '', 'Détecteur de condensation QXA2100', 'applique', 'condensation', 'Plafonds rafraîchissants', 121),
  a('QAP1030/UFH', '', 'Sonde de sol chemisée QAP1030/UFH', 'chemisee', 'cable', 'NTC 3 kΩ à 25 °C • câble 4 m', 121),
  a('QAH11.1', '', 'Sonde chemisée QAH11.1', 'chemisee', 'cable', 'NTC 3 kΩ à 25 °C • câble 2,5 m', 121),
  ...PRESSION_P126.map(([ref, detail]) => a(ref, '', `${ref.startsWith('QBM81') ? 'Pressostat différentiel' : 'Sonde de pression différentielle'} ${ref}`, 'pression', ref.startsWith('QBM81') ? 'pressostat' : 'pression', detail, 126)),
  registre('LF230', 'AC 230 V', TOR, '0,8', 'registreRessort'), registre('LF230-S', 'AC 230 V', TOR, '0,8', 'registreRessort', true), registre('LF24', TDC, TOR, '0,8', 'registreRessort'), registre('LF24-S', TDC, TOR, '0,8', 'registreRessort', true), registre('LF24-SR', TDC, MOD, '0,8', 'registreRessort'),
  registre('SFA', 'AC 230 V', TOR, '4', 'registreRessort'), registre('SFA-S2', 'AC 230 V', TOR, '4', 'registreRessort', true), registre('SF24A', TDC, TOR, '4', 'registreRessort'), registre('SF24A-S2', TDC, TOR, '4', 'registreRessort', true), registre('SF24A-SR', TDC, MOD, '4', 'registreRessort'),
  ...([['LM', '1'], ['NM', '2'], ['SM', '4']] as const).flatMap(([m, s]) => [registre(`${m}24A`, TDC, P3, s, 'registre'), registre(`${m}24A-S`, TDC, P3, s, 'registre', true), registre(`${m}24A-SR`, TDC, MOD, s, 'registre')]),
  registre('GM24A', TDC, TOR, '8', 'registre'), registre('GM24A-SR', TDC, MOD, '8', 'registre'),
  a('NV24A-MP-RE', '', 'Servomoteur paramétrable retrofit NV24A-MP-RE', 'retrofit', 'retrofit', `${TDC} • modulant • raccordement parallèle`, 138, { marque: 'Belimo' }),
  a('NV230A-RE', '', 'Servomoteur standard retrofit NV230A-RE', 'retrofit', 'retrofit', 'AC 230 V • tout ou rien, 3 points • raccordement parallèle', 138, { marque: 'Belimo' }),
  a('S1A', '', 'Contact auxiliaire S1A', 'retrofit', 'contact', 'Adaptable', 138, { marque: 'Belimo' }), a('S2A', '', 'Contacts auxiliaires S2A', 'retrofit', 'contact', 'Adaptable', 138, { marque: 'Belimo' }),
  ...(['230 V', '24 V'] as const).flatMap((t) => {
    const n = t === '230 V';
    return [
      seul(n ? 'STA321' : 'STA121', 'Servomoteur électrothermique NF', `Vannes de radiateur • ${t} • 2 points`), seul(n ? 'STP321' : 'STP121', 'Servomoteur électrothermique NO', `Vannes de radiateur • ${t} • 2 points`),
      seul(n ? 'SFA21/18' : 'SFA71/18', 'Servomoteur de vanne de zone', `${t} • 2 points`), seul(n ? 'GQD321.9A' : 'GQD121.9A', 'Servomoteur rotatif à ressort', `Vannes à boisseau sphérique • ${t} • 2 points • 2 Nm • 30/15 s`),
      seul(n ? 'GDB341.9E' : 'GDB141.9E', 'Servomoteur rotatif', `Vannes à boisseau sphérique • ${t} • 2 ou 3 points • 5 Nm • 150 s`),
      ...['SSB', 'SSC', 'SSD', 'SSF'].map((x) => seul(`${x}${n ? '331' : '131'}.09`, 'Servomoteur de vanne à soupape', `${t} • 3 points`)),
      seul(n ? 'SSA331' : 'SSA131', 'Servomoteur pour PICV et vannes de radiateur', `${t} • 3 points`),
    ];
  }),
].map((x) => (x.groupe === 'servosSeuls' ? { ...x, id: `p122:${x.ref}` } : x));

export const APPAREIL_PAR_ID = new Map(APPAREILS.map((x) => [x.id, x]));
