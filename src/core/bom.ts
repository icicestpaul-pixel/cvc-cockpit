import type { BomLine, GeneratedLine, Product, Project } from './types';

export type GenerateContext = {
  moduleId: string;
  moduleLabel: string;
  configLabel: string;
};

export function lineFromProduct(
  key: string,
  product: Product,
  qty: number,
  origin: BomLine['origin'],
  note?: string,
): BomLine {
  return {
    key,
    productId: product.id,
    manufacturer: product.manufacturer,
    designation: product.designation,
    reference: product.reference,
    characteristics: product.characteristics,
    qty,
    unit: product.unit,
    note,
    status: product.status,
    source: product.source,
    origin,
    manual: false,
    touched: false,
    removed: false,
  };
}

/**
 * Recalcule les lignes générées par un module.
 * - Les lignes manuelles et celles des autres modules sont conservées.
 * - Une quantité modifiée à la main n'est jamais écrasée.
 * - Une ligne supprimée à la main reste marquée "supprimée" et n'est pas recréée.
 * - Une ligne modifiée à la main qui n'est plus générée est conservée et marquée "obsolète".
 */
export function mergeGenerated(
  existing: BomLine[],
  generated: GeneratedLine[],
  lookup: (productId: string) => Product | undefined,
  ctx: GenerateContext,
): BomLine[] {
  const prevAuto = new Map(
    existing
      .filter((l) => !l.manual && !('manual' in l.origin) && l.origin.moduleId === ctx.moduleId)
      .map((l) => [l.key, l]),
  );
  const untouched = existing.filter(
    (l) => l.manual || 'manual' in l.origin || l.origin.moduleId !== ctx.moduleId,
  );

  const origin = {
    moduleId: ctx.moduleId,
    moduleLabel: ctx.moduleLabel,
    configLabel: ctx.configLabel,
  };
  const out: BomLine[] = [];
  const seen = new Set<string>();

  for (const g of generated) {
    const product = lookup(g.productId);
    if (!product) continue;
    const key = `${ctx.moduleId}:${g.productId}`;
    if (seen.has(key)) continue;
    seen.add(key);

    const prev = prevAuto.get(key);
    const line = lineFromProduct(
      key,
      product,
      g.qty,
      { ...origin, rule: g.note },
      g.note,
    );
    if (prev) {
      line.qty = prev.touched ? prev.qty : g.qty;
      line.touched = prev.touched;
      line.removed = prev.removed;
    }
    out.push(line);
  }

  for (const [key, prev] of prevAuto) {
    if (!seen.has(key) && (prev.touched || prev.removed)) {
      out.push({ ...prev, obsolete: true });
    }
  }

  return [...untouched, ...out];
}

export function setQty(lines: BomLine[], key: string, qty: number): BomLine[] {
  const clean = Number.isFinite(qty) ? Math.max(0, qty) : 0;
  return lines.map((l) =>
    l.key === key ? { ...l, qty: clean, touched: true } : l,
  );
}

export function toggleRemoved(lines: BomLine[], key: string): BomLine[] {
  return lines.map((l) => (l.key === key ? { ...l, removed: !l.removed } : l));
}

export function removeManualLine(lines: BomLine[], key: string): BomLine[] {
  return lines.filter((l) => !(l.manual && l.key === key));
}

export function addManualLine(
  lines: BomLine[],
  input: { designation: string; reference: string; qty: number; unit: string; note?: string },
): BomLine[] {
  const key = `manual:${Date.now()}:${Math.random().toString(36).slice(2, 7)}`;
  const line: BomLine = {
    key,
    manufacturer: 'Ajout manuel',
    designation: input.designation.trim(),
    reference: input.reference.trim(),
    qty: input.qty,
    unit: input.unit.trim() || 'U',
    note: input.note?.trim() || undefined,
    status: 'confirmed',
    origin: { manual: true },
    manual: true,
    touched: false,
    removed: false,
  };
  return [...lines, line];
}

export function emptyProject(): Project {
  return { name: '', client: '', lines: [], status: 'brouillon', discountPct: 0 };
}
