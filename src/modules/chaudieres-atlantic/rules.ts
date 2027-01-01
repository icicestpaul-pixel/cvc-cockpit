import type { GeneratedLine } from '../../core/types';

type VfGroup = '35-60' | '70-100' | '120' | '150';

function varfreeGroup(kW: number): VfGroup {
  if (kW <= 60) return '35-60';
  if (kW <= 100) return '70-100';
  if (kW === 120) return '120';
  return '150';
}

export type Family = 'varmax' | 'varfree';
export type Piquages = '2/3' | '4';
export type Gas = '20' | '300';
export type Flue = 'B23' | 'B23P' | 'C13' | 'C33' | 'C53';
export type Gtc = 'none' | 'modbus' | 'lpb';

export type BoilerAnswers = {
  family: Family;
  kW: number;
  qty: number;
  piquages: Piquages;
  gas: Gas;
  flue: Flue;
  hydraulicKit: boolean;
  isolation: boolean;
  outdoorSensor: boolean;
  v3vCircuits: number;
  ecsSensor: boolean;
  gtc: Gtc;
  neutralise: boolean;
};

export const DEFAULT_ANSWERS: BoilerAnswers = {
  family: 'varmax',
  kW: 180,
  qty: 1,
  piquages: '2/3',
  gas: '20',
  flue: 'B23',
  hydraulicKit: true,
  isolation: false,
  outdoorSensor: true,
  v3vCircuits: 0,
  ecsSensor: false,
  gtc: 'none',
  neutralise: false,
};

/** Nombre maximum de circuits vanne 3 voies (tableau p. 179). */
export function maxV3vCircuits(family: Family): number {
  return family === 'varmax' ? 3 : 2;
}

/** Remet les réponses en cohérence quand un choix rend une option invalide. */
export function normalizeAnswers(a: BoilerAnswers): BoilerAnswers {
  const next = { ...a };
  next.qty = Math.min(4, Math.max(1, Math.round(next.qty)));
  next.v3vCircuits = Math.min(
    maxV3vCircuits(next.family),
    Math.max(0, Math.round(next.v3vCircuits)),
  );

  if (next.family === 'varfree') {
    next.piquages = '2/3';
    next.kW = Math.min(150, next.kW);
  } else {
    next.kW = Math.min(600, next.kW);
    // C13/C33 uniquement sur Varmax 2 120 à 225 kW
    if ((next.flue === 'C13' || next.flue === 'C33') && next.kW > 225) {
      next.flue = 'B23';
    }
  }
  return next;
}

export function flueOptions(a: BoilerAnswers): { id: Flue; label: string; hint: string }[] {
  const opts: { id: Flue; label: string; hint: string }[] = [
    { id: 'B23', label: 'Cheminée B23', hint: 'Tirage naturel' },
    { id: 'B23P', label: 'Cheminée B23P', hint: 'Conduit sous pression' },
  ];
  if (a.family === 'varmax') {
    if (a.kW <= 225) {
      opts.push({ id: 'C13', label: 'Ventouse C13', hint: 'Horizontale' });
      opts.push({ id: 'C33', label: 'Ventouse C33', hint: 'Verticale' });
    }
    opts.push({ id: 'C53', label: 'Ventouse C53', hint: 'Conduits dissociés' });
  } else {
    opts.push({ id: 'C13', label: 'Ventouse C13', hint: 'Horizontale' });
    opts.push({ id: 'C33', label: 'Ventouse C33', hint: 'Verticale' });
    opts.push({ id: 'C53', label: 'Ventouse C53', hint: 'Conduits dissociés' });
  }
  return opts;
}

export function configLabel(a: BoilerAnswers): string {
  return a.family === 'varmax'
    ? `Varmax 2 ${a.kW} kW — ${a.piquages} piquages — ${a.gas} mbar`
    : `Varfree Evo ${a.kW} kW`;
}

/** Avertissements techniques sans produit associé. */
export function generateWarnings(a: BoilerAnswers): string[] {
  const out: string[] = [];
  if (a.neutralise && a.kW * a.qty > 1500) {
    out.push(
      `Neutralisation des condensats : puissance totale ${a.kW * a.qty} kW supérieure à 1 500 kW. Aucun kit Neutra ne couvre ce cas : à valider avec Atlantic.`,
    );
  }
  if (a.family === 'varfree' && a.v3vCircuits > a.qty) {
    out.push(
      `Circuits vanne 3 voies : ${a.v3vCircuits} modules AGU 2.550 pour ${a.qty} chaudière(s), soit plus d’un par chaudière : à confirmer avec Atlantic.`,
    );
  }
  return out;
}

/**
 * Règles de génération du module chaudières Atlantic.
 * Chaque ligne générée pointe vers un produit du catalogue (référence sourcée).
 */
