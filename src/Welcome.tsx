type Props = {
  unfolding: boolean;
  onEnter: () => void;
};

/** Écran d'entrée BIRD : un bouton déplie l'écran puis laisse place à la page principale. */
export default function Welcome({ unfolding, onEnter }: Props) {
  return (
    <div className={`intro ${unfolding ? 'intro-unfolding' : ''}`} aria-hidden={unfolding}>
      <div className="intro-curtain">
        <div className="intro-inner">
          <span className="intro-logo">BIRD</span>
          <h1 className="intro-title">Votre configurateur CVC clé en main</h1>
          <p className="intro-sub">
            Chaudières, eau chaude sanitaire et radiateurs : composez votre pack en quelques clics.
          </p>
          <button type="button" className="intro-btn" onClick={onEnter} disabled={unfolding}>
            <span className="intro-btn-arrow">▸</span>
            Bienvenue dans BIRD, votre configurateur CVC clé en main
          </button>
        </div>
      </div>
    </div>
  );
}
