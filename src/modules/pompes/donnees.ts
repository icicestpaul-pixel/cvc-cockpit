/**
 * Circulateurs, relevage et surpression : modèles du Catalogue Chauffage Collectif 2026-2027 (p. 140 à 182).
 * Codes « Code article » = codes Cosmac. Une chaîne vide = aucun code imprimé au catalogue : à compléter.
 * Débits et hauteurs maxi : fiches produit Wilo et livret technique Grundfos MAGNA3 (voir `fiab` sur chaque modèle).
 */

export type Marque = 'Wilo' | 'Grundfos';
export type Usage = 'chauffage' | 'domestique' | 'ecs' | 'solaire' | 'relevage' | 'surpression' | 'maintien';
export type Tension = 'mono' | 'tri';
export type Point = [number, number];

/**
 * Fiabilité de la courbe :
 * - catalogue : relevée sur un graphique imprimé du catalogue ;
 * - constructeur : débit et hauteur maxi publiés par le fabricant, forme interpolée ;
 * - estimee : calculée d'après la taille, la puissance ou un modèle voisin.
 */
export type Fiabilite = 'catalogue' | 'constructeur' | 'estimee';

/** H(Q) = h × (1 − (Q / q)^k), tracée jusqu'à fin × q ; ou points relevés. */
export type Courbe = { q: number; h: number; k: number; fin: number } | { pts: Point[] };

/** Silhouette utilisée par la vue 3D. */
export type Forme =
  | 'stratos' | 'yonos' | 'pico' | 'starz' | 'nova' | 'topz' | 'ipz' | 'giga' | 'gigas' | 'dpl'
  | 'magna1' | 'magna3' | 'alpha' | 'solar' | 'comfort' | 'up' | 'tp' | 'tpe'
  | 'atmosn' | 'atmosb' | 'atmosi' | 'nb' | 'nbe' | 'nk'
  | 'tm' | 'vc' | 'mini3' | 'uni' | 'padus' | 'pro' | 'cc' | 'kp' | 'ap' | 'apb'
  | 'isar' | 'weh' | 'wev';

export type Pompe = {
  id: string;
  marque: Marque;
  gamme: string;
  nom: string;
  ref: string;
  code: string;
  usage: Usage;
  double: boolean;
  /** « G 1½ », « DN 40 »… */
  racc: string;
  dn: number;
  bride: boolean;
  /** mm, 0 si sans objet. */
  entraxe: number;
  pn: string;
  tension: Tension;
  courbe: Courbe;
  fiab: Fiabilite;
  page: number;
  forme: Forme;
  acs?: boolean;
  inox?: boolean;
  /** Passage libre en mm (relevage). */
  passage?: number;
  flotteur?: boolean;
  /** Nombre de pompes du groupe (surpression, maintien de pression). */
  nbPompes?: number;
  consult?: boolean;
  alerte?: string;
};

export const POMPES: Pompe[] = [];

type Base = Omit<Pompe, 'id'>;
const ajouter = (p: Base): void => {
  POMPES.push({ ...p, id: p.ref ? `${p.marque[0]}-${p.ref}` : `${p.marque[0]}-${p.nom.toLowerCase().replace(/[^a-z0-9]+/g, '-')}` });
};
const K = (q: number, h: number, k = 1.5, fin = 0.97): Courbe => ({ q, h, k, fin });
const lignes = (t: string): string[][] => t.trim().split('\n').map((l) => l.trim().split('|').map((c) => c.trim()));

const FILETAGES: Record<number, string> = { 15: 'G 1', 20: 'G 1¼', 25: 'G 1½', 30: 'G 2', 32: 'G 2' };

// ---------- Wilo Stratos MAXO (p. 140) et Stratos MAXO-D (p. 143) ----------

/** Débit maxi (m³/h) et hauteur maxi (m) des fiches produit Wilo, versions PN 16. */
const Q_STRATOS: Record<string, Point> = {
  '25-4': [8.1, 4.2], '25-6': [9.7, 6.2], '25-8': [10, 8.5], '25-10': [12.2, 10.2], '25-12': [12.4, 12.4],
  '30-4': [8.1, 4.2], '30-6': [9.8, 6.1], '30-8': [10, 8.5], '30-10': [12.2, 10.2], '30-12': [12.3, 12.4], '30-14': [12.3, 14.2],
  '32-8': [13.2, 8.4], '32-10': [15.9, 10.5], '32-12': [17.1, 12.5], '32-16': [21, 16.2],
  '40-4': [16, 4.5], '40-8': [22.3, 9.4], '40-10': [15.7, 10.6], '40-12': [27.6, 14], '40-16': [30.2, 16.3],
  '50-6': [22.7, 6.6], '50-8': [26.8, 9.7], '50-9': [34.7, 10.7], '50-10': [16.8, 10.6], '50-12': [35.3, 13.1],
  '50-14': [48.2, 15.8], '50-16': [54, 16],
  '65-6': [37.9, 6.7], '65-9': [42.1, 12.1], '65-12': [48.3, 14.1], '65-16': [54.8, 16.1],
  '80-6': [62.3, 8.3], '80-12': [68.6, 14], '80-16': [75.9, 16],
  '100-6': [64.5, 8.4], '100-12': [69, 14],
};

// taille | entraxe | réf. PN 10 | code PN 10 | réf. PN 16 | code PN 16
const STRATOS = `
25-4|180|2217892|CCCE3H|2186255|C64472
25-6|180|2217893|CCCE3I|2186256|C64473
25-8|180|2217894|CCCE3J|2186257|C64474
25-10|180|2217895|CCCE3K|2186258|C64475
25-12|180|2217896|CCCE3L|2186259|C64476
30-4|180|2217897|CCCE3M|2186260|C64478
30-6|180|2217898|CCCE3N|2186261|C64479
30-8|180|2217899|CCCE3O|2186262|C64480
30-10|180|2217900|C6405A|2186263|C64481
30-12|180|2217901|CCCE3P|2186264|C64482
30-14|180|2217902|CCCE3Q|2186265|C64483
32-8|220|2217945|CCCE3S|2186266|C64484
32-10|220|2217946|CCCE3T|2186267|C64485
32-12|220|2217947|CCCE3U|2186268|C64486
32-16|220|2217948|CCCE3V|2186269|C64487
40-4|220|2217949|CCCE3W|2186270|C64488
40-8|220|2217950|CCCE3X|2186271|C64489
40-10|220|2222240||2225910|
40-12|250|2217951||2186272|
40-16|250|2217952||2186273|
50-6|240|2217953||2186274|
50-8|240|2217954||2186275|
50-9|280|2217955||2186276|
50-10|240|2222245||2225911|
50-12|280|2217956||2186277|
50-14|340|2217957||2186278|
50-16|340|2217958||2186279|
65-6|280|2217959||2186280|
65-9|280|2217960||2186281|
65-12|340|2217961||2186282|
65-16|340|2217962||2186283|
80-6|360|2217964||2186284|
80-12|360|2217966||2186285|
80-16|360|2217968||2186286|
100-6|360|2217970||2186287|
100-12|360|2217972||2186288|`;

const STRATOS_D = `
30-6|180|2217903||2186289|
30-10|180|2217904||2186290|
32-8|220|2217973||2186291|
32-12|220|2217974||2186292|
40-8|220|2217975||2186293|
40-12|250|2217976||2186294|
40-16|250|2217977||2186295|
50-6|240|2217978||2186296|
50-8|240|2217979||2186297|
50-9|280|2217980||2186298|
50-12|280|2217981||2186299|
50-16|340|2217982||2186300|
65-6|280|2217983||2186301|
65-12|340|2217984||2186302|
65-16|340|2217985||2186303|
80-6|360|2217987||2186304|
80-12|360|2217989||2186305|
80-16|360|2217991||2186306|`;

// Stratos MAXO-Z, eau chaude sanitaire (p. 161)
const STRATOS_Z = `
25-6|180|2164666|C64112|2186307|
25-8|180|2164667||2186308|
25-12|180|2164668|C64114|2186309|
30-6|180|2164669||2186310|
30-8|180|2164670||2186311|
30-12|180|2164671|C64120|2186312|
32-8|220|2164672||2186313|
32-12|220|2164673||2186314|
40-8|220|2164674||2186315|
40-12|250|2164675||2186316|
50-9|280|2164676||2186317|
65-12|340|2164677||2186318|`;

const stratos = (table: string, suffixe: '' | '-D' | '-Z', page: number): void => {
  for (const [t, l0, r10, c10, r16, c16] of lignes(table)) {
    const [d, h] = t.split('-').map(Number);
    const [q, hm] = Q_STRATOS[t];
    const bride = d >= 32;
    const pnBas = d >= 80 || !bride ? '10' : '6/10';
    ([[r10, c10, pnBas], [r16, c16, '16']] as const).forEach(([ref, code, pn]) =>
      ajouter({
        marque: 'Wilo', gamme: `Stratos MAXO${suffixe}`, nom: `Stratos MAXO${suffixe} ${d}/0,5-${h} PN ${pn}${pn !== '16' && suffixe !== '-Z' ? '-R7' : ''}`,
        ref, code, usage: suffixe === '-Z' ? 'ecs' : 'chauffage', double: suffixe === '-D',
        racc: bride ? `DN ${d}` : FILETAGES[d], dn: d, bride, entraxe: Number(l0), pn, tension: 'mono',
        courbe: K(q, hm), fiab: suffixe ? 'estimee' : 'constructeur', page, forme: 'stratos',
        acs: suffixe === '-Z' || undefined, inox: suffixe === '-Z' || undefined,
      }),
    );
  }
};
stratos(STRATOS, '', 140);
stratos(STRATOS_D, '-D', 143);
stratos(STRATOS_Z, '-Z', 161);

// ---------- Wilo Yonos MAXO (p. 142), Yonos MAXO-D (p. 141) ----------

