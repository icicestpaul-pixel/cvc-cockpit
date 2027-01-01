import { useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import {
  addManualLine,
  emptyProject,
  mergeGenerated,
  removeManualLine,
  setQty,
  toggleRemoved,
} from './core/bom';
import type { BomLine, Project, ProjectStatus } from './core/types';
import {
  cloudDelete,
  cloudEnabled,
  cloudList,
  cloudSave,
  currentSession,
  onAuthChange,
  searchTariffItems,
  signIn,
  signOut,
  signUp,
  type CloudProject,
  type TariffSearchItem,
} from './core/supabase';
import Configurator from './modules/chaudieres-atlantic/Configurator';
import { loadCatalog, type Catalog } from './modules/chaudieres-atlantic/catalogDb';
import {
  DEFAULT_ANSWERS,
  configLabel,
  generateBoilerLines,
  generateWarnings,
  normalizeAnswers,
  type BoilerAnswers,
} from './modules/chaudieres-atlantic/rules';

const STORAGE_KEY = 'cvc-cockpit-project-v1';
const MODULE_ID = 'chaudieres-atlantic';

const STATUS_LABELS: Record<ProjectStatus, string> = {
  brouillon: 'Brouillon',
  envoye: 'Envoyé',
  accepte: 'Accepté',
  refuse: 'Refusé',
};

const EURO = new Intl.NumberFormat('fr-FR', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

function formatEuro(n: number): string {
  return `${EURO.format(n)} € HT`;
}

type Persisted = { project: Project; answers: BoilerAnswers; cloudId: string | null };

function load(): Persisted {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const data = JSON.parse(raw) as Partial<Persisted>;
      if (data.project && data.answers) {
        return {
          project: { ...emptyProject(), ...data.project },
          answers: normalizeAnswers({ ...DEFAULT_ANSWERS, ...data.answers }),
          cloudId: data.cloudId ?? null,
        };
      }
    }
  } catch {
    /* stockage illisible : on repart d'un projet vide */
  }
  return { project: emptyProject(), answers: DEFAULT_ANSWERS, cloudId: null };
}

function errorText(e: unknown): string {
  return e instanceof Error ? e.message : String(e);
}