export function generateBoilerLines(a: BoilerAnswers): GeneratedLine[] {
  const vm = a.family === 'varmax';
  const { kW, qty, gas, flue } = a;
  const out = new Map<string, GeneratedLine>();

  const push = (productId: string, n: number, note?: string): void => {
    if (n <= 0) return;
    const prev = out.get(productId);
    if (prev) {
      out.set(productId, { ...prev, qty: prev.qty + n });
    } else {
      out.set(productId, { productId, qty: n, note });
    }
  };

  // 1. Chaudière
  if (vm) {
    const p = a.piquages === '4' ? 'p4' : 'p23';
    push(`vm-${kW}-${p}-g${gas}`, qty);
  } else {
    push(`vf-${kW}`, qty);
  }

  // 2. Fumisterie
  if (vm) {
    if (flue === 'C13' || flue === 'C33') {
      push('vm-kit-c13c33', qty, 'Kit terminal obligatoire pour un raccordement C13/C33.');
    } else if (flue === 'C53') {
      const id =
        kW <= 225 ? 'vm-c53-120-225' : kW <= 320 ? 'vm-c53-275-320' : 'vm-c53-390-600';
      push(id, qty);
    }
    // B23 et B23P : aucun accessoire Atlantic obligatoire.
  } else {
    const small = kW <= 70;
    if (flue === 'B23') {
      push(
        small ? 'vf-adap-125' : 'vf-adap-160',
        qty,
        'Adaptation cheminée obligatoire pour un raccordement B23.',
      );
    } else if (flue === 'B23P') {
      // p. 134 : le kit Ø110 exclut la Varfree Evo 150, qui utilise le kit Ø125.
      if (small) push('vf-b23p-80', qty);
      else if (kW === 150) push('vf-b23p-125', qty, 'Kit Ø125 obligatoire pour la Varfree Evo 150 en B23P.');
      else push('vf-b23p-110', qty);
    } else if (flue === 'C13') {
      push(small ? 'vf-c13-80' : 'vf-c13-100', qty);
    } else if (flue === 'C33') {
      push(small ? 'vf-c33-80' : 'vf-c33-100', qty);
    } else if (flue === 'C53') {
      push(small ? 'vf-c53-80' : 'vf-c53-100', qty);
    }
  }

  // 3. Hydraulique (Varfree Evo uniquement : packs référencés)
  if (!vm) {
    const g = varfreeGroup(kW);
    if (qty === 1 && a.hydraulicKit) {
      push(`vf-solo-${g}`, 1);
    }
    if (qty >= 2) {
      const n = qty === 2 ? 'DUO' : qty === 3 ? 'TRIO' : 'QUATRO';
      push(`vf-pack-${n}-${g}`, 1, `Pack cascade ${n} pour ${qty} chaudières.`);
      if (a.isolation) push(`vf-iso-${n}`, 1);
      if (gas === '300') {
        push(
          'reg-kit-reg300',
          1,
          'Pack prévu pour 20 mbar : kit régulateur requis pour une installation en 300 mbar.',
        );
      }
    }
    // p. 133 : Varfree Evo seule en 300 mbar, kit régulateur gaz requis.
    if (qty === 1 && gas === '300') {
      push(
        'reg-kit-reg300',
        1,
        'Kit régulateur gaz requis pour une installation en 300 mbar.',
      );
    }
  }

  // 4. Régulation
  if (a.outdoorSensor) push('reg-qac34', 1);
  if (a.v3vCircuits > 0) {
    if (vm) {
      push('reg-avs75', a.v3vCircuits, '1 module par circuit avec vanne 3 voies.');
    } else {
      const moreThanOnePerBoiler = a.v3vCircuits > qty;
      push(
        'reg-agu2550',
        a.v3vCircuits,
        moreThanOnePerBoiler
          ? 'Plus d’un AGU 2.550 par chaudière : à confirmer avec Atlantic.'
          : '1 module par circuit avec vanne 3 voies.',
      );
    }
  }
  if (a.ecsSensor) push('reg-qaz36', 1);

  if (a.gtc === 'modbus') push('reg-navipass', qty, '1 passerelle par chaudière.');

  if (vm) {
    if (qty >= 2) {
      // Cascade Varmax 2 : un seul OCI 345 par chaudière, quel que soit le mode GTC.
      push('reg-oci345', qty, '1 module de communication OCI 345 par chaudière en cascade.');
      push('reg-qad36', 1, 'Sonde de départ cascade.');
    } else if (a.gtc === 'lpb') {
      push('reg-oci345', qty, '1 module par chaudière.');
    }
  } else if (qty === 1 && a.gtc === 'lpb') {
    push('reg-oci345', qty, '1 module par chaudière.');
  }
  // Cascade Varfree Evo : OCI 345 et QAD 36 sont déjà inclus dans le pack cascade.

  // 5. Condensats — p. 157
  if (a.neutralise) {
    const totalKw = kW * qty;
    if (totalKw <= 500) {
      push('reg-neutra', 1, `Neutra N 70 : jusqu’à 500 kW (${totalKw} kW).`);
    } else if (totalKw <= 1500) {
      push('reg-neutra-210', 1, `Neutra N 210 : de 500 à 1 500 kW (${totalKw} kW).`);
    }
    // Au-delà de 1 500 kW : aucun produit, voir generateWarnings.
  }

  return [...out.values()];
}
