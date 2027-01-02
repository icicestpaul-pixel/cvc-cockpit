import type { GeneratedLine, Product } from '../../core/types';
import type { Etiquette3D } from './Vanne3D';
import type { Params3D } from './vanne3dModel';
import {
  BRIDES_LABELS,
  EQUIPEMENTS,
  EQUIVALENCE_PAR_DN,
  FLANGES_CATALOG,
  JOINTS_ACS_ROSE,
  JOINT_SANS,
  LUG_SCREWS,
  NUTS_BY_M,
  STANDARD_FLANGE_BOLTS,
  THREADED_RODS,
  WAFER_TIE_RODS,
  rinçagePourDn,
  trousParBride,
  type BoulonZingue,
  type BrideItem,
  type BrideType,
  type Equipement,
  type Pn,
} from './vannesEquipementsData';

export type ChoixVanne = {
  id: string;
  equipementId: string;
  dn: number;
  qty: number;
  pn: Pn;
  bride: BrideType;
  /** false : fournir la vanne nue uniquement. */
  avecKit: boolean;
  /** Tirants remplacés par de la tige filetée 1 m (M16 F14911, M20 F14912, M24 F14913). */
  tirantsFiletes: boolean;
  /** Clapet sandwich : ajouter 2 joints fibre ACS rose. */
  jointsSandwich: boolean;
  /** Filtre à brides : ajouter le robinet de rinçage EZfitt. */
  robinetRincage: boolean;
  repere: string;
};

export const VANNE_VIDE: ChoixVanne = {
  id: '',
  equipementId: '',
  dn: 50,
  qty: 1,
  pn: 'PN16',
  bride: 'collerette_11B1',
  avecKit: true,
  tirantsFiletes: false,
  jointsSandwich: false,
  robinetRincage: false,
  repere: '',
};

export const equipementDe = (id: string): Equipement | undefined => EQUIPEMENTS.find((e) => e.id === id);

/** Le PN ne se choisit qu'à partir du DN200 ; en dessous on retient le perçage PN10. */
export const pnEffectif = (dn: number, pn: Pn, fixe?: Pn): Pn => (dn >= 200 ? (fixe ?? pn) : 'PN10');

const libellePn = (dn: number, pn: Pn): string => (dn >= 200 ? pn : 'PN10/16');

const CLE_COMPLETER = 'À compléter';

/** Libellé unifié d'un diamètre : `DN 50 (2" - Ø ext 60,3 mm)`. */
export function libelleDn(dn: number): string {
  const e = EQUIVALENCE_PAR_DN[dn];
  if (!e) return `DN ${dn}`;
  const pouces = e.inches ? `${e.inches} - ` : '';
  return `DN ${dn} (${pouces}Ø ext ${e.outerMm.toFixed(1).replace('.', ',')} mm)`;
}

export function libelleQuantite(n: number): string {
  const unites = n > 1 ? 'unités' : 'unité';
  return `${n.toLocaleString('fr-FR', { maximumFractionDigits: 1 })} ${unites}`;
}

// ---------- Catalogue produit (créé à la demande, puis conservé) ----------

const CATALOGUE = new Map<string, Product>();

/** Rend le produit d'un identifiant ; le crée une seule fois. */
function memo(id: string, creer: (id: string) => Product): Product {
  const p = CATALOGUE.get(id);
  if (p) return p;
  const cree = creer(id);
  CATALOGUE.set(id, cree);
  return cree;
}

function produit(
  id: string,
  designation: string,
  reference: string,
  manufacturer: string,
  characteristics: string,
  doc: string,
  page?: string,
): Product {
  return {
    id,
    manufacturer,
    designation,
    reference,
    kind: 'equipement',
    category: 'vanne',
    unit: 'U',
    characteristics,
    status: reference === CLE_COMPLETER ? 'to_confirm' : 'confirmed',
    source: { doc, ref: page },
  };
}

