import { useState } from 'react';

type Props = { label: string; unite: string; valeur: number; min?: number; max?: number; /** Texte affiché quand la valeur est à 0. */ invite?: string; onChange: (n: number) => void };

/** Champ numérique qui accepte la virgule et la saisie en cours. */
export default function Nombre({ label, unite, valeur, min = 0, max = 10000, invite, onChange }: Props): JSX.Element {
  const [texte, setTexte] = useState<string | null>(null);
  return (
    <label className="pmp-champ">
      <span>{label}</span>
      <div className="pmp-saisie">
        <input
          inputMode="decimal"
          placeholder={invite}
          value={texte ?? (invite && !valeur ? '' : valeur.toLocaleString('fr-FR', { maximumFractionDigits: 2 }))}
          onFocus={(e) => e.target.select()}
          onChange={(e) => {
            setTexte(e.target.value);
            const n = Number(e.target.value.replace(/\s/g, '').replace(',', '.'));
            if (e.target.value.trim() && Number.isFinite(n) && n >= min && n < max) onChange(n);
          }}
          onBlur={() => setTexte(null)}
        />
        <em>{unite}</em>
      </div>
    </label>
  );
}
