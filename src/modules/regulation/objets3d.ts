import type { Objet3D } from '../pompes/moteur3d';
import { construireAppareil, vueAppareil } from './appareils3d';
import type { Appareil, Servo, Vanne } from './donnees';
import { construireVanne } from './vannes3d';

const TAILLE = (dn: number): number => (dn <= 25 ? 25 : dn <= 50 ? 50 : dn <= 100 ? 80 : 150);

export const objetVanne = (v: Vanne, s?: Servo): Objet3D => ({
  id: `${v.id}|${s?.id ?? ''}`, cle: `v-${v.gamme}-${v.integre ? 'i' : s?.serie ?? ''}-${TAILLE(v.dn)}`, recul: 1.1, construire: () => construireVanne(v, s),
  // Écoulement presque de face : les deux entrées et la sortie se lisent d'un coup.
  vue: (mode) => (v.voies === 3 && v.forme.startsWith('sphere') ? { a: 0.55, b: 1.02 } : mode === 'eau' ? { a: 0.28, b: 1.36 } : mode === 'eclate' ? { a: 0.62, b: 1.24 } : { a: 0.52, b: 1.24 }),
});
export const objetAppareil = (x: Appareil): Objet3D => ({
  id: x.id, cle: `a-${x.forme}-${x.forme === 'servo' || x.groupe === 'synco' ? x.ref.slice(0, 3) : x.marque}`, recul: 1.12, construire: () => construireAppareil(x), vue: () => vueAppareil(x),
});