const idEquipement = (equipementId: string, dn: number): string => `van:${equipementId}:${dn}`;
const idBride = (bride: BrideType, dn: number, pn: Pn): string => `van-bride:${bride}:${dn}${dn >= 200 && pn === 'PN10' ? ':PN10' : ''}`;
const idJoint = (dn: number): string => `van-joint-acs:${dn}`;
const idJointACloturer = (dn: number): string => `van-joint-acs-completer:${dn}`;
const idTirant = (cosmac: string, dim: string): string => `van-tirant:${cosmac}:${dim}`;
const idEcrou = (m: number): string => `van-ecrou:${m}`;
const idTige = (m: number, cosmac: string): string => `van-tige:${m}:${cosmac}`;
const idVisLug = (b: BoulonZingue): string => `van-vis-lug:${b.cosmac || b.dim}`;
const idBoulon = (cosmac: string): string => `van-boulon:${cosmac}`;
const idRincage = (cosmac: string): string => `van-rincage:${cosmac}`;

/** Produit d'un équipement et d'un diamètre. */
export function produitEquipement(eq: Equipement, dn: number): Product | undefined {
  const v = eq.variantes.find((x) => x.dn === dn);
  if (!v) return undefined;
  return memo(idEquipement(eq.id, dn), (id) => {
    const p = produit(
      id,
      `${eq.nom} — DN ${dn}${v.cosmac ? '' : ` (réf. fournisseur ${v.ref})`}`,
      v.cosmac || CLE_COMPLETER,
      eq.marque,
      `${eq.caracteristiques}${v.detail ? ` • ${v.detail}` : ''}${v.ref ? ` • Réf. fournisseur ${v.ref}` : ''}${v.cosmac ? '' : ' • Code Cosmac à compléter'}`,
      'Catalogue Chauffage Collectif 2026-2027',
      eq.page,
    );
    // Code issu d'un ancien catalogue Cosmac : ligne marquée « à confirmer ».
    if (eq.source) {
      const doc = /^Cosmac/.test(eq.source) ? `Catalogue ${eq.source}` : `Catalogue Cosmac — ${eq.source}`;
      p.status = 'to_confirm';
      p.source = { doc, note: `Référence issue du ${doc.toLowerCase()} : à vérifier avant commande.` };
    }
    return p;
  });
}

/** Bride du catalogue pour un type, un DN et un perçage. */
export function brideItem(type: BrideType, dn: number, pn: Pn): BrideItem | undefined {
  const fam = FLANGES_CATALOG[type];
  return dn >= 200 && pn === 'PN10' ? fam.itemsPn10?.[dn] : fam.items[dn];
}

function pBride(bride: BrideType, dn: number, pn: Pn): Product {
  const fam = FLANGES_CATALOG[bride];
  const item = brideItem(bride, dn, pn);
  const perce = dn >= 200 ? ` ${pn}` : '';
  return memo(idBride(bride, dn, pn), (id) =>
    produit(
      id,
      `${fam.label} — DN ${dn}${perce}`,
      item?.cosmac || CLE_COMPLETER,
      fam.marque,
      item ? `Réf. ${item.ref} • PN ${item.pn}` : `Bride ${pn} DN ${dn} absente du catalogue`,
      'Catalogue Chauffage Collectif 2026-2027',
      'p. 324',
    ),
  );
}

function pJoint(dn: number): Product {
  const j = JOINTS_ACS_ROSE[dn];
  if (!j) {
    return memo(idJointACloturer(dn), (id) =>
      produit(id, `Joint fibre ACS rose 2 mm DN${dn} (code Cosmac à compléter)`, CLE_COMPLETER, 'Nord Picardie Joints', `Joint fibre ACS rose 2 mm DN${dn}`, 'Catalogue Chauffage Collectif 2026-2027'),
    );
  }
  return memo(idJoint(dn), (id) =>
    produit(id, j.label, j.cosmac, 'Nord Picardie Joints', `Réf. ${j.ref} • Ø ${j.dim} mm`, 'Catalogue Chauffage Collectif 2026-2027', 'p. 326'),
  );
}

function pTirant(cosmac: string, dim: string, ref: string): Product {
  return memo(idTirant(cosmac, dim), (id) =>
    produit(id, `Tirant zingué Ø ${dim} — sans écrou`, cosmac, 'Plafometal', `Réf. ${ref} • Livré sans écrou`, 'Catalogue Chauffage Collectif 2026-2027', 'p. 325'),
  );
}