const Q_YONOS: Record<string, Point> = {
  '25-7': [8.1, 7.5], '25-10': [9.5, 10.9], '25-12': [11.8, 12.1], '30-7': [8.1, 7.5], '30-10': [9.5, 10.9], '30-12': [11.8, 12.1],
  '32-7': [9, 7.5], '32-10': [10.6, 10.8], '32-11': [16.5, 9.7], '40-4': [12.6, 5.5], '40-8': [18.1, 8.5], '40-12': [24.8, 12.6], '40-16': [27.6, 17.6],
  '50-8': [18.3, 8.5], '50-9': [29, 10.3], '50-12': [31.2, 12.9], '50-16': [47.8, 16.6], '65-9': [32.2, 10], '65-12': [46.3, 11.7], '65-16': [57.3, 17.2],
  '80-6': [50.8, 7.1], '80-12': [63.3, 13.6], '100-12': [63.3, 13.6],
};
const yonos = (table: string, d2: boolean, page: number): void => {
  for (const [t, l0, ref, code] of lignes(table)) {
    const [d, h] = t.split('-').map(Number);
    const [q, hm] = Q_YONOS[t];
    const bride = d >= 32;
    const pn = d >= 80 || !bride ? '10' : '6/10';
    ajouter({
      marque: 'Wilo', gamme: d2 ? 'Yonos MAXO-D' : 'Yonos MAXO', nom: `Yonos MAXO${d2 ? '-D' : ''} ${d}/0,5-${h} PN ${pn}`, ref, code, usage: 'chauffage', double: d2,
      racc: bride ? `DN ${d}` : FILETAGES[d], dn: d, bride, entraxe: Number(l0), pn, tension: 'mono', courbe: K(q, hm),
      fiab: d2 ? 'estimee' : 'constructeur', page, forme: 'yonos',
    });
  }
};
yonos(`
25-7|180|2120639|C54226
25-10|180|2120640|C54227
25-12|180|2120641|C54228
30-7|180|2120642|C54229
30-10|180|2120643|C54230
30-12|180|2120644|C54231
32-10|220|2210113|C58980
32-11|220|2210114|C57864
40-4|220|2120645|C54232
40-8|220|2120646|C54233
40-12|250|2120647|C54234
40-16|250|2120648|C54235
50-8|240|2120649|C54236
50-9|280|2120650|C54237
50-12|280|2120651|C54238
50-16|340|2120652|C54239
65-9|280|2120653|C54240
65-12|340|2120654|C54241
65-16|340|2120655|C54242
80-6|360|2120657|C54243
80-12|360|2120659|C54244
100-12|360|2120661|C54245`, false, 142);
yonos(`
32-7|220|2160585|C53898
32-11|220|2120663|C54246
40-8|220|2120664|C54247
40-12|250|2120665|C54248
40-16|250|2120666|C54249
50-9|280|2120667|C54250
50-12|280|2120668|C54251
50-16|340|2120669|C54252
65-12|340|2120670|C54253
65-16|340|2120671|C54254
80-6|360|2163261|C55038
80-12|360|2120673|C54255`, true, 141);

// ---------- Wilo domestique : Yonos PICO, PICO-D, Varios PICO-STG, Poly (p. 142 et 150) ----------

// gamme | désignation | DN | entraxe | réf. | code | Qmax | Hmax | fiabilité (c = constructeur)
for (const [gamme, t, , l0, ref, code, q, h, f] of lignes(`
Yonos PICO|15/1-4|15|130|4215511|C54411|2.7|4.3|e
Yonos PICO|15/1-6|15|130|4215512|C54412|3.6|6|e
Yonos PICO|25/1-4|25|180|4215513|C54406|2.7|4.3|c
Yonos PICO|25/1-4-130|25|130|4215514|C54399|2.7|4.3|e
Yonos PICO|25/1-6|25|180|4215515|C54407|3.6|6|c
Yonos PICO|25/1-6-130|25|130|4215516|C54400|3.6|6|e
Yonos PICO|25/1-8|25|180|4215517|C54681|4.4|7.6|c
Yonos PICO|25/1-8-130|25|130|4215518|C54684|4.4|7.6|e
Yonos PICO|25/6-F-120|25|120|4230947|C04547|3.6|6|e
Yonos PICO|30/1-4|30|180|4215519|C04409|2.7|4.3|e
Yonos PICO|30/1-6|30|180|4215520|C04410|3.6|6|e
Yonos PICO|30/1-8|30|180|4215521|C04685|4.4|7.6|e
Yonos PICO-D|30/1-6|30|180|4230948|C13846|3.5|5.7|c
Yonos PICO-D|30/1-8|30|180|4230949|C01411|4.4|7.1|c
Varios PICO-STG|15/1-7|15|130|4215540|C03579|3.6|7|e
Varios PICO-STG|15/1-8|15|130|4232742|C06493|4.4|7.6|e
Varios PICO-STG|15/1-13|15|130|4232746||3.3|13|e
Varios PICO-STG|15/1-13-180|15|180|4232747||3.3|13|e
Varios PICO-STG|25/1-7|25|180|4215542|C17668|3.6|7|e
Varios PICO-STG|25/1-7-130|25|130|4215541|C06453|3.6|7|e
Varios PICO-STG|25/1-8|25|180|4232743|C06494|4.4|7.6|e
Varios PICO-STG|25/1-8-130|25|130|4232744||4.4|7.6|e
Varios PICO-STG|30/1-8|30|180|4232745|C06495|4.4|7.6|e
Poly Yonos PICO|25/1-6|26|130|4230952|C57143|3.6|6|e`)) {
  const d = Number(t.split('/')[0]);
  ajouter({
    marque: 'Wilo', gamme, nom: `${gamme} ${t}`, ref, code, usage: gamme === 'Yonos PICO-D' ? 'chauffage' : 'domestique', double: gamme === 'Yonos PICO-D',
    racc: gamme === 'Poly Yonos PICO' ? 'DN 25 (bride d’adaptation)' : FILETAGES[d], dn: d, bride: false, entraxe: Number(l0), pn: '10', tension: 'mono',
    courbe: K(Number(q), Number(h), 1.4), fiab: f === 'c' ? 'constructeur' : 'estimee', page: gamme === 'Yonos PICO-D' ? 142 : 150, forme: 'pico',
  });
}

// ---------- Wilo eau chaude sanitaire (p. 151 à 153) ----------

// gamme | nom | racc | dn | entraxe | pn | tension | réf. | code | Q | H | forme | page | bride | double | inox
for (const [gamme, nom, racc, dn, l0, pn, ten, ref, code, q, h, forme, page, br, dbl, inox] of lignes(`
Star-Z NOVA|Star-Z NOVA|Rp ½|15|84|10|m|4132760||0.4|1|nova|151|||
Star-Z NOVA|Star-Z NOVA A|G 1|15|138|10|m|4132761||0.4|1|nova|151|||
Star-Z NOVA|Star-Z NOVA T|G 1|15|138|10|m|4222650|C54493|0.4|1|nova|151|||
Star-Z|Star-Z 20/1|G 1|15|140|10|m|4028111||1.6|1.2|starz|151|||
Star-Z|Star-Z 20/1 (15-130)|G 1|15|130|10|m|4232172||1.6|1.2|starz|151|||
Star-Z|Star-Z 20/1-3 (15-130)|G 1|15|130|10|m|4232178|C05649|1.6|1.2|starz|151|||
Star-Z|Star-Z 20/2-3 (15-130)|G 1|15|130|10|m|4232196|C06457|2.4|2.2|starz|151|||
Star-Z|Star-Z 20/4-3|G 1¼|20|150|10|m|4081193||3.2|4|starz|151|||
Star-Z|Star-Z 20/5-3|G 1¼|20|150|10|m|4081198|C54495|4|5|starz|151|||
Star-Z|Star-Z 20/5-3 (158)|G 1¼|20|158|10|m|4232265|C56866|4|5|starz|151|||
Star-Z|Star-Z 20/7-3|G 1¼|20|150|10|m|4081203||5.5|6.5|starz|151|||
Star-Z|Star-Z 25/2 EM|G 1½|25|180|10|m|4029062|C16334|2.8|2.2|starz|151|||
Star-Z|Star-Z 25/6-3|G 1½|25|180|10|m|4047573|C09675|4.8|6|starz|151|||
Star-ZD|Star-ZD 25/6|G 1½|25|180|10|m|4111288|C54494|4.5|6|starz|152||D|
TOP-Z|TOP-Z 20/4 (1~230 V, PN 10, Inox)|G 1¼|20|150|10|m|2045519||5|4|topz|152|||I
TOP-Z|TOP-Z 20/4 (3~400 V, PN 10, Inox)|G 1¼|20|150|10|t|2045520||5|4|topz|152|||I
TOP-Z|TOP-Z 25/6 (1~230 V, PN 10, Inox)|G 1½|25|180|10|m|2045521||7|6|topz|152|||I
TOP-Z|TOP-Z 25/6 (3~400 V, PN 10, Inox)|G 1½|25|180|10|t|2045522||7|6|topz|152|||I
TOP-Z|TOP-Z 25/10 (1~230 V, PN 10, RG)|G 1½|25|180|10|m|2061964|C20311|9.5|10|topz|152|||
TOP-Z|TOP-Z 25/10 (1~230 V, PN 16, RG)|G 1½|25|180|16|m|2086131||9.5|10|topz|152|||
TOP-Z|TOP-Z 25/10 (3~400 V, PN 10, RG)|G 1½|25|180|10|t|2175509||9.5|10|topz|152|||
TOP-Z|TOP-Z 25/10 (3~400 V, PN 16, RG)|G 1½|25|180|16|t|2175510||9.5|10|topz|152|||
TOP-Z|TOP-Z 30/7 (1~230 V, PN 10, RG)|G 2|30|180|10|m|2048340|C16329|7.1|7|topz|152|||
TOP-Z|TOP-Z 30/7 (3~400 V, PN 10, RG)|G 2|30|180|10|t|2048341|C16330|7.1|7|topz|152|||
TOP-Z|TOP-Z 30/10 (1~230 V, PN 10, RG)|G 2|30|180|10|m|2059857|C17352|9.5|10|topz|152|||
TOP-Z|TOP-Z 30/10 (1~230 V, PN 16, RG)|G 2|30|180|16|m|2115863||9.5|10|topz|152|||
TOP-Z|TOP-Z 30/10 (3~400 V, PN 10, RG)|G 2|30|180|10|t|2175512|C27756|9.5|10|topz|152|||
TOP-Z|TOP-Z 30/10 (3~400 V, PN 16, RG)|G 2|30|180|16|t|2175513||9.5|10|topz|152|||
TOP-Z|TOP-Z 40/7 (1~230 V, PN 6/10, RG)|DN 40|40|250|6/10|m|2046637||16|7|topz|153|B||
TOP-Z|TOP-Z 40/7 (1~230 V, PN 16, RG)|DN 40|40|250|16|m|2070569||16|7|topz|153|B||
TOP-Z|TOP-Z 40/7 (3~400 V, PN 6/10, RG)|DN 40|40|250|6/10|t|2175516||16|7|topz|153|B||
TOP-Z|TOP-Z 40/7 (3~400 V, PN 16, RG)|DN 40|40|250|16|t|2175518||16|7|topz|153|B||
TOP-Z|TOP-Z 50/7 (3~400 V, PN 6/10, RG)|DN 50|50|280|6/10|t|2175522||27|7|topz|153|B||
TOP-Z|TOP-Z 50/7 (3~400 V, PN 16, RG)|DN 50|50|280|16|t|2175524||27|7|topz|153|B||
TOP-Z|TOP-Z 65/10 (3~400 V, PN 6/10, RG)|DN 65|65|340|6/10|t|2175528||46|10|topz|153|B||
TOP-Z|TOP-Z 65/10 (3~400 V, PN 16, GG)|DN 65|65|340|16|t|2175529||46|10|topz|153|B||
TOP-Z|TOP-Z 65/10 (3~400 V, PN 16, RG)|DN 65|65|340|16|t|2175530||46|10|topz|153|B||
TOP-Z|TOP-Z 80/10 (3~400 V, PN 10, RG)|DN 80|80|360|10|t|2175534||58|10|topz|153|B||
TOP-Z|TOP-Z 80/10 (3~400 V, PN 16, RG)|DN 80|80|360|16|t|2175536||58|10|topz|153|B||
VeroLine-IP-Z|VeroLine-IP-Z 25/2 DM|G 1½|25|180|10|t|4090292||3|2|ipz|153|||I
VeroLine-IP-Z|VeroLine-IP-Z 25/2 EM|G 1½|25|180|10|m|4090293|C56250|3|2|ipz|153|||I
VeroLine-IP-Z|VeroLine-IP-Z 25/6 DM|G 1½|25|180|10|t|4090294|C56251|5.5|6|ipz|153|||I
VeroLine-IP-Z|VeroLine-IP-Z 25/6 EM|G 1½|25|180|10|m|4090295|C56252|5.5|6|ipz|153|||I`)) {
  ajouter({
    marque: 'Wilo', gamme, nom, ref, code, usage: 'ecs', double: dbl === 'D', racc, dn: Number(dn), bride: br === 'B', entraxe: Number(l0), pn,
    tension: ten === 't' ? 'tri' : 'mono', courbe: K(Number(q), Number(h), 1.5), fiab: forme === 'nova' ? 'constructeur' : 'estimee',
    page: Number(page), forme: forme as Forme, acs: true, inox: inox === 'I' || undefined,
  });
}

