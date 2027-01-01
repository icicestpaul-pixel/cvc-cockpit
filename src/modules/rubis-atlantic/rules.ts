import type { GeneratedLine } from '../../core/types';
import type { Catalog } from '../chaudieres-atlantic/catalogDb';
import type { BoilerAnswers } from '../chaudieres-atlantic/rules';
import type { RubisAttributes, RubisVariant } from './types';

export type RubisType = 'i' | 'si';
export type RubisTemperature = 80 | 70 | 65;

export type RubisAnswers = {
  type: RubisType;
  modele: string;
  temperature: RubisTemperature;
  puissanceEcs: number | null;
  circulateursPrimaires: 1 | 2;
  circulateursSecondaires: 0 | 1 | 2;
  qty: number;
  ballonFourni: boolean;
  ballonCode: string | null;
  ballonQty: number;
  kitEco: boolean;
  kitSurveillance: boolean;
  kitBouclage: boolean;
};

export const DEFAULT_RUBIS: RubisAnswers = {
  type: 'i',
  modele: '006',
  temperature: 80,
  puissanceEcs: null,
  circulateursPrimaires: 1,
  circulateursSecondaires: 0,
  qty: 1,
  ballonFourni: true,
  ballonCode: null,
  ballonQty: 1,
  kitEco: false,
  kitSurveillance: false,
  kitBouclage: false,
};

export type RubisCirculatorChoice = {
  primaires: 1 | 2;
  secondaires: 0 | 1 | 2;
  label: string;
};

export function rubisCirculatorChoices(type: RubisType): RubisCirculatorChoice[] {
  if (type === 'i') {
    return [
      { primaires: 1, secondaires: 0, label: '1 circulateur primaire' },
      { primaires: 2, secondaires: 0, label: '2 circulateurs primaires' },
    ];
  }
  return [
    { primaires: 1, secondaires: 1, label: '1 primaire + 1 secondaire' },
    { primaires: 2, secondaires: 1, label: '2 primaires + 1 secondaire' },
    { primaires: 2, secondaires: 2, label: '2 primaires + 2 secondaires' },
  ];
}

/** Code de la variante Rubis Evo correspondant aux choix. */
export function rubisCode(a: Pick<RubisAnswers, 'type' | 'modele' | 'circulateursPrimaires' | 'circulateursSecondaires'>): string {
  const suffix =
    a.type === 'i'
      ? `p${a.circulateursPrimaires}`
      : `p${a.circulateursPrimaires}s${a.circulateursSecondaires}`;
  return `rubis-${a.type}-${a.modele}-${suffix}`;
}

export function rubisVariant(
  a: Pick<RubisAnswers, 'type' | 'modele' | 'circulateursPrimaires' | 'circulateursSecondaires'>,
  catalog: Catalog | null,
): RubisVariant | undefined {
  if (!catalog) return undefined;
  return catalog.rubis.find((r) => r.code === rubisCode(a));
}

/** Remet les choix Rubis en cohérence avec le catalogue. */
export function normalizeRubisAnswers(a: RubisAnswers, catalog: Catalog | null): RubisAnswers {
  const next: RubisAnswers = { ...a };
  next.temperature = ([80, 70, 65] as RubisTemperature[]).includes(next.temperature)
    ? next.temperature
    : 80;
  next.qty = Math.min(4, Math.max(1, Math.round(Number(next.qty) || 1)));
  next.ballonQty = Math.min(4, Math.max(1, Math.round(Number(next.ballonQty) || 1)));
  next.puissanceEcs =
    next.puissanceEcs != null && Number.isFinite(Number(next.puissanceEcs)) && Number(next.puissanceEcs) > 0
      ? Number(next.puissanceEcs)
      : null;

  if (next.type !== 'i' && next.type !== 'si') next.type = 'i';

  const validCirculators = rubisCirculatorChoices(next.type).some(
    (c) => c.primaires === next.circulateursPrimaires && c.secondaires === next.circulateursSecondaires,
  );
  if (!validCirculators) {
    next.circulateursPrimaires = 1;
    next.circulateursSecondaires = next.type === 'si' ? 1 : 0;
  }

  if (catalog) {
    const ofType = catalog.rubis.filter((r) => r.attributes.type === next.type);
    if (!ofType.some((r) => r.attributes.modele === next.modele)) {
      next.modele = ofType[0]?.attributes.modele ?? next.modele;
    }
    if (next.type === 'si' && next.ballonFourni) {
      if (!next.ballonCode || !catalog.ballons.some((b) => b.code === next.ballonCode)) {
        next.ballonCode = catalog.ballons[0]?.code ?? null;
      }
    }
    if (next.type === 'i') {
      next.ballonCode = null;
    }
  }
  return next;
}

/** Potentiel du Rubis à la température primaire choisie. */
export function rubisKwAt(
  a: Pick<RubisAnswers, 'type' | 'modele' | 'circulateursPrimaires' | 'circulateursSecondaires' | 'temperature'>,
  catalog: Catalog | null,
): number | null {
  const v = rubisVariant(a, catalog);
  if (!v) return null;
  const key = (`kw_${a.temperature}` as keyof RubisAttributes) as 'kw_80' | 'kw_70' | 'kw_65';
  const kw = v.attributes[key];
  return typeof kw === 'number' ? kw : null;
}

export function rubisPowerKw(a: RubisAnswers, catalog: Catalog | null): number | null {
  const kw = rubisKwAt(a, catalog);
  return kw == null ? null : Math.round(kw * a.qty * 100) / 100;
}

export function boilerPowerKw(a: BoilerAnswers | null): number | null {
  return a ? a.kW * a.qty : null;
}

export function rubisConfigLabel(a: RubisAnswers): string {
  return a.type === 'i'
    ? `Rubis Evo ${a.modele} — instantané — ${a.circulateursPrimaires} primaire(s)`
    : `Rubis Evo ${a.modele} — semi-instantané / semi-accumulé — ${a.circulateursPrimaires} primaire(s), ${a.circulateursSecondaires} secondaire(s)`;
}

export function generateRubisWarnings(a: RubisAnswers): string[] {
  const out: string[] = [];
  if (a.type === 'si' && !a.ballonFourni) {
    out.push('Ballon ECS à prévoir');
  }
  return out;
}

/** Règles de génération du module Rubis Evo (ECS). */
export function generateRubisLines(a: RubisAnswers, catalog: Catalog | null): GeneratedLine[] {
  const out = new Map<string, GeneratedLine>();
  const push = (productId: string, n: number, note?: string): void => {
    if (n <= 0) return;
    const prev = out.get(productId);
    if (prev) out.set(productId, { ...prev, qty: prev.qty + n });
    else out.set(productId, { productId, qty: n, note });
  };

  push(rubisCode(a), a.qty, rubisConfigLabel(a));

  if (a.type === 'si' && a.ballonFourni && a.ballonCode) {
    push(a.ballonCode, a.ballonQty);
  }

  // Un kit de chaque par Rubis Evo.
  if (a.kitEco) push('rubis-kit-eco', a.qty, '1 kit par Rubis Evo.');
  if (a.kitSurveillance) push('rubis-kit-surveillance', a.qty, '1 kit par Rubis Evo.');
  if (a.kitBouclage) push('rubis-kit-bouclage', a.qty, '1 kit par Rubis Evo.');

  void catalog;
  return [...out.values()];
}