function pEcrou(m: number): Product | undefined {
  const n = NUTS_BY_M[m];
  if (!n) return undefined;
  return memo(idEcrou(m), (id) =>
    produit(id, `${n.label} (2 écrous par tirant)`, n.cosmac, n.marque, `Réf. ${n.ref} • Filetage M${m}`, 'Catalogue Chauffage Collectif 2026-2027', 'p. 325'),
  );
}

function pTige(m: number): Product | undefined {
  const t = THREADED_RODS[m];
  if (!t) return undefined;
  return memo(idTige(m, t.cosmac), (id) => {
    const p = produit(id, t.label, t.cosmac, t.marque, `Longueur 1 m • Filetage M${m} • À recouper à la longueur du tirant`, 'Catalogue Chauffage Collectif 2026-2027', 'p. 324');
    if (m === 24) {
      p.status = 'to_confirm';
      p.source = { doc: 'Catalogue Cosmac 2014 — boulonnerie', note: 'Code absent du catalogue 2026-2027 : à vérifier avant commande.' };
    }
    return p;
  });
}

/** Vis ou boulon : à confirmer seulement si le code n'est pas dans le catalogue 2026-2027. */
function pAttache(id: string, designation: string, b: BoulonZingue, detail: string): Product {
  return memo(id, (pid) => {
    const p = produit(
      pid, designation, b.cosmac || CLE_COMPLETER, 'LM Fixations',
      `Classe TH 6.8 • ${b.dim}${b.ref ? ` • Réf. ${b.ref}` : ''} • ${detail}`,
      'Catalogue Chauffage Collectif 2026-2027', 'p. 324',
    );
    if (b.ancien) {
      p.status = 'to_confirm';
      p.source = { doc: 'Catalogue Cosmac 2014 — boulonnerie', note: 'Code absent du catalogue 2026-2027 : à vérifier avant commande.' };
    }
    return p;
  });
}

function pVisLug(dn: number, pn: Pn): { produit: Product; regle: BoulonZingue; trous: number } | undefined {
  const regle = LUG_SCREWS[dn]?.[pn];
  if (!regle) return undefined;
  const trous = trousParBride(dn, pn);
  const produit_ = pAttache(
    idVisLug(regle),
    `Vis H zinguée TH 6.8 ${regle.dim}`,
    regle,
    'Montage sur oreilles taraudées',
  );
  return { produit: produit_, regle, trous };
}

function pBoulon(dn: number, pn: Pn): { produit: Product; regle: BoulonZingue; trous: number } | undefined {
  const regle = STANDARD_FLANGE_BOLTS[dn]?.[pn];
  if (!regle) return undefined;
  const trous = trousParBride(dn, pn);
  const produit_ = pAttache(
    idBoulon(regle.cosmac),
    `Boulon zingué TH 6.8 ${regle.dim}`,
    regle,
    'Assemblage de brides',
  );
  return { produit: produit_, regle, trous };
}

function pRincage(r: { cosmac: string; ref: string; label: string }): Product {
  return memo(idRincage(r.cosmac), (id) =>
    produit(id, r.label, r.cosmac, 'EZfitt', `Réf. ${r.ref} • Boisseau sphérique mâle / femelle, poignée plate rouge`, 'Catalogue Chauffage Collectif 2026-2027', 'p. 266'),
  );
}

/** Recherche d'un produit généré par le module (pour le listing). */
export function produitVanne(id: string): Product | undefined {
  const p = CATALOGUE.get(id);
  if (p) return p;
  // Les équipements peuvent être recréés à partir de leur identifiant.
  const m = /^van:([^:]+):(\d+)$/.exec(id);
  const eq = m ? equipementDe(m[1]) : undefined;
  return eq && m ? produitEquipement(eq, Number(m[2])) : undefined;
}

// ---------- Règles de kit (A à E) ----------

export type Besoin = {
  produit: Product;
  /** Quantité pour 1 poste (1 vanne) : à multiplier par la quantité du choix. */
  qteUnitaire: number;
  note?: string;
};