// ---------- Pompes à moteur ventilé : estimation d'après la hauteur et la puissance moteur ----------

/** Point nominal déduit de P2 (kW) et de la hauteur maxi : formule recoupée sur TP 40-120/2 et TP 40-180/2. */
const ventile = (h: number, p2: number, hopt: number, rendement: number, fin = 1.35): Courbe => {
  const qopt = (p2 * rendement * 367) / (hopt * h);
  const q = qopt / Math.sqrt(1 - hopt);
  return { q: Math.round(q * 10) / 10, h, k: 2, fin: Math.min(0.95, (fin * qopt) / q) };
};

// Yonos GIGA2.0-I (p. 144-145) et -D (p. 145-146) : DN | entraxe | taille:réf. I:réf. D
for (const [d, l0, liste] of lignes(`
32|260|9/M-0,37:2207029:2207249 12/0,55:2204971:2205855 12/M-0,55:2207028:2207248 15/0,75:2204970:2205854 15/M-0,75:2207027:2207247 19/1,1:2204969:2205853 19/M-1,1:2207026:2207246 24/1,5:2204968:2205852 24/M-1,5:2207025:2207295 32/2,2:2204973:2205857
40|320|6/M-0,37:2207034:2207254 8/0,55:2204977:2205861 8/M-0,55:2207033:2207253 10/0,75:2204976:2205860 10/M-0,75:2207032:2207252 13/1,1:2204975:2205859 13/M-1,1:2207031:2207251 16/1,5:2204974:2205858 16/M-1,5:2207030:2207300 21/2,2:2204983:2205867 26/3,0:2204982:2205866 31/4,0:2204981:2205865
50|340|5/M-0,37:2207039:2207259 6/0,55:2204987:2205871 6/M-0,55:2207038:2207258 8/0,75:2204986:2205870 8/M-0,75:2207037:2207257 10/1,1:2204985:2205869 10/M-1,1:2207036:2207256 13/1,5:2204984:2205868 13/M-1,5:2207035:2207255 17/2,2:2204993:2205877 20/3,0:2204992:2205876 25/4,0:2204991:2205875
65|340|4/M-0,37:2207044:2207264 5/0,55:2204997:2205881 5/M-0,55:2207043:2207263 6/0,75:2204996:2205880 6/M-0,75:2207042:2207262 8/1,1:2204995:2205879 8/M-1,1:2207041:2207261 10/1,5:2204994:2205878 10/M-1,5:2207040:2207260 14/2,2:2205003:2205887 16/3,0:2205002:2205886 20/4,0:2205001:2205885 24/5,5:2205000:2205884 31/7,5:2204999:2205883
80|360|3/M-0,37:2207049:2207269 4/0,55:2205007:2205891 4/M-0,55:2207048:2207268 5/0,75:2205006:2205890 5/M-0,75:2207047:2207267 6/1,1:2205005:2205889 6/M-1,1:2207046:2207266 8/1,5:2205004:2205888 8/M-1,5:2207045:2207265 10/2,2:2205013:2205897 12/3,0:2205012:2205896 15/4,0:2205011:2205895 19/5,5:2205010:2205894 23/7,5:2205009:2205893
100|500|8/2,2:2205023:2205907 9/3,0:2205022:2205906 11/4,0:2205021:2205905 14/5,5:2205020:2205904 18/7,5:2205019:2205903
125|620|7/2,2:2205028:2205912 9/3,0:2205027:2205911 11/4,0:2205026:2205910 14/5,5:2205025:2205909 17/7,5:2205024:2205908`)) {
  for (const dbl of [false, true]) {
    for (const e of liste.split(/\s+/)) {
      const [t, ri, rd] = e.split(':');
      const h = Number(t.split('/')[0]);
      const p2 = Number((t.split(/\/M-|\//)[1] ?? '1').replace(',', '.'));
      ajouter({
        marque: 'Wilo', gamme: dbl ? 'Yonos GIGA2.0-D' : 'Yonos GIGA2.0-I', nom: `Yonos GIGA2.0-${dbl ? 'D' : 'I'} ${d}/1-${t}`, ref: dbl ? rd : ri, code: '',
        usage: 'chauffage', double: dbl, racc: `DN ${d}`, dn: Number(d), bride: true, entraxe: Number(l0), pn: '16',
        tension: t.includes('/M-') ? 'mono' : 'tri', courbe: ventile(h, p2, 0.75, 0.61, 1.3), fiab: 'estimee', page: dbl ? (Number(d) < 50 ? 145 : 146) : Number(d) < 100 ? 144 : 145, forme: 'giga',
      });
    }
  }
}

// VeroTwin-DPL (p. 147) : DN | taille:entraxe:réf.
for (const [d, liste] of lignes(`
32|85-0,37/2:260:2150365 95-0,55/2:260:2150366 105-0,12/4:260:2150372 105-0,75/2:260:2121239 125-1,1/2:260:2121240 135-0,25/4:260:2150373 135-1,1/2:260:2121241 135-1,5/2:260:2155462
40|75-0,12/2:250:2157302 90-0,37/2:250:2089642 115-0,55/2:250:2089643 120-1,5/2:320:2121244 130-0,25/4:320:2089620 130-2,2/2:320:2121245 150-3/2:320:2121246 160-0,37/4:320:2089621 160-4/2:320:2121247 165-4/2:340:2121248 175-5,5/2:340:2121249 195-7,5/2:440:2121250
50|95-0,55/2:280:2152445 105-0,12/4:280:2150374 105-0,75/2:280:2155465 120-1,5/2:340:2121252 130-0,37/4:340:2089623 130-2,2/2:340:2121253 140-3/2:340:2121254 150-4/2:340:2121255 155-4/2:340:2121256 160-0,55/4:340:2089624 165-5,5/2:340:2121257 175-5,5/2:340:2121258 175-7,5/2:340:2121259 185-7,5/2:440:2121260
65|110-0,25/4:340:2133205 110-2,2/2:340:2121262 115-1,5/2:340:2121261 120-0,37/4:340:2133206 120-3/2:340:2121263 130-0,55/4:340:2133207 130-4/2:340:2121264
80|115-2,2/2:360:2121271 120-0,55/4:360:2133208 120-4/2:360:2155463 120-5,5/2:360:2155464 125-0,75/4:360:2121233 140-1,1/4:360:2121234`)) {
  for (const e of liste.split(/\s+/)) {
    const [t, l0, ref] = e.split(':');
    const m = /^(\d+)-([\d,]+)\/(\d)$/.exec(t);
    if (!m) continue;
    const u = (Math.PI * (Number(m[1]) / 1000) * (m[3] === '2' ? 2900 : 1450)) / 60;
    const h = Math.round(((1.05 * u * u) / 19.62) * 10) / 10;
    ajouter({
      marque: 'Wilo', gamme: 'VeroTwin-DPL', nom: `VeroTwin-DPL ${d}/${t}`, ref, code: '', usage: 'chauffage', double: true, racc: `DN ${d}`, dn: Number(d), bride: true,
      entraxe: Number(l0), pn: '10', tension: 'tri', courbe: ventile(h, Number(m[2].replace(',', '.')), 0.75, 0.52), fiab: 'estimee', page: 147, forme: 'dpl',
    });
  }
}

// ---------- Grundfos MAGNA3 et MAGNA1 (p. 165, 166 et 175) ----------

/** Débit maxi théorique à H = 0 (livret technique Grundfos MAGNA3). */
const Q_MAGNA: Record<string, number> = {
  '25-40': 8, '25-60': 10, '25-80': 11, '25-100': 12, '25-120': 13, '32-40': 9, '32-60': 11, '32-80': 12, '32-100': 13, '32-120': 13, '32-120F': 23,
  '40-40': 16, '40-60': 19, '40-80': 22, '40-100': 24, '40-120': 29, '40-150': 32, '40-180': 32,
  '50-40': 22, '50-60': 29, '50-80': 31, '50-100': 34, '50-120': 39, '50-150': 42, '50-180': 45,
  '65-40': 33, '65-60': 40, '65-80': 45, '65-100': 48, '65-120': 52, '65-150': 61, '80-40': 49, '80-60': 58, '80-80': 66, '80-100': 69, '80-120': 74,
};
/** Galbe calé sur deux points nominaux publiés : 32-100 (5,65 m³/h à 6,8 m) et D 80-120 F (36,3 m³/h à 9,9 m). */
const GALBE: Record<number, number> = { 25: 1.5, 32: 1.5, 40: 1.7, 50: 1.9, 65: 2.2, 80: 2.45 };
const entraxeMagna = (d: number, h: number, f: boolean): number =>
  !f ? 180 : d === 32 ? 220 : d === 40 ? (h >= 120 ? 250 : 220) : d === 50 ? (h >= 100 ? 280 : 240) : d === 65 ? 340 : 360;

const magna = (serie: 1 | 3, dbl: boolean, f: boolean, n: boolean, page: number, liste: string): void => {
  for (const e of liste.trim().split(/\s+/)) {
    const [t, ref, code = ''] = e.split(':');
    const [d, h] = t.split('-').map(Number);
    ajouter({
      marque: 'Grundfos', gamme: `MAGNA${serie}${dbl ? ' D' : ''}${n ? ' N' : ''}`, nom: `MAGNA${serie}${dbl ? ' D' : ''} ${t}${f ? ' F' : ''}${n ? ' N' : ''}`, ref, code,
      usage: n ? 'ecs' : 'chauffage', double: dbl, racc: f ? `DN ${d}` : FILETAGES[d], dn: d, bride: f, entraxe: entraxeMagna(d, h, f), pn: f ? (d >= 80 ? '10' : '6/10') : '10', tension: 'mono',
      courbe: K(Q_MAGNA[t + (f ? 'F' : '')] ?? Q_MAGNA[t], h / 10, GALBE[d], 0.96), fiab: serie === 3 ? 'constructeur' : 'estimee', page, forme: serie === 3 ? 'magna3' : 'magna1',
      acs: n || undefined, inox: n || undefined,
      alerte: d >= 80 ? 'DN 80 : perçage de bride PN 6 ou PN 10 à vérifier sur cette référence avant de commander les contre-brides.' : undefined,
    });
  }
};
magna(1, false, false, false, 165, `25-40:99221216:C51598 25-60:99221217:C51600 25-80:99221213:C51595 25-100:99221214:C57947 25-120:99221215:C12152
32-40:99221233:C54445 32-60:99221234:C51594 32-80:99221235:C51591 32-100:99221236:C51597 32-120:99221281:C53412`);
magna(1, true, false, false, 165, '32-40:99221238:C70797 32-60:99221239:C70589 32-80:99221240:C51592 32-100:99221241:C56004');
magna(1, false, true, false, 165, `32-80:99221275:C55849 32-100:99221237:C51227 32-120:99221285:C47901 40-40:99221291:C55855 40-60:99221292:C51596 40-80:99221303:C47903 40-100:99221304:C47904 40-120:99221305:C47905
50-60:99221333:C47910 50-80:99221334:C55735 50-100:99221335:C47911 50-120:99221336:C47912 50-150:99221337:C57953 50-180:99221338:C70466
65-40:99221382:C47922 65-60:99221371:C47915 65-80:99221372:C47916 65-100:99221373:C49260 65-120:99221374:C47917 65-150:99221375:C55850 80-60:99221410:C47923 80-80:99221411:C13818 80-100:99221412:C57954`);
magna(1, true, true, false, 165, `32-40:99221267:C13829 32-60:99221273:C51599 32-80:99221279:C51593 32-100:99221242:C57949 32-120:99221286:C47902 40-40:99221293:C51881 40-60:99221294:C69967 40-80:99221308:C47906 40-100:99221309:C47907 40-120:99221310:C47908
50-40:99230357:C55989 50-60:99221339:C47913 50-80:99221340:C49616 50-100:99221341:C49875 50-120:99221342:C47914 50-150:99221343:C55862 50-180:99221345:C55843
65-40:99221376:C50465 65-60:99221377:C47918 65-80:99221378:C47919 65-100:99221379:C47920 65-120:99221380:C47921 65-150:99221381:C50613 80-60:99221418:C13813 80-80:99221419:C13815 80-100:99221420:C70670 80-120:99221421:C47925`);
magna(3, false, false, false, 166, `25-40:97924244:C71026 25-60:97924245:C71027 25-80:97924246:C71028 25-100:97924247:C71029 25-120:97924248:C71030
32-40:97924254:C71031 32-60:97924255:C71032 32-80:97924256:C71033 32-100:97924257:C71034 32-120:98609707:C12141`);
magna(3, true, false, false, 166, '32-40:97924449:C71170 32-60:97924450:C71171 32-80:97924451:C71172 32-100:97924452:C71173');
magna(3, false, true, false, 166, `32-40:98333834:C72247 32-60:98333854:C72251 32-80:98333874:C72255 32-100:97924258:C71035 32-120:97924259:C26663
40-40:97924266:C71037 40-60:97924267:C71038 40-80:97924268:C22167 40-100:97924269:C22168 40-120:97924270:C21971 40-150:97924271:C31313
50-40:97924280:C69861 50-60:97924281:C69863 50-80:97924282:C71156 50-100:97924283:C33646 50-120:97924284:C69867 50-150:97924285:C57957 50-180:97924286:C57958
65-40:97924294:C69877 65-60:97924295:C69878 65-80:97924296:C69882 65-100:97924297:C57959 65-120:97924298:C69881 65-150:97924299:C31314
80-40:97924316:C47900 80-60:97924317:C69900 80-80:97924318:C12122 80-100:97924319:C57960 80-120:97924320:C69903`);
magna(3, true, true, false, 166, `32-40:98333840:C72249 32-60:98333860:C72253 32-80:98333880:C72257 32-100:97924453:C71175 32-120:97924454:C21968
40-40:97924461:C71177 40-60:97924462:C71178 40-80:97924463:C22169 40-100:97924464:C21967 40-120:97924465:C21969 40-150:97924466:C71067 40-180:97924467:C57955
50-40:97924475:C71039 50-60:97924476:C70020 50-80:97924477:C70021 50-100:97924478:C70022 50-120:97924479:C21970 50-150:97924480:C71155 50-180:97924481:C71126
65-40:97924489:C13832 65-60:97924490:C70033 65-80:97924491:C71040 65-100:97924492:C32116 65-120:97924493:C70036 65-150:97924494:C46359
80-60:97924512:C71041 80-80:97924513:C70056 80-100:97924514:C53209 80-120:97924515:C70058`);
magna(3, false, false, true, 175, `25-40:97924336 25-60:97924337:C71096 25-80:97924338:C71097 25-100:97924339:C71098 25-120:97924340:C71099
32-40:97924341 32-60:97924342 32-80:97924343:C71102 32-100:97924344 32-120:98609711:CB7282`);
magna(3, false, true, true, 175, '32-40:98333836 32-60:98333856 32-80:98333876 32-100:97924345:C71104 40-40:97924347 40-60:97924348');
magna(1, false, false, true, 175, `25-40:99221223 25-60:99221224:C56003 25-80:99221225:C57967 25-100:99221226:C57969 25-120:99221227:C17601
32-40:99221253 32-60:99221254:C00159 32-80:99221255:C55857 32-100:99221256:C18458 32-120:99221283:C17653`);
magna(1, false, true, true, 175, '32-40:99221265 32-60:99221271 32-80:99221277 32-100:99221257:C17654 32-120:99221289:C00D16 40-40:99221299 40-60:99221300:C12154');

// ---------- Grundfos TP, TPD, TPE3 D et TP inox (p. 167 et 174) ----------

/** P2 (kW), entraxe (mm) et PN du livret technique Grundfos TP / TPD. */
const TP: Record<string, [number, number, string]> = {
  '25-50': [0.12, 180, '10'], '25-80': [0.18, 180, '10'], '25-90': [0.25, 180, '10'], '32-50': [0.12, 180, '10'], '32-60': [0.18, 220, '6/10'], '32-80': [0.18, 180, '10'], '32-90': [0.25, 180, '10'],
  '32-120': [0.37, 220, '6/10'], '32-200': [1.1, 340, '16'], '40-60': [0.25, 250, '6/10'], '40-120': [0.37, 250, '6/10'], '40-180': [0.55, 250, '6/10'], '40-190': [0.75, 320, '16'], '40-230': [1.1, 320, '16'],
  '40-270': [1.5, 320, '16'], '40-360': [4, 340, '16'], '50-60': [0.37, 280, '6/10'], '50-120': [0.75, 280, '6/10'], '50-160': [1.1, 340, '16'], '50-180': [0.75, 280, '6/10'], '50-190': [1.5, 340, '16'],
  '50-240': [2.2, 340, '16'], '50-290': [3, 340, '16'], '50-360': [4, 340, '16'], '50-430': [5.5, 340, '16'],
  e32: [0, 220, '6/10'], e40: [0, 250, '6/10'], e50: [0, 280, '6/10'], e65: [0, 340, '6/10'],
};
const tp = (gamme: 'TP' | 'TPD' | 'TP inox', f: boolean, page: number, liste: string): void => {
  for (const e of liste.trim().split(/\s+/)) {
    const [t, ten, ref, code = ''] = e.split(':');
    const [d, h] = t.split('-').map(Number);
    const [p2, l0, pn] = TP[t];
    ajouter({
      marque: 'Grundfos', gamme, nom: `${gamme === 'TPD' ? 'TPD' : 'TP'} ${t}${gamme === 'TP inox' ? '' : '/2'} ${gamme === 'TP inox' ? 'inox ' : ''}${ten === 't' ? 'triphasé' : 'monophasé'}`, ref, code,
      usage: gamme === 'TP inox' ? 'ecs' : 'chauffage', double: gamme === 'TPD', racc: f ? `DN ${d}` : FILETAGES[d], dn: d, bride: f,
      // Les TP 32-60 à visser (p. 167) n'ont pas l'entraxe de la version à brides : valeur non imprimée.
      entraxe: t === '32-60' && !f ? 180 : l0, pn: f ? pn : '10', tension: ten === 't' ? 'tri' : 'mono', courbe: ventile(h / 10, p2, 0.6, 0.62, 1.4),
      fiab: t === '40-120' || t === '40-180' ? 'constructeur' : 'estimee', page, forme: 'tp', acs: gamme === 'TP inox' || undefined, inox: gamme === 'TP inox' || undefined,
      alerte: t === '32-60' && !f ? 'Entraxe non imprimé au catalogue : 180 mm supposés, à vérifier.' : undefined,
    });
  }
};
tp('TP', false, 167, `25-50:m:98346587:C46485 25-50:t:98281476:C52091 25-80:m:98346596:C00140 25-90:m:98346604:C45884 25-90:t:98282133:C03727 32-50:m:98346590:C49040 32-50:t:98282120:C50426
32-60:m:98957947:C55816 32-60:t:98946132:C55815 32-80:m:98346599:C03711 32-90:m:98299122:C46862 32-90:t:98346582:C55863`);
tp('TP', true, 167, `32-120:t:98464186:C50936 32-200:m:96384217:C58101 40-60:m:98957960:C55828 40-60:t:98122409:C50939 40-120:m:98957962:C52100 40-120:t:97851334:C50924 40-180:t:98133671:C58121 40-190:t:98294231:C58122
40-230:t:98066916:C55970 40-270:t:98133646:C00132 40-360:t:96086925:C52076 50-60:t:98182027:C50925 50-120:m:98810439:C55841 50-120:t:98279255:C52090 50-160:m:96384271:C52083 50-160:t:96086995:C58135
50-180:m:98179119:C58123 50-180:t:98133648:C58130 50-190:m:96384277:C58129 50-190:t:96086996:C17687 50-240:t:96086997:C50931 50-290:t:96087196:C55860 50-360:t:96087197:C58136 50-430:t:96087198:C50943`);
tp('TPD', true, 167, `32-60:m:98957948:C55840 32-60:t:98957949:C58119 32-120:m:98906995:C55817 32-200:m:96384220:C50922 32-120:t:98957951:C55861 40-60:m:98470784:C52095 40-60:t:98455942:C53408 40-120:m:98957963:C52101 40-120:t:98083077:C55856`);
tp('TP inox', false, 174, `25-50:m:98346632 25-50:t:98346612 25-80:m:98282100 25-80:t:98346639 32-50:m:98282162 32-50:t:98346615 32-80:m:98346642 32-80:t:98346623 32-90:m:98282352 32-90:t:98346629`);

for (const [t, p2, ref, code] of lignes(`
32-180|0.55|99272543|C57607
32-200|0.75|99272544|C57608
40-180|0.75|99272548|C57609
40-200|1.1|99272549|C57610
50-180|1.1|99272555|C57611
50-200|1.5|99272556|C57612
50-240|2.2|99272557|C54447
65-150|1.1|99272561|C57613
65-180|1.5|99272562|C57614
65-200|2.2|99272573|C57615`)) {
  const [d, h] = t.split('-').map(Number);
  const [, l0, pn] = TP[`e${d}`];
  ajouter({
    marque: 'Grundfos', gamme: 'TPE3 D', nom: `TPE3 D ${t}-S triphasé`, ref, code, usage: 'chauffage', double: true, racc: `DN ${d}`, dn: d, bride: true, entraxe: l0, pn, tension: 'tri',
    courbe: ventile(h / 10, Number(p2), 0.72, 0.66), fiab: 'estimee', page: 167, forme: 'tpe',
  });
}

// ---------- Grundfos domestique, eau chaude sanitaire et solaire (p. 170 à 176) ----------

// gamme | nom | racc | dn | entraxe | réf. | code | Q | H | fiab | forme | usage | page
for (const [gamme, nom, racc, dn, l0, ref, code, q, h, f, forme, usage, page] of lignes(`
ALPHA1 GO|ALPHA1 GO 25-40 180|G 1½|25|180|93074185|C00NPA|2.7|4|e|alpha|domestique|170
ALPHA1 GO|ALPHA1 GO 25-60 180|G 1½|25|180|93074169|C00NP6|3.4|6|e|alpha|domestique|170
ALPHA1 GO|ALPHA1 GO 25-40 130|G 1½|25|130|93074186|C00NPB|2.7|4|e|alpha|domestique|170
ALPHA1 GO|ALPHA1 GO 15-80 130|G 1|15|130|93074182|C00PKQ|3.9|8|c|alpha|domestique|170
ALPHA2 GO|ALPHA2 GO 25-40 180|G 1½|25|180|93074225|C00PKN|2.7|4|e|alpha|domestique|170
ALPHA2 GO|ALPHA2 GO 25-60 180|G 1½|25|180|93074216|C00PKM|3.4|6|e|alpha|domestique|170
ALPHA2 GO|ALPHA2 GO 15-75 130|G 1|15|130|93094215|C00PKS|4|7.5|e|alpha|domestique|170
COMFORT PM|COMFORT 15-14 B PM|Rp ½|15|80|97916771||0.6|1.2|c|comfort|ecs|172
COMFORT PM|COMFORT 15-14 BA PM|Rp ½|15|80|97916757||0.6|1.2|c|comfort|ecs|172
COMFORT PM|COMFORT 15-14 BDT PM|Rp ½|15|80|99812350||0.6|1.2|c|comfort|ecs|172
COMFORT PM|COMFORT 15-14 BX PM|G 1|15|140|97916772||0.6|1.2|c|comfort|ecs|172
COMFORT PM|COMFORT 15-14 BXA PM|G 1|15|140|97916749||0.6|1.2|c|comfort|ecs|172
COMFORT PM|COMFORT 15-14 BXDT PM|G 1|15|140|99831281||0.6|1.2|c|comfort|ecs|172
ALPHA2 N|ALPHA2 25-40 N 130|G 1½|25|130|99411272||2.5|4|e|alpha|ecs|172
ALPHA2 N|ALPHA2 25-60 N 130|G 1½|25|130|99411287||3|6|c|alpha|ecs|172
ALPHA2 N|ALPHA2 25-40 N 180|G 1½|25|180|99411365||2.5|4|e|alpha|ecs|172
ALPHA2 N|ALPHA2 25-60 N 180|G 1½|25|180|99411424|C53414|3|6|c|alpha|ecs|172
ALPHA2 N|ALPHA2 32-40 N 180|G 2|32|180|99411432||2.5|4|e|alpha|ecs|172
ALPHA2 N|ALPHA2 32-60 N 180|G 2|32|180|99411448||3|6|c|alpha|ecs|172
ALPHA1 N|ALPHA1 20-40 N 150|G 1¼|20|150|99452178||2.4|4|e|alpha|ecs|173
ALPHA1 N|ALPHA1 20-60 N 150|G 1¼|20|150|99452182||3|6|e|alpha|ecs|173
ALPHA1 N|ALPHA1 25-60 N 180|G 1½|25|180|99199593|C55994|3.2|6|e|alpha|ecs|173
ALPHA1 N|ALPHA1 25-80 N 180|G 1½|25|180|99199594|C00CZU|3.9|8|e|alpha|ecs|173
UP-N|UP 20-15 N 150|G 1¼|20|150|59641500|C04843|2|1.5|e|up|ecs|173
UP-N|UP 20-30 N 150|G 1¼|20|150|59643500|C04844|2.8|3|e|up|ecs|173
UP-N|UP 20-45 N 150|G 1¼|20|150|95906472|C01941|3.6|4.5|e|up|ecs|173
UPS-N|UPS 25-40 N 180|G 1½|25|180|96913060|C46985|3.2|4|e|up|ecs|174
UPS-N|UPS 25-55 N 180|G 1½|25|180|95906408|C01909|3.9|5.5|e|up|ecs|174
UPS-N|UPS 25-60 N 180|G 1½|25|180|96913085|C52086|4.3|6|e|up|ecs|174
UPS-N|UPS 25-80 N 180|G 1½|25|180|95906439|C01925|8|8|e|up|ecs|174
UPS-N|UPS 32-80 N 180|G 2|32|180|95906448|C63685|10|8|e|up|ecs|174
UPS-N|UPS 32-100 N 180|G 2|32|180|95906489||11|10|c|up|ecs|174
ALPHA SOLAR|ALPHA SOLAR 15-75 130|G 1|15|130|98989298||3|7.5|e|solar|solaire|176
ALPHA SOLAR|ALPHA SOLAR 25-75 130|G 1½|25|130|98989299||3|7.5|e|solar|solaire|176
ALPHA SOLAR|ALPHA SOLAR 25-75 180|G 1½|25|180|98989300||3|7.5|e|solar|solaire|176
ALPHA SOLAR|ALPHA SOLAR 25-145 180|G 1½|25|180|98989297||3|14.5|c|solar|solaire|176`)) {
  ajouter({
    marque: 'Grundfos', gamme, nom, ref, code, usage: usage as Usage, double: false, racc, dn: Number(dn), bride: false, entraxe: Number(l0), pn: '10', tension: 'mono',
    courbe: K(Number(q), Number(h), 1.4), fiab: f === 'c' ? 'constructeur' : 'estimee', page: Number(page), forme: forme as Forme,
    acs: usage === 'ecs' || undefined, inox: (usage === 'ecs' && forme !== 'comfort') || undefined,
  });
}

// ---------- Relevage Wilo (p. 154 et 157) ----------

// gamme | nom | réf. | code | tension | Q | H | racc | passage | flotteur | fiab | forme
for (const [gamme, nom, ref, code, ten, q, h, racc, pas, fl, f, forme] of lignes(`
Drain TM/TMR/TMW 32|Drain TM 32/7|4048412|C01201|m|9.5|7|G 1¼|10|F|c|tm
Drain TM/TMR/TMW 32|Drain TM 32/8-10|4048411|C59210|m|9.5|8|G 1¼|10|F|e|tm
Drain TM/TMR/TMW 32|Drain TMW 32/8|4048413|C01202|m|9.5|8|G 1¼|10|F|e|tm
Drain TM/TMR/TMW 32|Drain TMW 32/8-10|4058059|C13860|m|9.5|8|G 1¼|10|F|e|tm
Drain TM/TMR/TMW 32|Drain TMW 32/11|4048414|C20344|m|14|11|G 1¼|10|F|c|tm
Drain TM/TMR/TMW 32|Drain TMW 32/11-10|4058060|C59220|m|14|11|G 1¼|10|F|e|tm
Drain TM/TMR/TMW 32|Drain TMW 32/11 HD|4048715|C39518|m|14|11|G 1¼|10|F|c|tm
Drain TM/TMR/TMW 32|Drain TMR 32/8 (9,5 m³/h)|4145325|CB0949|m|9.5|8|G 1¼|10|F|c|tm
Drain TM/TMR/TMW 32|Drain TMR 32/8 (8 m³/h)|4145326|C59567|m|8|8|G 1¼|10|F|c|tm
Drain TM/TMR/TMW 32|Drain TMR 32/11|4145327|C16801|m|11|11|G 1¼|10|F|c|tm
Drain VC|Drain VC 32-10 monophasé|2044582|C09669|m|14|10|G 1¼|5|F|e|vc
Drain VC|Drain VC 32-10 triphasé|2044583|C09670|t|14|10|G 1¼|5|F|e|vc
Drain VC|Drain VC 40-20 triphasé|2044584|C09671|t|18|20|G 1½|7|F|e|vc
Rexa MINI3|Rexa MINI3-V04.09/M05-523/P-5M|3094001|C59183|m|19|9|G 1½|40||c|mini3
Rexa MINI3|Rexa MINI3-V04.09/M05-523/A-5M|3094002|C59185|m|19|9|G 1½|40|F|c|mini3
Rexa MINI3|Rexa MINI3-V04.09/M05-523/P-10M|3094008|C59197|m|19|9|G 1½|40||c|mini3
Rexa MINI3|Rexa MINI3-V04.09/M05-523/A-10M|3094009|C16298|m|19|9|G 1½|40|F|c|mini3
Rexa MINI3|Rexa MINI3-V04.09/T05-540/O-5M|3094003|C59189|t|19|9|G 1½|40||c|mini3
Rexa MINI3|Rexa MINI3-V04.09/T05-540/O-10M|3094010|C59199|t|19|9|G 1½|40||c|mini3
Rexa MINI3|Rexa MINI3-V04.11/M06-523/P-5M|3094004|C59190|m|20.5|11|G 1½|40||e|mini3
Rexa MINI3|Rexa MINI3-V04.11/M06-523/A-5M|3094005|C57848|m|20.5|11|G 1½|40|F|e|mini3
Rexa MINI3|Rexa MINI3-V04.11/M06-523/P-10M|3094011|C59201|m|20.5|11|G 1½|40||e|mini3
Rexa MINI3|Rexa MINI3-V04.11/M06-523/A-10M|3094012|C57606|m|20.5|11|G 1½|40|F|e|mini3
Rexa MINI3|Rexa MINI3-V04.11/T06-540/O-5M|3094006|C59193|t|20.5|11|G 1½|40||e|mini3
Rexa MINI3|Rexa MINI3-V04.11/T06-540/O-10M|3094013|C59203|t|20.5|11|G 1½|40||e|mini3
Rexa MINI3|Rexa MINI3-V04.13/M08-523/A-5M|3094007|C59195|m|22.1|13|G 1½|40|F|c|mini3`)) {
  ajouter({
    marque: 'Wilo', gamme, nom, ref, code, usage: 'relevage', double: false, racc, dn: racc === 'G 1½' ? 40 : 32, bride: false, entraxe: 0, pn: '', tension: ten === 't' ? 'tri' : 'mono',
    courbe: K(Number(q), Number(h), 1.35), fiab: f === 'c' ? 'constructeur' : 'estimee', page: 154, forme: forme as Forme, passage: Number(pas), flotteur: fl === 'F',
  });
}

// Rexa UNI : Qmax, Hmax et point de meilleur rendement publiés par Wilo.
const UNI: Record<string, [number, number, number, number]> = {
  '04': [20.9, 6.1, 10.4, 3.3], '06': [27, 8.7, 13.5, 4.8], '08': [32.4, 11.9, 16.2, 6.3], '11': [36, 13.5, 18, 7.4], '15': [43.2, 17.5, 21.6, 9.7], '25': [54, 23.5, 30.6, 13.2],
};
for (const [t, ref, code] of lignes(`
V05/M04-523/P|6082113|C16781
V05/M04-523/A|6082114|C56717
V05/T04-540|6082115|C16785
V05/M06-523/P|6082117|C16786
V05/M06-523/A|6082118|C56718
V05/T06-540|6082119|C56716
V05/M08-523/P|6082121|C56863
V05/M08-523/A|6082122|C16787
V05/T08-540|6082123|C16789
V06/M11-523/P|6082137|C57209
V06/M11-523/A|6082138|C16796
V06/T11-540|6082139|C56719
V06/M15-523/P|6082141|C64418
V06/M15-523/A|6082142|C16797
V06/T15-540|6082143|C16798
V06/T25-540|6082145|C13775`)) {
  const [q, h, qo, ho] = UNI[t.slice(5, 7)];
  const fin = Math.max(0.5, Math.round((ho - ((h - ho) * (q - qo)) / qo) * 10) / 10);
  ajouter({
    marque: 'Wilo', gamme: 'Rexa UNI', nom: `Rexa UNI ${t}`, ref, code, usage: 'relevage', double: false, racc: t.startsWith('V05') ? 'DN 50' : 'DN 50/65', dn: 50, bride: true, entraxe: 0, pn: '',
    tension: t[4] === 'T' ? 'tri' : 'mono', courbe: { pts: [[0, h], [qo, ho], [q, fin]] }, fiab: 'constructeur', page: 154, forme: 'uni', passage: 44, flotteur: t.endsWith('/A'),
  });
}

// ---------- Relevage Grundfos (p. 178 et 179) ----------

/** Courbes relevées sur les graphiques imprimés p. 178. */
const C178: Record<string, Point[]> = {
  CC5: [[0, 5.2], [1, 4], [2, 3], [3, 2.2], [4, 1.5], [6.1, 0]],
  CC7: [[0, 7.5], [2, 5.9], [4, 4.6], [6, 3.4], [8, 1.9], [10.2, 0]],
  CC9: [[0, 9.5], [2, 8.9], [4, 8.1], [6, 7], [8, 5.7], [10, 4.3], [12, 3], [13.5, 1.8], [14.8, 0]],
  KP150: [[0, 5.1], [2, 4.2], [4, 3.6], [6, 2.7], [8.3, 1]],
  KP250: [[0, 7.4], [2, 7], [4, 6.2], [6, 5.1], [8, 3.6], [10.6, 1]],
  KP350: [[0, 9], [2, 8.4], [4, 7.6], [6, 6.7], [8, 5.6], [10, 4.3], [12, 2.4], [12.6, 1]],
  'AP12.40.04': [[0, 10.8], [5, 9], [10, 6.8], [15, 3.6], [17.7, 1]],
  'AP12.40.06': [[0, 12.8], [5, 11], [10, 8.6], [15, 5.6], [21, 1]],
  'AP12.40.08': [[0, 14.4], [5, 12.6], [10, 10.4], [15, 7.7], [20, 4.1], [23.5, 1]],
  'AP12.50.11': [[0, 15.9], [5, 14.6], [10, 12.8], [15, 10.8], [20, 8.5], [25, 6.1], [30, 3.7], [34.5, 1]],
  'AP35B.50.06': [[0, 10.7], [5, 8], [10, 5.5], [15, 2.9], [17.5, 1.5]],
  'AP35B.50.08': [[0, 12.5], [5, 10], [10, 7.6], [15, 4.9], [20.5, 2]],
  'AP50B.50.08': [[0, 10.8], [5, 9.5], [10, 7.7], [15, 5.5], [20, 3.8], [24.5, 2.7]],
  'AP50B.50.11': [[0, 14], [5, 12.1], [10, 10.2], [15, 8.3], [20, 6.4], [25, 4.5], [28, 3.4]],
  'AP50B.50.15': [[0, 18.4], [5, 16], [10, 14], [15, 11.7], [20, 9.4], [25, 7], [32, 4]],
};
const DOUTE_KP = 'Catalogue p. 178 : désignation imprimée « KP 150-AV-1 » alors que la référence 012H… correspond aux KP 250. À vérifier avant commande.';
const DOUTE_AP = 'Catalogue p. 179 : les références 96004586 et 96004598 portent la même désignation AP50B.50.08.A1V. À vérifier avant commande.';
// gamme | nom | modèle de courbe | réf. | code | tension | flotteur | passage | racc | page | alerte
for (const [gamme, nom, c, ref, code, ten, fl, pas, racc, page, al] of lignes(`
Unilift CC|Unilift CC 5-M1|CC5|96280965|C55958|m||10|G 1¼|178|
Unilift CC|Unilift CC 5-A1 240 W|CC5|96280966|C11397|m|F|10|G 1¼|178|
Unilift CC|Unilift CC 7-A1 0,38 kW|CC7|96280968|C11675|m|F|10|G 1¼|178|
Unilift CC|Unilift CC 9-A1 câble 10 m|CC9|96280970|C11677|m|F|10|G 1¼|178|
Unilift KP|Unilift KP 150-A1 3 m|KP150|011H1600|C10249|m|F|10|G 1¼|178|
Unilift KP|Unilift KP 150-A1 10 m|KP150|011H1800|C33679|m|F|10|G 1¼|178|
Unilift KP|Unilift KP 250-A1 10 m|KP250|012H1800|C46982|m|F|10|G 1¼|178|
Unilift KP|Unilift KP 350-A1 3 m|KP350|013N1600|C17523|m|F|10|G 1¼|178|
Unilift KP|Unilift KP 350-A1 10 m|KP350|013N1800|C46197|m|F|10|G 1¼|178|
Unilift KP|Unilift KP 250 3 m (imprimé KP 150-AV-1)|KP250|012H1600|C10250|m|F|10|G 1¼|178|K
Unilift KP|Unilift KP 150-AV-1 300 W|KP150|011H1400|C05507|m|F|10|G 1¼|178|
Unilift KP|Unilift KP 150-AV-1 10 m|KP150|011H1900|C34361|m|F|10|G 1¼|178|
Unilift KP|Unilift KP 250-AV-1 3 m|KP250|012H1400|C10259|m|F|10|G 1¼|178|
Unilift KP|Unilift KP 250-AV-1 10 m|KP250|012H1900|C46196|m|F|10|G 1¼|178|
Unilift KP|Unilift KP 350-AV-1 3 m|KP350|013N1400|C07833|m|F|10|G 1¼|178|
Unilift AP12|Unilift AP12.40.04.A1|AP12.40.04|96011018|C13303|m|F|12|G 1½|178|
Unilift AP12|Unilift AP12.40.04.A3|AP12.40.04|96011024|C13302|t|F|12|G 1½|178|
Unilift AP12|Unilift AP12.40.06.A1|AP12.40.06|96010979|C01751|m|F|12|G 1½|178|
Unilift AP12|Unilift AP12.40.06.3|AP12.40.06|96001652|C13301|t||12|G 1½|178|
Unilift AP12|Unilift AP12.40.08.A1|AP12.40.08|96010980|C01494|m|F|12|G 1½|178|
Unilift AP12|Unilift AP12.40.08.A3|AP12.40.08|96010925|C54426|t|F|12|G 1½|178|
Unilift AP12|Unilift AP12.40.08.3|AP12.40.08|96001791|C01750|t||12|G 1½|178|
Unilift AP12|Unilift AP12.50.11.A1|AP12.50.11|96010981|C20221|m|F|12|G 2|178|
Unilift AP12|Unilift AP12.50.11.3|AP12.50.11|96001975|C07409|t||12|G 2|178|
Unilift AP35|Unilift AP35.40.06.A1V|~AP35B.50.06|96010982|C07413|m|F|35|G 1½|179|
Unilift AP35|Unilift AP35.40.06.A3.V|~AP35B.50.06|96010929|C56915|t|F|35|G 1½|179|
Unilift AP35|Unilift AP35.40.06.3.V|~AP35B.50.06|96000169|C07422|t||35|G 1½|179|
Unilift AP35|Unilift AP35.40.08.A1V|~AP35B.50.08|96010983|C20222|m|F|35|G 1½|179|
Unilift AP35|Unilift AP35.40.08.3.V|~AP35B.50.08|96001718|C07432|t||35|G 1½|179|
Unilift AP35B|Unilift AP35B.50.06.A1V|AP35B.50.06|96004562|C16088|m|F|35|G 2|179|
Unilift AP35B|Unilift AP35B.50.06.1.V|AP35B.50.06|96004563|C54425|m||35|G 2|179|
Unilift AP35B|Unilift AP35B.50.06.3V|AP35B.50.06|96004565|C08404|t||35|G 2|179|
Unilift AP35B|Unilift AP35B.50.08.A1|AP35B.50.08|96004574|C05438|m|F|35|G 2|179|
Unilift AP35B|Unilift AP35B.50.08.1.V|AP35B.50.08|96004575|C20969|m||35|G 2|179|
Unilift AP35B|Unilift AP35B.50.08.3.V|AP35B.50.08|96004577|C08409|t||35|G 2|179|
Unilift AP50|Unilift AP50.50.08.A1V 1,3 kW|~AP50B.50.08|96010984|C15274|m|F|50|G 2|179|
Unilift AP50|Unilift AP50.50.08.3.V|~AP50B.50.08|96010563|C07522|t||50|G 2|179|
Unilift AP50|Unilift AP50.50.11.A1V|~AP50B.50.11|96010985|C20223|m|F|50|G 2|179|
Unilift AP50|Unilift AP50.50.11.1.V|~AP50B.50.11|96010577|C13820|m||50|G 2|179|
Unilift AP50|Unilift AP50.50.11.3.V|~AP50B.50.11|96010562|C07550|t||50|G 2|179|
Unilift AP50B|Unilift AP50B.50.08.A1V|AP50B.50.08|96004586|C16089|m|F|50|G 2|179|A
Unilift AP50B|Unilift AP50B.50.08.A1V (réf. 96004598)|AP50B.50.08|96004598|C16090|m|F|50|G 2|179|A
Unilift AP50B|Unilift AP50B.50.08.1V|AP50B.50.08|96004587|C03136|m||50|G 2|179|
Unilift AP50B|Unilift AP50B.50.08.3V|AP50B.50.08|96004589|C08411|t||50|G 2|179|
Unilift AP50B|Unilift AP50B.50.11.1V|AP50B.50.11|96004599|C01218|m||50|G 2|179|
Unilift AP50B|Unilift AP50B.50.11.3|AP50B.50.11|96004601|C20224|t||50|G 2|179|
Unilift AP50B|Unilift AP50B.50.15.3V|AP50B.50.15|96004609|C20225|t||50|G 2|179|`)) {
  const voisin = c.startsWith('~');
  ajouter({
    marque: 'Grundfos', gamme, nom, ref, code, usage: 'relevage', double: false, racc, dn: racc === 'G 2' ? 50 : racc === 'G 1½' ? 40 : 32, bride: false, entraxe: 0, pn: '', tension: ten === 't' ? 'tri' : 'mono',
    courbe: { pts: C178[voisin ? c.slice(1) : c] }, fiab: voisin ? 'estimee' : 'catalogue', page: Number(page),
    forme: gamme === 'Unilift CC' ? 'cc' : gamme === 'Unilift KP' ? 'kp' : /B$/.test(gamme) ? 'apb' : 'ap', passage: Number(pas), flotteur: fl === 'F',
    alerte: al === 'K' ? DOUTE_KP : al === 'A' ? DOUTE_AP : undefined,
  });
}

// ---------- Surpression Isar MODH1-E (p. 162) et maintien de pression WEH / WEV 2.0 (p. 163 et 164) ----------

for (const [t, ref, n, ten, racc, dn] of lignes(`
1-CH3-LE-603|4258881|1|t|G 1¼|32
2-CH3-LE-403|4258928|2|t|G 1½|40
2-CH3-LE-404|4258929|2|t|G 1½|40
2-CH3-LE-602|4258932|2|t|G 2|50
2-CH3-LE-603|4258933|2|t|G 2|50
2-CH3-LE-604-EM|4258947|2|m|G 2|50
2-CH3-LE-1003-EM|4258949|2|m|G 2½|65
2-CH3-LE-1603|4258939|2|t|G 3|80
3-CH3-LE-604-EM|4258973|3|m|G 2½|65
3-CH3-LE-1003-EM|4258975|3|m|G 3|80`)) {
  const m = /LE-(\d+)0(\d)/.exec(t);
  const nominal = Number(m?.[1] ?? 6);
  const etages = Number(m?.[2] ?? 3);
  ajouter({
    marque: 'Wilo', gamme: 'Isar MODH1-E', nom: `Isar MODH1-E-${t}`, ref, code: '', usage: 'surpression', double: false, racc, dn: Number(dn), bride: false, entraxe: 0, pn: '10', tension: ten === 'm' ? 'mono' : 'tri',
    courbe: K(nominal * Number(n) * 1.7, etages * 14, 2, 0.92), fiab: 'estimee', page: 162, forme: 'isar', nbPompes: Number(n),
  });
}

/** Plages imprimées p. 163 et 164 : courbe basse (plus petit modèle) et courbe haute (plus grand). */
const entre = (bas: Point[], haut: Point[], x: number): Point[] =>
  bas.map(([q, h], i) => [q, Math.round((h + (haut[i][1] - h) * x) * 10) / 10]);
const WEH: [Point[], Point[]] = [[[0.4, 27], [2, 24.5], [4, 18.5], [5, 14], [6.4, 6]], [[0.4, 65], [2, 59], [4, 46], [5, 34], [6.4, 14]]];
const WEV: [Point[], Point[]] = [[[0.6, 23], [2, 21], [4, 15.5], [5, 11.5], [6.5, 5]], [[0.6, 70], [2, 66], [4, 51], [5, 40], [6.5, 19]]];
for (const [g, n, e, d, ten, ref] of lignes(`
WEH|1|3|1|m|4259384
WEH|1|4|1|m|4259385
WEH|1|5|1|m|4259386
WEH|2|4|1|t|4259398
WEH|2|5|1|t|4259399
WEH|2|5|2|t|4259404
WEH|2|6|1|t|4259400
WEH|2|6|2|t|4259405
WEH|2|7|1|t|4259401
WEH|2|7|2|t|4259406
WEV|2|5|1|t|4259409
WEV|2|5|2|t|4259416
WEV|2|6|1|t|4259410
WEV|2|6|2|t|4259417
WEV|2|7|1|t|4259411
WEV|2|7|2|t|4259418
WEV|2|8|1|t|4259412
WEV|2|8|2|t|4259419
WEV|2|9|1|t|4259413
WEV|2|9|2|t|4259420`)) {
  const x = (Number(e) - (g === 'WEH' ? 3 : 5)) / 4;
  const [b, h] = g === 'WEH' ? WEH : WEV;
  ajouter({
    marque: 'Wilo', gamme: `${g} 2.0`, nom: `${g}2.0-${n}-40${e}-PN10-${ten.toUpperCase()}/EC-${d}D`, ref, code: '', usage: 'maintien', double: false, racc: '', dn: 32, bride: false, entraxe: 0, pn: '10',
    tension: ten === 'm' ? 'mono' : 'tri', courbe: { pts: entre(b, h, x) }, fiab: x === 0 || x === 1 ? 'catalogue' : 'estimee', page: g === 'WEH' ? 163 : 164, forme: g === 'WEH' ? 'weh' : 'wev', nbPompes: Number(n),
  });
}

// ---------- Gammes « sur consultation » : plage maximale de la gamme, pas la courbe d'un modèle ----------

// marque | gamme | usage | plage | dn | double | page | forme | racc | tension
for (const [mk, gamme, usage, pts, dn, dbl, page, forme, racc] of lignes(`
Wilo|Stratos GIGA2.0-I|chauffage|0,37;20,37;40,29;70,19;100,12;130,8;180,5|65||146|gigas|DN 40 à DN 125
Wilo|Stratos GIGA2.0-D|chauffage|0,37;30,37;60,30;110,19;170,11;220,8;260,5|65|D|146|gigas|DN 40 à DN 125
Wilo|Atmos GIGA-N|chauffage|0,150;400,120;700,80;1000,40|80||148|atmosn|DN 32 à DN 150
Wilo|Atmos GIGA-I|chauffage|0,105;350,85;600,55;900,25|80||148|atmosi|DN 32 à DN 250
Wilo|Atmos GIGA-B|chauffage|0,158;400,125;700,85;1050,40|80||148|atmosb|DN 32 à DN 150
Wilo|Padus UNI M05/T11|relevage|0,17.2;10,15;20,11;30,5.5;34,1.5|50||157|padus|G 2
Wilo|Padus UNI M05/T15|relevage|0,21;10,19;20,15.7;30,10.5;41,2.5|50||157|padus|G 2
Wilo|Padus UNI M05/T25|relevage|0,26;10,25;20,23;30,19;40,13;50,3.5|50||157|padus|G 2
Wilo|Rexa PRO|relevage|0,51;25,41;60,28;100,21.5;133,17.5|80||157|pro|DN 50 à DN 100
Grundfos|NB / NBG|chauffage|0,160;200,150;500,100;900,50;1000,25|80||168|nb|DN 32 à DN 200
Grundfos|NBE / NBGE|chauffage|0,100;40,90;100,60;250,30;500,12;550,5|80||168|nbe|DN 32 à DN 150
Grundfos|NK / NKG|chauffage|0,160;250,150;700,110;1170,60|80||168|nk|DN 32 à DN 300`)) {
  ajouter({
    marque: mk as Marque, gamme: gamme.replace(/ M05.*/, ''), nom: `${gamme} (sur consultation)`, ref: '', code: '', usage: usage as Usage, double: dbl === 'D', racc, dn: Number(dn), bride: racc.startsWith('DN'),
    entraxe: forme === 'gigas' ? 340 : 0, pn: usage === 'relevage' ? '' : '16', tension: 'tri', courbe: { pts: pts.split(';').map((p) => p.split(',').map(Number) as Point) }, fiab: 'catalogue', page: Number(page), forme: forme as Forme, consult: true,
    passage: gamme === 'Rexa PRO' ? 65 : gamme.startsWith('Padus') ? 10 : undefined,
  });
}

export const POMPE_PAR_ID = new Map(POMPES.map((p) => [p.id, p]));

// ---------- Accessoires du catalogue ----------

export type Accessoire = { id: string; marque: Marque; nom: string; ref: string; code: string; page: number; detail?: string };

export const ACCESSOIRES: Record<string, Accessoire> = Object.fromEntries(
  lignes(`
wu15|Wilo|Jeu de raccords union 1/2"-1"|4090808|C56661|182
wu20|Wilo|Jeu de raccords union 1"1/4-3/4"|4016172|C05553|182
wu25|Wilo|Jeu de raccords union 1"1/2-1"|4092741|C54749|182
wu25l|Wilo|Jeu de raccords union laiton 1"-1"1/2|4092743|C09376|182
wuz25|Wilo|Jeu de raccords union Z25 1"1/2-1"|112047195|C16672|182
wu30|Wilo|Jeu de raccords union 2"-1"1/4|4092742|C54748|182
wu30b|Wilo|Jeu de raccords union 1"1/4-2"|112082691|C26341|182
nec33|Wilo|Kit pour circulateur KIT-NEC 33 / IL-Z|4037301|C04649|153
connect|Wilo|Wilo-Connect module Yonos MAXO|2210108|C57854|141
m76|Wilo|Bride d’adaptation M76|4177663|CB0950|150
m126|Wilo|Bride d’adaptation M126|4177664|CB0951|150
gu15|Grundfos|Raccord union RU Rp 1/2" (2 pièces)|99415021||176
gu20|Grundfos|Raccord union laiton RU Rp 3/4" pour UP-N (2 pièces)|529982|C04846|173
gu25|Grundfos|Jeu de raccords union laiton 1"|529972|C05512|182
gu25f|Grundfos|Jeu de raccords union fonte RU Rp 1"|99672022||182
gu25f34|Grundfos|Jeu de raccords union fonte RU Rp 3/4"|99888844||182
gu25f54|Grundfos|Jeu de raccords union fonte RU Rp 1"1/4|99888852||182
gu25v|Grundfos|Raccords union vanne laiton RUV Rp 1"|519806||182
gu25v54|Grundfos|Raccords union vanne laiton RUV Rp 1"1/4|519807||182
gu32|Grundfos|Jeu de raccords union 2"-1"1/4|96568019|C33267|182
gu32f|Grundfos|Jeu de raccords union fonte RU Rp 1"1/4 (32-xx)|99672033||182
kita30|Grundfos|Adaptateur d’entraxe KIT A 40/30 (DN 40, + 30 mm, joints et boulons compris)|96608515||182
kita70|Grundfos|Adaptateur d’entraxe KIT A 40/70 (DN 40, + 70 mm, joints et boulons compris)|539721||182
bf|Grundfos|Plaque d’obturation BF MAGNA3 et MAGNA1 small|98159373||182
ts3t|Grundfos|Horloge journalière TS3/T|96406992||173
ts3w|Grundfos|Horloge hebdomadaire TS3/W|96406993||173
mini|Grundfos|Prise Mini Superseal pour afficheur FCI|93348101|C00PKR|170
lc1|Grundfos|Coffret LC231 mono/tri pour 1 pompe|99369644||177
lc2|Grundfos|Coffret LC231 mono/tri pour 2 pompes|99369650||177
pied|Grundfos|Pied d’assise|96429519||177
clapet40|Grundfos|Clapet à boule (AP12.40)|96023843||177
clapet50|Grundfos|Clapet à boule|96023844||177
vanne40|Grundfos|Vanne|96023846||177
vanne50|Grundfos|Vanne|96023847||177
flott|Grundfos|Flotteur, câble 10 m|96003332||177
sonde|Grundfos|Sonde 5 m|99488545||177
sondefix|Grundfos|Fixation de sonde|99488578||177
bache200|Wilo|Bâche 200 L maintien de pression (170 L utiles)|4157311||163
bache400|Wilo|Bâche 400 L maintien de pression (355 L utiles)|4157312||163
bache600|Wilo|Bâche 600 L maintien de pression (485 L utiles)|4157313||163
bache800|Wilo|Bâche 800 L maintien de pression (665 L utiles)|4157314||163
bache1000|Wilo|Bâche 1 000 L maintien de pression (800 L utiles)|4157315||163
bache1500|Wilo|Bâche 1 500 L maintien de pression (1 240 L utiles)|4157316||163
bache2000|Wilo|Bâche 2 000 L maintien de pression (1 790 L utiles)|4157317||163
bache2500|Wilo|Bâche 2 500 L maintien de pression (2 030 L utiles)|4157318||163
bache3000|Wilo|Bâche 3 000 L maintien de pression (2 580 L utiles)|4157319||163
bache3500|Wilo|Bâche 3 500 L maintien de pression (2 860 L utiles)|4157320||163
bache4000|Wilo|Bâche 4 000 L maintien de pression (3 340 L utiles)|4157321||163
bache5000|Wilo|Bâche 5 000 L maintien de pression (4 220 L utiles)|4157322||163`).map(([id, marque, nom, ref, code, page]) => [
    id,
    { id, marque: marque as Marque, nom, ref, code, page: Number(page) },
  ]),
);
