import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { BomLine } from '../../core/types';
import type { InfoScene, LigneScene, ReglagesScene, VueInstallation, VueScene } from './installation3d';
import './installation.css';

export type GroupePack = { key: string; label: string; lines: BomLine[] };

type Props = {
  groupes: GroupePack[];
  reglages: ReglagesScene;
  nomProjet: string;
  onQty: (key: string, qty: number) => void;
  onToggle: (key: string) => void;
  onDelete: (key: string) => void;
  onListing: () => void;
  /** Contrôle des réseaux de la chaufferie, entre la vue et le pack. */
  controle?: ReactNode;
};

const LEGENDE: [string, string][] = [
  ['#d6392f', 'Départ'],
  ['#2f6fe0', 'Retour'],
  ['#f0b91e', 'Gaz'],
  ['#ee7d22', 'ECS'],
  ['#23a06b', 'Eau froide'],
  ['#8b939e', 'Fumées'],
];

const VUES: [VueScene, string][] = [
  ['ensemble', 'Ensemble'],
  ['face', 'Face'],
  ['dessus', 'Dessus'],
];

const pourScene = (l: BomLine): LigneScene => ({
  key: l.key,
  id: l.productId ?? '',
  name: l.designation,
  ref: l.reference,
  qty: l.qty,
  removed: l.removed,
  obsolete: Boolean(l.obsolete),
  manual: l.manual,
  module: 'moduleId' in l.origin && ['regulation', 'pompes'].includes(l.origin.moduleId) ? l.origin.moduleId : undefined,
});