export type LigneKit = {
  libelle: string;
  reference: string;
  marque: string;
  /** Quantité pour 1 poste. */
  qteUnitaire: number;
  /** Quantité totale pour le poste (qteUnitaire × quantité). */
  qteTotale: number;
  infobulle?: string;
  aCompleter?: boolean;
};

/**
 * Bride demandée si elle existe à ce DN et à ce perçage. Sinon collerette 11/B1, ou bride plate en PN10
 * à partir du DN200. En DN300 PN10 aucune bride n'existe : la ligne reste « À compléter ».
 */
export function brideRetenue(bride: BrideType, dn: number, pn: Pn): { type: BrideType; substitut: boolean } {
  if (brideItem(bride, dn, pn)) return { type: bride, substitut: false };
  const repli = (['collerette_11B1', 'plate_01A'] as BrideType[]).find((t) => brideItem(t, dn, pn));
  return repli ? { type: repli, substitut: true } : { type: bride, substitut: false };
}

/** Trous de la bride retenue : au DN65, 8 trous sauf bride taraudée BSP (4). */
const trousBride = (type: BrideType, dn: number, pn: Pn): number =>
  brideItem(type, dn, pn)?.trous ?? (dn === 65 ? 8 : trousParBride(dn, pn));

/** Dimension réelle du tirant livré, lue dans sa référence : ADX16130Z = 16x130. */
const dimTirant = (ref: string): string => ref.replace(/^ADX(\d{2})(\d{3})Z$/, '$1x$2');

const dnTirant = (dn: number): number | undefined => {
  const cles = Object.keys(WAFER_TIE_RODS).map(Number).sort((a, b) => a - b);
  if (cles.includes(dn)) return dn;
  const bas = cles.filter((d) => d <= dn);
  return bas.length ? bas[bas.length - 1] : cles[0];
};

