export type RubisAttributes = {
  type: 'i' | 'si';
  modele: string;
  serie: string;
  kw_80: number;
  kw_70: number;
  kw_65: number;
  m3h_80: number;
  m3h_70: number;
  m3h_65: number;
  circulateurs_primaires: number;
  circulateurs_secondaires: number;
};

export type BallonAttributes = {
  gamme: string;
  litres: number;
  ouverture: 'bride' | 'trou';
  jaquette: 'souple' | 'tolee' | 'integree';
};

export type RubisVariant = {
  code: string;
  reference: string;
  designation: string;
  attributes: RubisAttributes;
};

export type BallonVariant = {
  code: string;
  reference: string;
  designation: string;
  attributes: BallonAttributes;
};