/** Vue 3D de l'installation et pack complet, à côté des configurateurs chaudières et Rubis Evo. */
export default function InstallationPanel({
  groupes,
  reglages,
  nomProjet,
  onQty,
  onToggle,
  onDelete,
  onListing,
  controle,
}: Props): JSX.Element {
  const hote = useRef<HTMLDivElement>(null);
  const liste = useRef<HTMLDivElement>(null);
  const api = useRef<VueInstallation | null>(null);
  const [etat, setEtat] = useState<'charge' | 'ok' | 'absent'>('charge');
  const [info, setInfo] = useState<InfoScene>({ caches: 0, vide: false });
  const [sel, setSel] = useState('');
  const [textes, setTextes] = useState(true);
  const [plein, setPlein] = useState(false);

  const lignes = useMemo(() => groupes.flatMap((g) => g.lines), [groupes]);
  const scene = useMemo(() => lignes.map(pourScene), [lignes]);
  const cle = JSON.stringify([scene, reglages]);
  const donnees = useRef<[LigneScene[], ReglagesScene]>([scene, reglages]);
  donnees.current = [scene, reglages];

  const choisirDansVue = (key: string): void => {
    setSel(key);
    const boite = liste.current;
    const ligne = key && boite ? boite.querySelector<HTMLElement>(`[data-ligne="${CSS.escape(key)}"]`) : null;
    if (!boite || !ligne) return;
    // Seule la liste défile : la page ne bouge pas sous la vue 3D.
    const haut = ligne.offsetTop - boite.offsetTop;
    boite.scrollTo({ top: haut - boite.clientHeight / 2 + ligne.offsetHeight / 2, behavior: 'smooth' });
  };

  useEffect(() => {
    let vivant = true;
    import('./installation3d')
      .then(({ creerVue }) => {
        if (!vivant || !hote.current) return;
        api.current = creerVue(hote.current, { choisir: (o) => choisirDansVue(o ? o.ligne : '') });
        setInfo(api.current.maj(...donnees.current));
        setEtat('ok');
      })
      .catch(() => vivant && setEtat('absent'));
    return () => {
      vivant = false;
      api.current?.detruire();
      api.current = null;
    };
  }, []);

  useEffect(() => {
    if (!api.current) return;
    try {
      setInfo(api.current.maj(...donnees.current));
    } catch (e) {
      console.error(e);
      setEtat('absent');
    }
  }, [cle]);

  useEffect(() => api.current?.selectionner(sel), [sel, etat]);
  useEffect(() => api.current?.textes(textes), [textes, etat]);
  useEffect(() => {
    if (!plein) return undefined;
    const fermer = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') setPlein(false);
    };
    window.addEventListener('keydown', fermer);
    return () => window.removeEventListener('keydown', fermer);
  }, [plein]);

  const enregistrerImage = async (): Promise<void> => {
    const image = await api.current?.image();
    if (!image) return;
    const url = URL.createObjectURL(image);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${nomProjet.trim().replace(/[\\/:*?"<>|]+/g, '-') || 'Installation'} - vue 3D.png`;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const actives = lignes.filter((l) => !l.removed && l.qty > 0);
  const unites = actives.reduce((n, l) => n + l.qty, 0);
  const vue = lignes.find((l) => l.key === sel && !l.removed);
  const ok = etat === 'ok';

  return (
    <aside className="inst" aria-label="Installation et pack complet">
      <section className={`inst-vue ${plein ? 'inst-plein' : ''}`}>
        <div className="inst-barre">
          <h2>Installation en 3D</h2>
          {ok && (
            <>
              {VUES.map(([id, label]) => (
                <button key={id} type="button" onClick={() => api.current?.cadrer(id)}>
                  {label}
                </button>
              ))}
              <button type="button" aria-pressed={textes} onClick={() => setTextes(!textes)}>
                Étiquettes
              </button>
              <button type="button" onClick={() => void enregistrerImage()}>
                Image
              </button>
              <button type="button" onClick={() => setPlein(!plein)}>
                {plein ? 'Fermer le plein écran' : 'Plein écran'}
              </button>
            </>
          )}
        </div>
        <div className="inst-cadre">
          <div className="inst-hote" ref={hote} />
          {etat === 'charge' && <p className="inst-mot">Chargement de la vue 3D…</p>}
          {etat === 'absent' && (
            <p className="inst-mot">
              La vue 3D n’est pas disponible sur cet appareil. Le pack ci-dessous reste complet.
            </p>
          )}
          {ok && info.vide && <p className="inst-mot">Le pack est vide.</p>}
          {vue && (
            <p className="inst-info">
              <b>{vue.designation}</b>
              {vue.reference ? `Réf. ${vue.reference}, quantité ${vue.qty}` : `Quantité ${vue.qty}`}
            </p>
          )}
        </div>
        <p className="inst-pied">
          {LEGENDE.map(([couleur, label]) => (
            <span key={label} className="inst-leg">
              <i style={{ background: couleur }} />
              {label}
            </span>
          ))}
          <span>
            Transparent : à prévoir, hors pack. Schéma indicatif.
            {info.caches > 0 && ` ${info.caches} élément(s) non représenté(s).`}
          </span>
        </p>
      </section>

      {controle}

      <section className="card inst-pack">
        <div className="inst-pack-tete">
          <div>
            <h2>Pack complet</h2>
            <span className="bom-count">
              {actives.length} ligne(s) • {unites} unité(s)
            </span>
          </div>
          <button type="button" className="btn btn-primary btn-sm" onClick={onListing}>
            Voir le listing
          </button>
        </div>
        <div className="inst-liste" ref={liste}>
          {groupes.map((g) => (
            <div key={g.key}>
              <div className="inst-groupe">{g.label}</div>
              {g.lines.map((l) => (
                <div
                  key={l.key}
                  data-ligne={l.key}
                  className={`inst-ligne ${l.key === sel ? 'inst-choisie' : ''} ${l.removed ? 'inst-retiree' : ''}`}
                >
                  <button
                    type="button"
                    className="inst-nom"
                    aria-pressed={l.key === sel}
                    onClick={() => setSel(l.key === sel ? '' : l.key)}
                  >
                    <strong>{l.designation}</strong>
                    <span className="mono">{l.reference || '—'}</span>
                    {l.touched && <span className="badge badge-edit">quantité modifiée</span>}
                    {l.obsolete && <span className="badge badge-warn">n’est plus générée</span>}
                  </button>
                  <div className="inst-qte">
                    <button
                      type="button"
                      aria-label={`Diminuer la quantité de ${l.designation}`}
                      disabled={l.removed || l.qty <= 0}
                      onClick={() => onQty(l.key, l.qty - 1)}
                    >
                      −
                    </button>
                    <span>{l.qty}</span>
                    <button
                      type="button"
                      aria-label={`Augmenter la quantité de ${l.designation}`}
                      disabled={l.removed}
                      onClick={() => onQty(l.key, l.qty + 1)}
                    >
                      +
                    </button>
                  </div>
                  <button
                    type="button"
                    className="inst-action"
                    onClick={() => (l.manual ? onDelete(l.key) : onToggle(l.key))}
                  >
                    {l.manual ? 'Supprimer' : l.removed ? 'Rétablir' : 'Retirer'}
                  </button>
                </div>
              ))}
            </div>
          ))}
        </div>
      </section>
    </aside>
  );
}