/** Accessoires générés automatiquement pour un choix (règles A à E). */
export function besoins(x: ChoixVanne): Besoin[] {
  const eq = equipementDe(x.equipementId);
  const variante = eq?.variantes.find((v) => v.dn === x.dn) ?? eq?.variantes[0];
  const vanne = eq && variante ? produitEquipement(eq, variante.dn) : undefined;
  if (!eq || !vanne || !variante) return [];
  const dn = variante.dn;
  const out: Besoin[] = [{ produit: vanne, qteUnitaire: 1 }];

  // Cas A : produit taraudé, aucun kit.
  if (!x.avecKit || eq.montage === 'THREADED') return out;

  const pn = pnEffectif(dn, x.pn, eq.pnFixe);

  // Brides : 2 par vanne (1 par côté).
  const { type: bride, substitut } = brideRetenue(x.bride, dn, pn);
  const notesBride = [
    substitut ? `Bride ${BRIDES_LABELS[x.bride]} indisponible en DN ${dn}${dn >= 200 ? ` ${pn}` : ''} : ${BRIDES_LABELS[bride]} retenue` : '2 brides (1 par côté)',
    bride === 'collerette_11B1' && dn === 200 && pn === 'PN16' ? 'À confirmer : la page 324 indique 8 trous pour F31309, 12 attendus en PN16' : '',
  ];
  out.push({ produit: pBride(bride, dn, pn), qteUnitaire: 2, note: notesBride.filter(Boolean).join(' • ') });

  const ajouterTirants = (): void => {
    const d = dnTirant(dn);
    const regle = d != null ? WAFER_TIE_RODS[d][pn] ?? WAFER_TIE_RODS[d].PN16 : undefined;
    if (!regle) return;
    // DN65 : le tableau p. 262 indique 4 ou 8 tirants, selon les trous de la bride.
    const nb = dn === 65 ? trousBride(bride, dn, pn) : regle.qty;
    const dim = dimTirant(regle.ref);
    const manque = Number(regle.dim.split('x')[1]) - Number(dim.split('x')[1]);
    const aConfirmer = [
      manque > 0 ? `À confirmer : tirant de ${manque} mm plus court que le ${regle.dim} prévu en DN ${dn}` : '',
      eq.montage === 'WAFER_CHECK_VALVE' ? `À confirmer : longueur prévue pour une vanne papillon, à vérifier avec l’épaisseur du clapet DN ${dn}` : '',
    ].filter(Boolean).map((t) => ` • ${t}`).join('');
    if (x.tirantsFiletes && THREADED_RODS[regle.m]) {
      const tige = pTige(regle.m);
      if (tige) {
        out.push({
          produit: tige,
          qteUnitaire: nb,
          note: `DN ${dn} : ${nb} par équipement, à recouper (tirant ${regle.dim})${eq.montage === 'WAFER_CHECK_VALVE' ? aConfirmer : ''}`,
        });
      }
    } else {
      out.push({
        produit: pTirant(regle.cosmac, dim, regle.ref),
        qteUnitaire: nb,
        note: `DN ${dn} : ${nb} par équipement${x.tirantsFiletes ? ', tige filetée indisponible' : ''}${aConfirmer}`,
      });
    }
    const ecrou = pEcrou(regle.m);
    if (ecrou) {
      out.push({
        produit: ecrou,
        qteUnitaire: nb * 2,
        note: '2 écrous par tirant',
      });
    }
  };

  switch (eq.montage) {
    case 'WAFER_LUG_CENTERING':
      // Cas B : 2 brides + tirants + écrous, 0 joint (manchette EPDM de la vanne).
      ajouterTirants();
      break;
    case 'LUG_TAPPED': {
      // Cas C : 2 brides + vis H (une vis par trou et par côté), 0 joint.
      const vis = pVisLug(dn, pn);
      const trousVis = trousBride(bride, dn, pn);
      if (vis) {
        out.push({
          produit: vis.produit,
          qteUnitaire: trousVis * 2,
          note: `DN ${dn} ${libellePn(dn, pn)} : ${trousVis * 2} par équipement (${trousVis} par côté)${vis.regle.alerte ? ` • À confirmer : ${vis.regle.alerte}` : ''}`,
        });
      }
      break;
    }
    case 'WAFER_CHECK_VALVE':
      // Cas E : 2 brides + 2 joints ACS rose (retirables) + tirants et écrous.
      if (x.jointsSandwich) {
        out.push({ produit: pJoint(dn), qteUnitaire: 2, note: '2 joints fibre ACS rose 2 mm (1 par bride)' });
      }
      ajouterTirants();
      break;
    default: {
      // Cas D : 2 brides + 2 joints fibre ACS rose + boulons TH 6.8 pour les 2 brides.
      out.push({
        produit: pJoint(dn),
        qteUnitaire: 2,
        note: JOINTS_ACS_ROSE[dn] ? '2 joints fibre ACS rose 2 mm (1 par bride)' : 'Code Cosmac à compléter',
      });
      const boulon = pBoulon(dn, pn);
      if (boulon) {
        out.push({
          produit: boulon.produit,
          qteUnitaire: boulon.trous * 2,
          note: `DN ${dn} ${libellePn(dn, pn)} : ${boulon.trous * 2} par équipement (${boulon.trous} par bride)${boulon.regle.alerte ? ` • À confirmer : ${boulon.regle.alerte}` : ''}`,
        });
      }
      if (eq.optionRincage && x.robinetRincage && dn >= 50) {
        const r = rinçagePourDn(dn);
        out.push({
          produit: pRincage(r),
          qteUnitaire: 1,
          note: `Robinet de rinçage pour filtre DN ${dn} (DN50 à DN100 : 1/2", DN125 et plus : 3/4")`,
        });
      }
    }
  }
  return out;
}

/** Aperçu du kit pour 1 poste : lignes affichées dans le configurateur. */
export function apercuKit(x: ChoixVanne): LigneKit[] {
  const eq = equipementDe(x.equipementId);
  if (!eq) return [];
  const qty = Math.max(1, x.qty);
  const lignes: LigneKit[] = besoins(x).map((b) => ({
    libelle: b.produit.designation,
    reference: b.produit.reference,
    marque: b.produit.manufacturer,
    qteUnitaire: b.qteUnitaire,
    qteTotale: b.qteUnitaire * qty,
    infobulle: b.note,
    aCompleter: b.produit.reference === CLE_COMPLETER,
  }));

  // Ligne « 0 × Joint » : étanchéité assurée sans joint (manchette EPDM ou joint intégré).
  const jointZero = JOINT_SANS[eq.montage];
  if (x.avecKit && jointZero && !(eq.montage === 'WAFER_CHECK_VALVE' && x.jointsSandwich)) {
    lignes.splice(2, 0, {
      libelle: 'Joint',
      reference: '—',
      marque: '',
      qteUnitaire: 0,
      qteTotale: 0,
      infobulle: jointZero,
    });
  }
  return lignes;
}

