import { useState } from 'react';

type Props = {
  unfolding: boolean;
  onEnter: () => void;
};

/** Écran d'entrée BIRD : un seul bouton central ; le texte se déroule après le clic. */
export default function Welcome({ unfolding, onEnter }: Props) {
  const [revealed, setRevealed] = useState(false);

  return (
    <div
      className={`intro ${revealed ? 'intro-revealed' : ''} ${unfolding ? 'intro-unfolding' : ''}`}
      aria-hidden={unfolding}
    >
      <div className="intro-curtain">
        <div className="intro-inner">
          <button
            type="button"
            className="intro-logo-btn"
            onClick={() => {
              if (revealed || unfolding) return;
              setRevealed(true);
              window.setTimeout(onEnter, 3800);
            }}
            disabled={revealed || unfolding}
          >
            BIRD
          </button>
          <div className="intro-text">
            <h1 className="intro-title">Votre configurateur CVC clé en main</h1>
            <p className="intro-sub">
              Bienvenue dans BIRD. Chaudières, eau chaude sanitaire et radiateurs : composez votre
              pack en quelques clics.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
