import type { GeneratedLine, Product } from '../../core/types';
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
export const pnEffectif = (dn: number, pn: Pn): Pn => (dn >= 200 ? pn : 'PN10');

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
const idBride = (bride: BrideType, dn: number): string => `van-bride:${bride}:${dn}`;
const idJoint = (dn: number): string => `van-joint-acs:${dn}`;
const idJointACloturer = (dn: number): string => `van-joint-acs-completer:${dn}`;
const idTirant = (cosmac: string, dim: string): string => `van-tirant:${cosmac}:${dim}`;
const idEcrou = (m: number): string => `van-ecrou:${m}`;
const idTige = (m: number, cosmac: string): string => `van-tige:${m}:${cosmac}`;
const idVisLug = (dn: number, pn: Pn): string => `van-vis-lug:${dn}:${pn}`;
const idBoulon = (dn: number, pn: Pn): string => `van-boulon:${dn}:${pn}`;
const idRincage = (cosmac: string): string => `van-rincage:${cosmac}`;

/** Produit d'un équipement et d'un diamètre. */
export function produitEquipement(eq: Equipement, dn: number): Product | undefined {
  const v = eq.variantes.find((x) => x.dn === dn);
  if (!v) return undefined;
  return memo(idEquipement(eq.id, dn), (id) => {
    const p = produit(
      id,
      `${eq.nom} — DN ${dn}`,
      v.cosmac || CLE_COMPLETER,
      eq.marque,
      `${eq.caracteristiques}${v.ref ? ` • Réf. fournisseur ${v.ref}` : ''}${v.cosmac ? '' : ' • Code Cosmac à compléter'}`,
      'Catalogue COSMAC',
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

function pBride(bride: BrideType, dn: number): Product | undefined {
  const fam = FLANGES_CATALOG[bride];
  const item = fam.items[dn];
  if (!item) return undefined;
  return memo(idBride(bride, dn), (id) =>
    produit(id, `${fam.label} — DN ${dn}`, item.cosmac, fam.marque, `Réf. ${item.ref} • PN ${item.pn}`, 'Catalogue COSMAC', 'p. 324'),
  );
}

function pJoint(dn: number): Product {
  const j = JOINTS_ACS_ROSE[dn];
  if (!j) {
    return memo(idJointACloturer(dn), (id) =>
      produit(id, `Joint fibre ACS rose 2 mm DN${dn} (code Cosmac à compléter)`, CLE_COMPLETER, 'Nord Picardie Joints', `Joint fibre ACS rose 2 mm DN${dn}`, 'Catalogue COSMAC'),
    );
  }
  return memo(idJoint(dn), (id) =>
    produit(id, j.label, j.cosmac, 'Nord Picardie Joints', `Réf. ${j.ref} • Ø ${j.dim} mm`, 'Catalogue COSMAC', 'p. 326'),
  );
}

function pTirant(cosmac: string, dim: string, ref: string): Product {
  return memo(idTirant(cosmac, dim), (id) =>
    produit(id, `Tirant zingué Ø ${dim} — sans écrou`, cosmac, 'Plafometal', `Réf. ${ref} • Livré sans écrou`, 'Catalogue COSMAC', 'p. 325'),
  );
}

function pEcrou(m: number): Product | undefined {
  const n = NUTS_BY_M[m];
  if (!n) return undefined;
  return memo(idEcrou(m), (id) =>
    produit(id, `${n.label} (2 écrous par tirant)`, n.cosmac, n.marque, `Réf. ${n.ref} • Filetage M${m}`, 'Catalogue COSMAC', 'p. 325'),
  );
}

function pTige(m: number): Product | undefined {
  const t = THREADED_RODS[m];
  if (!t) return undefined;
  return memo(idTige(m, t.cosmac), (id) =>
    produit(id, t.label, t.cosmac, t.marque, `Longueur 1 m • Filetage M${m} • À recouper à la longueur du tirant`, 'Catalogue COSMAC'),
  );
}

/** Vis ou boulon Cosmac 2014 : diamètre et longueur à confirmer avant commande. */
function pAttache(id: string, designation: string, b: BoulonZingue, detail: string): Product {
  return memo(id, (pid) => {
    const p = produit(pid, designation, b.cosmac, 'LM Fixations', `Classe TH 6.8 • ${b.dim} • Réf. ${b.ref} • ${detail}${b.alerte ? ` • ${b.alerte}` : ''}`, 'Catalogue Cosmac 2014 — boulonnerie');
    p.status = 'to_confirm';
    p.source = {
      doc: 'Catalogue Cosmac 2014 — boulonnerie',
      note: 'Référence, diamètre et longueur issues du catalogue Cosmac 2014 (cohérents avec le perçage EN 1092-1) : à vérifier avant commande.',
    };
    return p;
  });
}

function pVisLug(dn: number, pn: Pn): { produit: Product; regle: BoulonZingue; trous: number } | undefined {
  const regle = LUG_SCREWS[dn]?.[pn];
  if (!regle) return undefined;
  const trous = trousParBride(dn, pn);
  const produit_ = pAttache(
    idVisLug(dn, pn),
    `Vis H zinguée TH 6.8 ${regle.dim} — montage oreilles taraudées DN ${dn}`,
    regle,
    `1 vis par trou et par côté de la vanne (${trous} trous par bride)`,
  );
  return { produit: produit_, regle, trous };
}

function pBoulon(dn: number, pn: Pn): { produit: Product; regle: BoulonZingue; trous: number } | undefined {
  const regle = STANDARD_FLANGE_BOLTS[dn]?.[pn];
  if (!regle) return undefined;
  const trous = trousParBride(dn, pn);
  const produit_ = pAttache(
    idBoulon(dn, pn),
    `Boulon zingué TH 6.8 ${regle.dim} — assemblage 2 brides DN ${dn} ${pn}`,
    regle,
    `1 boulon par trou et par bride (${trous} trous par bride)`,
  );
  return { produit: produit_, regle, trous };
}

function pRincage(r: { cosmac: string; label: string }): Product {
  return memo(idRincage(r.cosmac), (id) =>
    produit(id, r.label, r.cosmac, 'Sferaco', 'Robinet de rinçage sur filtre à brides • EZfitt', 'Catalogue COSMAC'),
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

/** Bride demandée si elle existe à ce DN, sinon collerette 11/B1. */
export function brideRetenue(bride: BrideType, dn: number): { type: BrideType; substitut: boolean } {
  if (FLANGES_CATALOG[bride].items[dn]) return { type: bride, substitut: false };
  return { type: 'collerette_11B1', substitut: true };
}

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

  const pn = pnEffectif(dn, x.pn);

  // Brides : 2 par vanne (1 par côté).
  const { type: bride, substitut } = brideRetenue(x.bride, dn);
  const brideProduit = pBride(bride, dn);
  if (brideProduit) {
    out.push({
      produit: brideProduit,
      qteUnitaire: 2,
      note: substitut
        ? `Bride ${BRIDES_LABELS[x.bride]} indisponible en DN ${dn} : bride à collerette 11/B1 retenue`
        : '2 brides (1 par côté)',
    });
  }

  const ajouterTirants = (noteMontage: string): void => {
    const d = dnTirant(dn);
    const regle = d != null ? WAFER_TIE_RODS[d][pn] ?? WAFER_TIE_RODS[d].PN16 : undefined;
    if (!regle) return;
    if (x.tirantsFiletes && THREADED_RODS[regle.m]) {
      const tige = pTige(regle.m);
      if (tige) {
        out.push({
          produit: tige,
          qteUnitaire: regle.qty,
          note: `${regle.qty} tiges de 1 m à recouper (longueur du tirant ${regle.dim})`,
        });
      }
    } else {
      out.push({
        produit: pTirant(regle.cosmac, regle.dim, regle.ref),
        qteUnitaire: regle.qty,
        note: `${noteMontage} • ${regle.qty} tirants ${regle.dim}${x.tirantsFiletes ? ' • tige filetée indisponible pour ce diamètre : tirants conservés' : ''}`,
      });
    }
    const ecrou = pEcrou(regle.m);
    if (ecrou) {
      out.push({
        produit: ecrou,
        qteUnitaire: regle.qty * 2,
        note: `2 écrous par tirant (${regle.qty} tirants M${regle.m})`,
      });
    }
  };

  switch (eq.montage) {
    case 'WAFER_LUG_CENTERING':
      // Cas B : 2 brides + tirants + écrous, 0 joint (manchette EPDM de la vanne).
      ajouterTirants('Vanne papillon à oreilles de centrage');
      break;
    case 'LUG_TAPPED': {
      // Cas C : 2 brides + vis H (une vis par trou et par côté), 0 joint.
      const vis = pVisLug(dn, pn);
      if (vis) {
        out.push({
          produit: vis.produit,
          qteUnitaire: vis.trous * 2,
          note: `Vis H TH 6.8 ${vis.regle.dim} : ${vis.trous} par bride × 2 côtés de la vanne`,
        });
      }
      break;
    }
    case 'WAFER_CHECK_VALVE':
      // Cas E : tirants traversants adaptés à l'épaisseur entre-brides, 0 joint par défaut.
      ajouterTirants('Clapet sandwich entre-brides');
      if (x.jointsSandwich) {
        out.push({ produit: pJoint(dn), qteUnitaire: 2, note: '2 joints fibre ACS rose 2 mm (option)' });
      }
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
          note: `${boulon.trous * 2} boulons ${boulon.regle.dim} pour les 2 brides (${boulon.trous} trous par bride, ${pn})`,
        });
      }
      if (eq.optionRincage && x.robinetRincage) {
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
        if (!cur.note && b.note) cur.note = b.note;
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

/** Alertes affichées sur le listing. */
export function alertesVannes(liste: ChoixVanne[]): string[] {
  const out: string[] = [];
  let aCompleter = 0;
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

/** Brides, joints ACS rose et boulons : repris par le module circulateurs. */
export { pBride, pBoulon, pJoint };