/** Lignes générées pour le listing, quantités agrégées par produit. */
export function genererVannes(liste: ChoixVanne[]): GeneratedLine[] {
  const agg = new Map<string, { qty: number; note?: string }>();
  for (const x of liste) {
    const q = Math.max(1, Math.floor(x.qty) || 1);
    for (const b of besoins(x)) {
      const cur = agg.get(b.produit.id);
      if (cur) {
        cur.qty += b.qteUnitaire * q;
        if (b.note && !(cur.note ?? '').split(' ; ').includes(b.note)) cur.note = [cur.note, b.note].filter(Boolean).join(' ; ');
      } else {
        agg.set(b.produit.id, { qty: b.qteUnitaire * q, note: b.note });
      }
    }
  }
  return [...agg.entries()].map(([productId, v]) => ({ productId, qty: v.qty, note: v.note }));
}

/** Libellé de configuration enregistré sur les lignes du module. */
export function configLabelVannes(liste: ChoixVanne[]): string {
  const n = liste.reduce((s, x) => s + Math.max(1, Math.floor(x.qty) || 1), 0);
  return `${liste.length} choix • ${n} équipement${n > 1 ? 's' : ''}`;
}

const avecBrides = (x: ChoixVanne): boolean => x.avecKit && (equipementDe(x.equipementId)?.montage ?? 'THREADED') !== 'THREADED';

/** Alertes affichées sur le listing. */
export function alertesVannes(liste: ChoixVanne[]): string[] {
  const out: string[] = [];
  let aCompleter = 0;
  if (liste.some((x) => avecBrides(x) && x.dn >= 300 && pnEffectif(x.dn, x.pn, equipementDe(x.equipementId)?.pnFixe) === 'PN10')) {
    out.push('DN300 en PN10 : le catalogue n’a pas de bride PN10 à ce diamètre, à demander au fournisseur.');
  }
  if (liste.some((x) => avecBrides(x) && x.dn === 65 && equipementDe(x.equipementId)?.montage === 'FLANGED_STANDARD')) {
    out.push('DN65 à brides : 8 boulons comptés comme dans le tableau p. 262. Si l’équipement a 8 trous par bride, il en faut 16.');
  }
  for (const x of liste) {
    for (const b of besoins(x)) {
      if (b.produit.reference === CLE_COMPLETER) aCompleter += 1;
    }
  }
  if (aCompleter > 0) {
    out.push(`${aCompleter} ligne(s) « Vannes et équipements » sans code Cosmac : à compléter avant chiffrage.`);
  }
  return [...new Set(out)];
}

/** Brides, joints ACS rose et boulons : repris par les modules circulateurs et régulation. */
export { pBride, pBoulon, pJoint };

/** Tirants et écrous d'une vanne papillon à oreilles de centrage (jamais de joint). */
export function fixationPapillon(bride: BrideType, dn: number, pn: Pn): { tirant: Product; ecrou?: Product; nb: number } | undefined {
  const regle = WAFER_TIE_RODS[dn]?.[pn];
  if (!regle) return undefined;
  const nb = dn === 65 ? trousBride(bride, dn, pn) : regle.qty;
  return { tirant: pTirant(regle.cosmac, dimTirant(regle.ref), regle.ref), ecrou: pEcrou(regle.m), nb };
}

/** Vis d'une vanne papillon à oreilles taraudées : nombre par côté (jamais de joint). */
export function visPapillon(bride: BrideType, dn: number, pn: Pn): { produit: Product; nb: number } | undefined {
  const vis = pVisLug(dn, pn);
  return vis && { produit: vis.produit, nb: trousBride(bride, dn, pn) };
}

// ---------- Vue 3D ----------