export default function App() {
  const [initial] = useState(load);
  const [answers, setAnswers] = useState<BoilerAnswers>(initial.answers);
  const [project, setProject] = useState<Project>(initial.project);
  const [cloudId, setCloudId] = useState<string | null>(initial.cloudId);

  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [catalogError, setCatalogError] = useState<string | null>(null);

  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [cloudMsg, setCloudMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [showCloud, setShowCloud] = useState(false);
  const [cloudRows, setCloudRows] = useState<CloudProject[]>([]);
  const [cloudLoading, setCloudLoading] = useState(false);
  const [cloudError, setCloudError] = useState<string | null>(null);

  const [showAuth, setShowAuth] = useState(false);
  const [authMode, setAuthMode] = useState<'signin' | 'signup'>('signin');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authInfo, setAuthInfo] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ project, answers, cloudId }));
    } catch {
      /* stockage indisponible */
    }
  }, [project, answers, cloudId]);

  useEffect(() => {
    loadCatalog()
      .then(setCatalog)
      .catch((e) => setCatalogError(errorText(e)));
  }, []);

  useEffect(() => {
    if (!catalog) return;
    const a = normalizeAnswers(answers);
    const generated = generateBoilerLines(a);
    setProject((p) => ({
      ...p,
      lines: mergeGenerated(p.lines, generated, catalog.getProduct, {
        moduleId: MODULE_ID,
        moduleLabel: 'Chaudières Atlantic',
        configLabel: configLabel(a),
      }),
    }));
  }, [answers, catalog]);

  useEffect(() => {
    void currentSession().then((s) => setUserEmail(s?.user.email ?? null));
    const unsubscribe = onAuthChange((s) => {
      setUserEmail(s?.user.email ?? null);
      if (!s) setCloudId(null);
    });
    return unsubscribe;
  }, []);

  const visible = useMemo(() => project.lines, [project.lines]);
  const activeCount = visible.filter((l) => !l.removed).length;
  const totalUnits = visible
    .filter((l) => !l.removed)
    .reduce((sum, l) => sum + l.qty, 0);

  const warnings = useMemo(() => generateWarnings(normalizeAnswers(answers)), [answers]);

  const priced = useMemo(() => {
    const unitPrice = (line: BomLine): number | null => {
      if (!catalog) return null;
      const fromTariff = catalog.priceFor(line.reference);
      if (fromTariff != null) return fromTariff;
      if (line.productId) {
        const fromProduct = catalog.getProduct(line.productId)?.priceHt;
        if (fromProduct != null) return fromProduct;
      }
      return null;
    };
    const rows = new Map<string, { unit: number | null; total: number | null }>();
    let totalList = 0;
    let missing = 0;
    for (const l of project.lines) {
      const unit = unitPrice(l);
      rows.set(l.key, { unit, total: unit == null ? null : unit * l.qty });
      if (!l.removed) {
        if (unit == null) missing++;
        else totalList += unit * l.qty;
      }
    }
    const discount = Math.min(100, Math.max(0, Number(project.discountPct) || 0));
    const totalNet = Math.round((totalList * (1 - discount / 100) + Number.EPSILON) * 100) / 100;
    return { rows, totalList, missing, discount, totalNet };
  }, [project.lines, project.discountPct, catalog]);

  function openAuth(mode: 'signin' | 'signup' = 'signin'): void {
    setAuthMode(mode);
    setAuthError(null);
    setAuthInfo(null);
    setShowAuth(true);
  }

  async function handleAuthSubmit(e: FormEvent): Promise<void> {
    e.preventDefault();
    if (!cloudEnabled) {
      setAuthError('Supabase non configuré.');
      return;
    }
    setAuthBusy(true);
    setAuthError(null);
    setAuthInfo(null);
    try {
      if (authMode === 'signin') {
        await signIn(authEmail.trim(), authPassword);
        setShowAuth(false);
        setAuthPassword('');
        setCloudMsg('Connexion réussie.');
      } else {
        const res = await signUp(authEmail.trim(), authPassword);
        if (res.needsConfirmation) {
          setAuthInfo(
            'Compte créé. Ouvre le lien reçu par e-mail pour confirmer, puis connecte-toi.',
          );
        } else {
          setShowAuth(false);
          setAuthPassword('');
          setCloudMsg('Compte créé et connecté.');
        }
      }
    } catch (err) {
      setAuthError(errorText(err));
    } finally {
      setAuthBusy(false);
    }
  }

  async function handleSignOut(): Promise<void> {
    try {
      await signOut();
      setCloudId(null);
      setCloudMsg('Déconnecté.');
    } catch (e) {
      setCloudMsg('Échec de la déconnexion : ' + errorText(e));
    }
  }

  async function handleSave(): Promise<void> {
    if (!cloudEnabled) {
      setCloudMsg('Supabase non configuré : variables VITE_SUPABASE_URL et VITE_SUPABASE_ANON_KEY absentes.');
      return;
    }
    if (!userEmail) {
      setCloudMsg('Connecte-toi pour enregistrer le projet.');
      openAuth('signin');
      return;
    }
    if (!project.name.trim()) {
      setCloudMsg('Donne un nom au projet avant d’enregistrer.');
      return;
    }
    setBusy(true);
    setCloudMsg('Enregistrement…');
    try {
      const saved = await cloudSave(cloudId, {
        name: project.name.trim(),
        client: project.client.trim(),
        answers,
        lines: project.lines,
        status: project.status,
        discount_pct: priced.discount,
      });
      setCloudId(saved.id);
      setCloudMsg('Projet enregistré dans Supabase.');
    } catch (e) {
      setCloudMsg('Échec de l’enregistrement : ' + errorText(e));
    } finally {
      setBusy(false);
    }
  }

  async function openCloud(): Promise<void> {
    if (!cloudEnabled) {
      setCloudMsg('Supabase non configuré.');
      return;
    }
    if (!userEmail) {
      setCloudMsg('Connecte-toi pour ouvrir un projet.');
      openAuth('signin');
      return;
    }
    setShowCloud(true);
    setCloudLoading(true);
    setCloudError(null);
    try {
      setCloudRows(await cloudList());
    } catch (e) {
      setCloudError(errorText(e));
    } finally {
      setCloudLoading(false);
    }
  }

  async function handleDeleteCloud(p: CloudProject): Promise<void> {
    if (!window.confirm(`Supprimer le projet « ${p.name || 'sans nom'} » de Supabase ?`)) return;
    try {
      await cloudDelete(p.id);
      setCloudRows((rows) => rows.filter((r) => r.id !== p.id));
      if (cloudId === p.id) setCloudId(null);
    } catch (e) {
      setCloudError(errorText(e));
    }
  }

  function loadCloud(p: CloudProject): void {
    setProject({
      name: p.name,
      client: p.client,
      lines: p.lines ?? [],
      status: p.status && p.status in STATUS_LABELS ? p.status : 'brouillon',
      discountPct: Math.min(100, Math.max(0, Number(p.discount_pct) || 0)),
    });
    setAnswers(
      normalizeAnswers({
        ...DEFAULT_ANSWERS,
        ...(typeof p.answers === 'object' && p.answers !== null
          ? (p.answers as Partial<BoilerAnswers>)
          : {}),
      }),
    );
    setCloudId(p.id);
    setShowCloud(false);
    setCloudMsg('Projet chargé depuis Supabase.');
  }

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <span className="logo">CVC</span>
          <span className="brand-text">
            <strong>CVC Cockpit</strong>
            <span>Chaudières Atlantic — Varmax 2 &amp; Varfree Evo</span>
          </span>
        </div>
        <div className="project-fields">
          <input
            placeholder="Nom du projet"
            value={project.name}
            onChange={(e) => setProject((p) => ({ ...p, name: e.target.value }))}
          />
          <input
            placeholder="Client"
            value={project.client}
            onChange={(e) => setProject((p) => ({ ...p, client: e.target.value }))}
          />
          <select
            aria-label="Statut du projet"
            title="Statut du projet"
            value={project.status}
            onChange={(e) =>
              setProject((p) => ({ ...p, status: e.target.value as ProjectStatus }))
            }
          >
            {(Object.keys(STATUS_LABELS) as ProjectStatus[]).map((s) => (
              <option key={s} value={s}>
                {STATUS_LABELS[s]}
              </option>
            ))}
          </select>
          <input
            type="number"
            className="discount-input"
            min={0}
            max={100}
            step={0.5}
            placeholder="Remise %"
            title="Remise en %"
            aria-label="Remise en %"
            value={project.discountPct}
            onChange={(e) => {
              const v = Number(e.target.value);
              setProject((p) => ({
                ...p,
                discountPct: Number.isFinite(v) ? Math.min(100, Math.max(0, v)) : 0,
              }));
            }}
          />
        </div>
        <div className="cloud-actions">
          <span className={`cloud-dot ${userEmail ? 'cloud-ok' : 'cloud-off'}`}>
            {userEmail ? userEmail : cloudEnabled ? 'Non connecté' : 'Local seulement'}
          </span>
          {userEmail ? (
            <>
              <button type="button" className="btn btn-light btn-sm" onClick={openCloud}>
                Ouvrir
              </button>
              <button
                type="button"
                className="btn btn-light btn-sm"
                onClick={handleSave}
                disabled={busy}
              >
                {busy ? 'Enregistrement…' : cloudId ? 'Mettre à jour' : 'Enregistrer'}
              </button>
              <button type="button" className="btn btn-light btn-sm" onClick={handleSignOut}>
                Déconnexion
              </button>
            </>
          ) : (
            <button
              type="button"
              className="btn btn-light btn-sm"
              onClick={() => openAuth('signin')}
            >
              Se connecter
            </button>
          )}
          {cloudMsg && (
            <button
              type="button"
              className="cloud-msg"
              title="Masquer le message"
              onClick={() => setCloudMsg('')}
            >
              {cloudMsg}
            </button>
          )}
        </div>
      </header>

      {showAuth && (
        <div className="modal-backdrop" onClick={() => setShowAuth(false)}>
          <div className="modal modal-sm" onClick={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <h2>{authMode === 'signin' ? 'Connexion' : 'Créer un compte'}</h2>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setShowAuth(false)}
              >
                Fermer
              </button>
            </div>
            <p className="hint">
              Le compte sert uniquement à ranger tes projets dans Supabase. Chaque utilisateur ne
              voit que ses propres projets.
            </p>
            <form className="auth-form" onSubmit={handleAuthSubmit}>
              <label>
                Adresse e-mail
                <input
                  type="email"
                  required
                  autoComplete="email"
                  value={authEmail}
                  onChange={(e) => setAuthEmail(e.target.value)}
                  placeholder="prenom@exemple.fr"
                />
              </label>
              <label>
                Mot de passe
                <input
                  type="password"
                  required
                  minLength={6}
                  autoComplete={authMode === 'signin' ? 'current-password' : 'new-password'}
                  value={authPassword}
                  onChange={(e) => setAuthPassword(e.target.value)}
                  placeholder="6 caractères minimum"
                />
              </label>
              {authError && <p className="cloud-error">Erreur : {authError}</p>}
              {authInfo && <p className="auth-info">{authInfo}</p>}
              <div className="auth-actions">
                <button type="submit" className="btn btn-primary" disabled={authBusy}>
                  {authBusy
                    ? 'Patient…'
                    : authMode === 'signin'
                      ? 'Se connecter'
                      : 'Créer le compte'}
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => {
                    setAuthMode(authMode === 'signin' ? 'signup' : 'signin');
                    setAuthError(null);
                    setAuthInfo(null);
                  }}
                >
                  {authMode === 'signin' ? 'Créer un compte' : 'J’ai déjà un compte'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showCloud && (
        <div className="modal-backdrop" onClick={() => setShowCloud(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <h2>Mes projets dans Supabase</h2>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setShowCloud(false)}>
                Fermer
              </button>
            </div>
            {cloudLoading && <p className="hint">Chargement…</p>}
            {cloudError && <p className="cloud-error">Erreur : {cloudError}</p>}
            {!cloudLoading && !cloudError && cloudRows.length === 0 && (
              <p className="hint">Aucun projet enregistré pour l’instant.</p>
            )}
            <ul className="cloud-list">
              {cloudRows.map((p) => (
                <li key={p.id} className="cloud-row">
                  <div className="cloud-row-main">
                    <strong>{p.name || 'Projet sans nom'}</strong>
                    <span className="hint">
                      {p.client || 'Sans client'} • {new Date(p.updated_at).toLocaleString('fr-FR')} •{' '}
                      {Array.isArray(p.lines) ? p.lines.length : 0} ligne(s)
                    </span>
                  </div>
                  <div className="cloud-row-actions">
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => loadCloud(p)}
                    >
                      Charger
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => handleDeleteCloud(p)}
                    >
                      Supprimer
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      <main className="layout">
        <section className="work">
          {catalogError ? (
            <div className="card">
              <h2>Catalogue indisponible</h2>
              <p className="cloud-error">Erreur : {catalogError}</p>
            </div>
          ) : catalog ? (
            <Configurator
              catalog={catalog}
              answers={answers}
              onChange={setAnswers}
              onReset={() => setAnswers(DEFAULT_ANSWERS)}
            />
          ) : (
            <div className="card">
              <p className="hint">Chargement du catalogue…</p>
            </div>
          )}
        </section>

        <aside className="bom">
          <div className="bom-head">
            <div>
              <h2>Nomenclature</h2>
              <span className="bom-count">
                {activeCount} ligne(s) • {totalUnits} unité(s)
              </span>
            </div>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                if (project.lines.length === 0) return;
                if (window.confirm('Vider la nomenclature ? Toutes les lignes seront effacées.')) {
                  setProject((p) => ({ ...p, lines: [] }));
                }
              }}
            >
              Vider
            </button>
          </div>

          {warnings.map((w) => (
            <div className="bom-warning" key={w}>
              {w}
            </div>
          ))}

          {visible.length === 0 && (
            <p className="bom-empty">
              La liste se remplit automatiquement selon tes choix. Tu peux aussi ajouter une ligne
              libre en bas.
            </p>
          )}

          <ul className="bom-list">
            {visible.map((line) => {
              const price = priced.rows.get(line.key);
              return (
                <BomRow
                  key={line.key}
                  line={line}
                  unitPrice={price?.unit ?? null}
                  totalPrice={price?.total ?? null}
                  onQty={(q) => setProject((p) => ({ ...p, lines: setQty(p.lines, line.key, q) }))}
                  onToggle={() =>
                    setProject((p) => ({ ...p, lines: toggleRemoved(p.lines, line.key) }))
                  }
                  onDelete={() =>
                    setProject((p) => ({ ...p, lines: removeManualLine(p.lines, line.key) }))
                  }
                />
              );
            })}
          </ul>

          <div className="bom-totals">
            <div className="bom-total-row">
              <span>Total catalogue HT</span>
              <strong>{formatEuro(priced.totalList)}</strong>
            </div>
            <div className="bom-total-row">
              <span>Remise</span>
              <span>{priced.discount} %</span>
            </div>
            <div className="bom-total-row bom-total-net">
              <span>Total net HT</span>
              <strong>{formatEuro(priced.totalNet)}</strong>
            </div>
            {priced.missing > 0 && (
              <div className="bom-missing">
                {priced.missing} ligne(s) non chiffrée(s) : prix à demander
              </div>
            )}
            <p className="bom-mention">Hors éco-participation et écocontribution PMCB</p>
          </div>

          <ManualAdd
            onAdd={(input) => setProject((p) => ({ ...p, lines: addManualLine(p.lines, input) }))}
          />
        </aside>
      </main>
    </div>
  );
}

function BomRow({
  line,
  unitPrice,
  totalPrice,
  onQty,
  onToggle,
  onDelete,
}: {
  line: BomLine;
  unitPrice: number | null;
  totalPrice: number | null;
  onQty: (q: number) => void;
  onToggle: () => void;
  onDelete: () => void;
}) {
  const origin =
    'manual' in line.origin
      ? 'Ajout manuel'
      : `${line.origin.moduleLabel} • ${line.origin.configLabel}`;

  return (
    <li className={`bom-row ${line.removed ? 'bom-removed' : ''}`}>
      <div className="bom-main">
        <div className="bom-title">
          <strong>{line.designation}</strong>
          {line.status === 'to_confirm' && (
            <span className="badge badge-warn" title={line.source?.note}>
              à confirmer
            </span>
          )}
          {line.touched && <span className="badge badge-edit">quantité modifiée</span>}
          {line.obsolete && <span className="badge badge-warn">n’est plus générée</span>}
        </div>
        {line.characteristics && <div className="bom-sub">{line.characteristics}</div>}
        <div className="bom-meta">
          <span className="mono">Réf. {line.reference || '—'}</span>
          <span>{line.manufacturer}</span>
          <span>{origin}</span>
        </div>
        {line.source && (
          <div className="bom-source">
            Source : {line.source.doc}
            {line.source.ref ? ` — ${line.source.ref}` : ''}
          </div>
        )}
        {line.note && <div className="bom-note">{line.note}</div>}
      </div>

      <div className="bom-side">
        <div className="qty">
          <input
            type="number"
            min={0}
            step={1}
            value={line.qty}
            onChange={(e) => onQty(Number(e.target.value))}
            aria-label={`Quantité ${line.designation}`}
          />
          <span>{line.unit}</span>
        </div>
        <div className="bom-price">
          {unitPrice == null ? (
            <span className="price-missing">prix à demander</span>
          ) : (
            <>
              <span className="price-unit">{formatEuro(unitPrice)} / {line.unit}</span>
              <strong>{formatEuro(totalPrice ?? 0)}</strong>
            </>
          )}
        </div>
        {line.manual ? (
          <button type="button" className="link-btn" onClick={onDelete}>
            Supprimer
          </button>
        ) : (
          <button type="button" className="link-btn" onClick={onToggle}>
            {line.removed ? 'Rétablir' : 'Retirer'}
          </button>
        )}
      </div>
    </li>
  );
}

function ManualAdd({
  onAdd,
}: {
  onAdd: (input: { designation: string; reference: string; qty: number; unit: string }) => void;
}) {
  const [designation, setDesignation] = useState('');
  const [reference, setReference] = useState('');
  const [qty, setQty] = useState('1');
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<TariffSearchItem[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  useEffect(() => {
    const term = query.trim();
    if (term.length < 2 || !cloudEnabled) {
      setResults([]);
      setSearchError(null);
      setSearching(false);
      return;
    }
    let cancelled = false;
    setSearching(true);
    const timer = window.setTimeout(() => {
      searchTariffItems(term)
        .then((rows) => {
          if (cancelled) return;
          setResults(rows);
          setSearchError(null);
        })
        .catch((e) => {
          if (cancelled) return;
          setResults([]);
          setSearchError(e instanceof Error ? e.message : String(e));
        })
        .finally(() => {
          if (!cancelled) setSearching(false);
        });
    }, 250);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [query]);

  const pick = (item: TariffSearchItem): void => {
    setDesignation(item.label ?? item.reference);
    setReference(item.reference);
    setQuery('');
    setResults([]);
  };

  const submit = (e: FormEvent): void => {
    e.preventDefault();
    if (!designation.trim()) return;
    onAdd({
      designation,
      reference,
      qty: Math.max(1, Number(qty) || 1),
      unit: 'U',
    });
    setDesignation('');
    setReference('');
    setQty('1');
  };

  return (
    <form className="manual" onSubmit={submit}>
      <div className="manual-title">Ajouter une ligne libre</div>
      <input
        placeholder="Rechercher dans le tarif (référence ou libellé)"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      {searching && <p className="hint">Recherche…</p>}
      {searchError && <p className="cloud-error">Recherche impossible : {searchError}</p>}
      {results.length > 0 && (
        <ul className="tariff-results">
          {results.map((r) => (
            <li key={r.reference}>
              <button type="button" onClick={() => pick(r)}>
                <span className="tariff-ref mono">Réf. {r.reference}</span>
                <span className="tariff-label">{r.label ?? '—'}</span>
                {r.priceHt != null && <strong>{formatEuro(r.priceHt)}</strong>}
              </button>
            </li>
          ))}
        </ul>
      )}
      {query.trim().length >= 2 && !searching && results.length === 0 && !searchError && cloudEnabled && (
        <p className="hint">Aucun résultat dans le tarif.</p>
      )}
      <input
        placeholder="Désignation"
        value={designation}
        onChange={(e) => setDesignation(e.target.value)}
      />
      <div className="manual-row">
        <input
          placeholder="Référence"
          value={reference}
          onChange={(e) => setReference(e.target.value)}
        />
        <input
          type="number"
          min={1}
          value={qty}
          onChange={(e) => setQty(e.target.value)}
          aria-label="Quantité"
        />
        <button type="submit" className="btn btn-primary btn-sm">
          Ajouter
        </button>
      </div>
    </form>
  );
}
