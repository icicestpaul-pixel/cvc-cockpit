export type SourceRef = {
  doc: string;
  ref?: string;
  note?: string;
};

export type ProductStatus = 'confirmed' | 'to_confirm';

export type ProductKind =
  | 'equipement'
  | 'fumisterie'
  | 'hydraulique'
  | 'regulation'
  | 'condensats';

export type Product = {
  id: string;
  manufacturer: string;
  designation: string;
  reference: string;
  kind: ProductKind;
  category?: string;
  unit: string;
  characteristics?: string;
  status: ProductStatus;
  source: SourceRef;
  priceHt?: number | null;
};

export type LineOrigin =
  | { moduleId: string; moduleLabel: string; configLabel: string; rule?: string }
  | { manual: true };

export type BomLine = {
  key: string;
  productId?: string;
  manufacturer: string;
  designation: string;
  reference: string;
  characteristics?: string;
  qty: number;
  unit: string;
  note?: string;
  status: ProductStatus;
  source?: SourceRef;
  origin: LineOrigin;
  manual: boolean;
  touched: boolean;
  removed: boolean;
  obsolete?: boolean;
};

export type ProjectStatus = 'brouillon' | 'envoye' | 'accepte' | 'refuse';

export type Project = {
  name: string;
  client: string;
  lines: BomLine[];
  status: ProjectStatus;
  discountPct: number;
};

export type GeneratedLine = {
  productId: string;
  qty: number;
  note?: string;
};