/** Paramètres de la vue 3D, tirés du même kit que le listing. */
export function vue3D(x: ChoixVanne): { params: Params3D; etiquettes: Etiquette3D[] } | null {
  const eq = equipementDe(x.equipementId);
  const variante = eq?.variantes.find((v) => v.dn === x.dn) ?? eq?.variantes[0];
  if (!eq || !variante) return null;
  const dn = variante.dn;
  const kit = besoins(x);
  const trouver = (prefixe: string): Besoin | undefined => kit.find((b) => b.produit.id.startsWith(prefixe));
  const fixation = trouver('van-tirant:') ?? trouver('van-tige:') ?? trouver('van-boulon:') ?? trouver('van-vis-lug:');
  const joint = trouver('van-joint');
  const ecrou = trouver('van-ecrou:');
  const brideB = trouver('van-bride:');
  const pn = pnEffectif(dn, x.pn, eq.pnFixe);
  const type = brideRetenue(x.bride, dn, pn).type;
  const taraude = eq.montage === 'THREADED';
  const texte = `${eq.id} ${eq.nom} ${eq.caracteristiques}`.toLowerCase();
  const forme: Params3D['forme'] =
    eq.famille === 'papillons' ? 'papillon'
    : eq.famille === 'sphere' ? 'sphere'
    : eq.famille === 'soupape' ? (texte.includes('opercule') ? 'opercule' : 'soupape')
    : eq.famille === 'filtres' ? 'filtre'
    : eq.famille === 'manchettes' ? 'manchette'
    : eq.montage === 'WAFER_CHECK_VALVE' ? (texte.includes('double') ? 'double' : 'simple')
    : 'clapet';
  const corps = taraude
    ? (/inox cf8m|corps inox/.test(texte) ? 0xc4cad1 : /bronze/.test(texte) ? 0xb0703c : /fonte/.test(texte) ? 0x1f66b5 : 0xc79a45)
    : /noire/.test(texte) ? 0x23282f
    : forme === 'simple' ? 0xb4bcc5
    : forme === 'manchette' ? 0x4b535d
    : 0x1a55b8;
  const parCote = fixation ? fixation.qteUnitaire / (eq.montage === 'FLANGED_STANDARD' || eq.montage === 'LUG_TAPPED' ? 2 : 1) : 4;
  const diametre = /M(\d{2})/.exec(fixation?.produit.designation ?? '')?.[1] ?? /Ø (\d{2})x/.exec(fixation?.produit.designation ?? '')?.[1];
  const params: Params3D = {
    forme,
    montage: eq.montage,
    commande: eq.sousFamille === 'motorisee' ? 'moteur' : /réducteur manuel$/.test(eq.caracteristiques.toLowerCase()) || (/réducteur/.test(texte) && dn >= 200) || dn >= 250 ? 'reducteur' : 'levier',
    dn,
    tube: EQUIVALENCE_PAR_DN[dn]?.outerMm ?? dn * 1.1,
    corps,
    obturateur: /papillon inox 316|battant inox|inox/.test(texte) || forme === 'sphere' ? 0xd5dbe1 : 0x3a4652,
    kit: x.avecKit && !taraude,
    joints: Boolean(joint),
    bride: type,
    trous: trousBride(type, dn, pn),
    fixations: parCote,
    filetage: Number(diametre ?? (dn <= 25 ? 12 : 16)),
  };
  const ligne = (ancre: Etiquette3D['ancre'], b: Besoin | undefined, nom: string): Etiquette3D[] =>
    b ? [{ ancre, code: b.produit.reference, texte: `${b.qteUnitaire} ${nom}` }] : [];
  const nomFix = trouver('van-tirant:') ? 'tirants' : trouver('van-tige:') ? 'tiges filetées' : trouver('van-boulon:') ? 'boulons' : 'vis';
  return {
    params,
    etiquettes: [
      ...ligne('vanne', kit[0], `équipement DN ${dn}`),
      ...ligne('bride', brideB, 'brides'),
      ...ligne('joint', joint, 'joints ACS rose'),
      ...ligne('fixation', fixation, nomFix),
      ...ligne('ecrou', ecrou, 'écrous'),
    ],
  };
}
