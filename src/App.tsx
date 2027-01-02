import { Fragment, Suspense, lazy, useEffect, useMemo, useState } from 'react';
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
import Configurator, { ETAPE_RESEAUX } from './modules/chaudieres-atlantic/Configurator';
import RubisConfigurator from './modules/rubis-atlantic/RubisConfigurator';
import InstallationPanel from './modules/installation/InstallationPanel';
import RadiateursEspace from './modules/radiateurs/RadiateursEspace';
import VannesConfigurator from './modules/vannes-equipements/VannesConfigurator';
import {
  alertesVannes,
  configLabelVannes,
  genererVannes,
  produitVanne,
  type ChoixVanne,
} from './modules/vannes-equipements/regles';
import { alertesRegul, configLabelRegul, genererRegul, lireRegul, produitRegul, type ChoixRegul } from './modules/regulation/regles';
import { alertesChaufferie, analyser, reseauxScene, type ActionChaufferie, type EtatChaufferie } from './modules/regulation/chaufferie';
import { lireReseaux, type ReseauChauffage } from './modules/regulation/reseaux';
import Chaufferie from './modules/regulation/ControleChaufferie';
import { saisieInitiale, type Saisie } from './modules/dimensionnement/calcul';
import { relevageInitial, type SaisieRelevage } from './modules/dimensionnement/calculRelevage';
import type { Calcul } from './modules/dimensionnement/Dimensionnement';
import type { DepartPompe } from './modules/pompes/PompesConfigurator';
import { alertesPompes, configLabelPompes, genererPompes, lirePompes, produitPompe, type ChoixPompe } from './modules/pompes/regles';
import Welcome from './Welcome';
import HomeMenu, { CategorieIcon } from './HomeMenu';
import { MarqueLogo } from './MarqueLogo';
import DemandePrixModal from './modules/radiateurs/DemandePrixModal';
import { DEMANDE_VIDE, type DemandePrix } from './modules/radiateurs/demandePrix';
import {
  FAMILLES_RADIATEURS,
  FAMILLES_ROBINETTERIE,
  MARQUES,
  alertesRadiateurs,
  construireCatalogue,
  genererRadiateurs,
  groupeRadiateur,
  type CatalogueRadiateurs,
  type ChoixRadiateur,
} from './modules/radiateurs/regles';
import { loadCatalog, loadFamily, type Catalog } from './modules/chaudieres-atlantic/catalogDb';
import {
  DEFAULT_ANSWERS,
  configLabel,
  generateBoilerLines,
  generateWarnings,
  normalizeAnswers,
  type BoilerAnswers,
} from './modules/chaudieres-atlantic/rules';
import {
  DEFAULT_RUBIS,
  boilerPowerKw,
  generateRubisLines,
  generateRubisWarnings,
  normalizeRubisAnswers,
  rubisConfigLabel,
  type RubisAnswers,
} from './modules/rubis-atlantic/rules';

const STORAGE_KEY = 'cvc-cockpit-project-v1';
const BOILER_MODULE_ID = 'chaudieres-atlantic';
const RUBIS_MODULE_ID = 'rubis-atlantic';
const RADIATEURS_MODULE_ID = 'radiateurs-finimetal';
const VANNES_MODULE_ID = 'vannes-equipements';
const POMPES_MODULE_ID = 'pompes';

/** Chargé à l'ouverture de la catégorie : la 3D n'alourdit pas l'accueil. */
const REGULATION_MODULE_ID = 'regulation';
const Reseaux = lazy(() => import('./modules/regulation/EcranReseaux'));
const RegulationConfigurator = lazy(() => import('./modules/regulation/RegulationConfigurator'));
const Dimensionnement = lazy(() => import('./modules/dimensionnement/Dimensionnement'));
const PompesConfigurator = lazy(() => import('./modules/pompes/PompesConfigurator'));

/** Radiateurs et robinetterie : lus dans Supabase seulement quand on en a besoin. */
async function chargerRadiateurs(): Promise<CatalogueRadiateurs> {
  const noms = Object.fromEntries(Object.values(MARQUES).map((n) => [n.toLowerCase(), n]));
  const [radiateurs, robinetterie] = await Promise.all([
    Promise.all(FAMILLES_RADIATEURS.map(async (f) => [f, await loadFamily(f)] as [string, Awaited<ReturnType<typeof loadFamily>>])),
    Promise.all(FAMILLES_ROBINETTERIE.map(async ([f, m]) => [noms[m], await loadFamily(f, m)] as [string, Awaited<ReturnType<typeof loadFamily>>])),
  ]);
  return construireCatalogue(radiateurs, robinetterie);
}

/** Affichage des prix, totaux, remise et mention d'éco-participation. */
const AFFICHER_PRIX = false;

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

type ProjectAnswers = {
  chaudiere: BoilerAnswers | null;
  rubis: RubisAnswers | null;
  radiateurs: ChoixRadiateur[];
  vannes: ChoixVanne[];
  pompes: ChoixPompe[];
  regulation: ChoixRegul[];
  reseaux: ReseauChauffage[];
  demande: DemandePrix;
};

const REPONSES_VIDES: ProjectAnswers = { chaudiere: null, rubis: null, radiateurs: [], vannes: [], pompes: [], regulation: [], reseaux: [], demande: DEMANDE_VIDE };

type Persisted = { project: Project; answers: ProjectAnswers; cloudId: string | null };

type View = 'home' | 'chaleur' | 'boiler' | 'rubis' | 'radiateurs' | 'vannes' | 'pompes' | 'dimensionnement' | 'regulation' | 'reseaux' | 'listing';

/** Produits de l'espace Production de chaleur, classés par type puis par marque Atlantic. */
const CHALEUR_PRODUITS = [
  { slug: 'varmax-2', type: 'chaudieres', famille: 'varmax', badge: 'Sol', nom: 'Varmax 2', sous: 'Chaudière sol gaz à condensation' },
  { slug: 'varfree-evo', type: 'chaudieres', famille: 'varfree', badge: 'Murale', nom: 'Varfree Evo', sous: 'Chaudière murale gaz à condensation' },
  { slug: 'rubis-evo', type: 'ecs', famille: null, badge: 'ECS', nom: 'Rubis Evo', sous: 'Producteur d’eau chaude sanitaire à échangeur à plaques' },
] as const;

type ChaleurType = (typeof CHALEUR_PRODUITS)[number]['type'];

/** Convertit les anciennes réponses (chaudière seule) vers la structure { chaudiere, rubis }. */
function parseAnswers(raw: unknown): ProjectAnswers {
  if (!raw || typeof raw !== 'object') return REPONSES_VIDES;
  const obj = raw as Record<string, unknown>;
  if ('chaudiere' in obj || 'rubis' in obj || 'radiateurs' in obj || 'vannes' in obj || 'pompes' in obj || 'regulation' in obj) {
    const ch = obj.chaudiere;
    const rb = obj.rubis;
    return {
      chaudiere:
        ch && typeof ch === 'object'
          ? normalizeAnswers({ ...DEFAULT_ANSWERS, ...(ch as Partial<BoilerAnswers>) })
          : null,
      rubis: rb && typeof rb === 'object' ? (rb as RubisAnswers) : null,
      radiateurs: Array.isArray(obj.radiateurs) ? (obj.radiateurs as ChoixRadiateur[]) : [],
      vannes: Array.isArray(obj.vannes) ? (obj.vannes as ChoixVanne[]) : [],
      pompes: lirePompes(obj.pompes),
      regulation: lireRegul(obj.regulation),
      reseaux: lireReseaux(obj.reseaux),
      demande: { ...DEMANDE_VIDE, ...(obj.demande as Partial<DemandePrix> | undefined) },
    };
  }
  if ('family' in obj) {
    return {
      ...REPONSES_VIDES,
      chaudiere: normalizeAnswers({ ...DEFAULT_ANSWERS, ...(obj as Partial<BoilerAnswers>) }),
    };
  }
  return REPONSES_VIDES;
}

function load(): Persisted {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const data = JSON.parse(raw) as Partial<Omit<Persisted, 'answers'>> & { answers?: unknown };
      if (data.project) {
        return {
          project: { ...emptyProject(), ...data.project },
          answers: parseAnswers(data.answers),
          cloudId: data.cloudId ?? null,
        };
      }
    }
  } catch {
    /* stockage illisible : on repart d'un projet vide */
  }
  return { project: emptyProject(), answers: REPONSES_VIDES, cloudId: null };
}

function errorText(e: unknown): string {
  return e instanceof Error ? e.message : String(e);
}

type PackGroupKey =
  | 'chaudiere'
  | 'fumisterie'
  | 'hydraulique'
  | 'regulation'
  | 'condensats'
  | 'ecs'
  | 'ballon'
  | 'radiateur'
  | 'robinetterie'
  | 'vannes'
  | 'pompes'
  | 'vannesRegul'
  | 'raccord'
  | 'libre';

const PACK_GROUPS: { key: PackGroupKey; label: string }[] = [
  { key: 'chaudiere', label: 'Chaudière' },
  { key: 'fumisterie', label: 'Fumisterie' },
  { key: 'hydraulique', label: 'Hydraulique' },
  { key: 'regulation', label: 'Régulation' },
  { key: 'condensats', label: 'Condensats' },
  { key: 'ecs', label: 'Production ECS' },
  { key: 'ballon', label: 'Ballon ECS' },
  { key: 'radiateur', label: 'Radiateurs' },
  { key: 'robinetterie', label: 'Robinetterie de radiateur' },
  { key: 'vannes', label: 'Vannes et équipements' },
  { key: 'vannesRegul', label: 'Vannes motorisées et régulation' },
  { key: 'pompes', label: 'Circulateurs, relevage, surpression' },
  { key: 'raccord', label: 'Raccords et bouchons' },
  { key: 'libre', label: 'Lignes libres' },
];

function packGroupOf(line: BomLine, catalog: Catalog | null): PackGroupKey {
  if (line.manual || 'manual' in line.origin) return 'libre';
  if (line.origin.moduleId === RADIATEURS_MODULE_ID) return groupeRadiateur(line.productId);
  if (line.origin.moduleId === VANNES_MODULE_ID) return 'vannes';
  if (line.origin.moduleId === POMPES_MODULE_ID) return 'pompes';
  if (line.origin.moduleId === REGULATION_MODULE_ID) return 'vannesRegul';
  const cat = line.productId ? catalog?.getProduct(line.productId)?.category : undefined;
  switch (cat) {
    case 'chaudiere':
      return 'chaudiere';
    case 'fumisterie':
      return 'fumisterie';
    case 'hydraulique':
      return 'hydraulique';
    case 'regulation':
      return 'regulation';
    case 'condensats':
      return 'condensats';
    case 'ecs':
      return 'ecs';
    case 'ballon':
      return 'ballon';
    default:
      return 'manual' in line.origin ? 'libre' : line.origin.moduleId === RUBIS_MODULE_ID ? 'ecs' : 'regulation';
  }
}

export default function App() {
  const [initial] = useState(load);
  const [answers, setAnswers] = useState<ProjectAnswers>(initial.answers);
  const [project, setProject] = useState<Project>(initial.project);
  const [cloudId, setCloudId] = useState<string | null>(initial.cloudId);
  const [view, setView] = useState<View>('home');
  /** Dimensionnement en cours, et circulateur qu'il vient d'ouvrir. */
  const [dimension, setDimension] = useState<Saisie>(saisieInitiale);
  const [relevage, setRelevage] = useState<SaisieRelevage>(relevageInitial);
  const [calcul, setCalcul] = useState<Calcul>('circulateur');
  const [departPompe, setDepartPompe] = useState<DepartPompe>();
  const [etapeChaudiere, setEtapeChaudiere] = useState(0);
  const [intro, setIntro] = useState<'closed' | 'unfolding' | 'open'>('closed');

  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [catalogError, setCatalogError] = useState<string | null>(null);

  const [radCat, setRadCat] = useState<CatalogueRadiateurs | null>(null);
  const [radErreur, setRadErreur] = useState<string | null>(null);
  const [showDemande, setShowDemande] = useState(false);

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

  const [copyMsg, setCopyMsg] = useState('');
  const [chaleurType, setChaleurType] = useState<ChaleurType | null>(null);
  const [chaleurMarque, setChaleurMarque] = useState<string | null>(null);
  const [packPulse, setPackPulse] = useState(false);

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

  // Module chaudières : ne modifie que ses propres lignes.
  useEffect(() => {
    if (!catalog) return;
    const a = answers.chaudiere ? normalizeAnswers(answers.chaudiere) : null;
    const generated = a ? generateBoilerLines(a) : [];
    setProject((p) => ({
      ...p,
      lines: mergeGenerated(p.lines, generated, catalog.getProduct, {
        moduleId: BOILER_MODULE_ID,
        moduleLabel: 'Chaudières Atlantic',
        configLabel: a ? configLabel(a) : '',
      }),
    }));
  }, [answers.chaudiere, catalog]);

  // Module Rubis : ne modifie que ses propres lignes.
  useEffect(() => {
    if (!catalog) return;
    const kW = boilerPowerKw(answers.chaudiere);
    const ra = answers.rubis ? normalizeRubisAnswers(answers.rubis, catalog, kW) : null;
    const generated = ra ? generateRubisLines(ra, catalog, kW) : [];
    setProject((p) => ({
      ...p,
      lines: mergeGenerated(p.lines, generated, catalog.getProduct, {
        moduleId: RUBIS_MODULE_ID,
        moduleLabel: 'Rubis Evo Atlantic',
        configLabel: ra ? rubisConfigLabel(ra) : '',
      }),
    }));
  }, [answers.rubis, answers.chaudiere, catalog]);

  // Module radiateurs : catalogue lu à la demande, puis ne modifie que ses propres lignes.
  const radUtile = view === 'radiateurs' || answers.radiateurs.length > 0;
  useEffect(() => {
    if (!radUtile || radCat || radErreur) return;
    chargerRadiateurs()
      .then(setRadCat)
      .catch((e) => setRadErreur(errorText(e)));
  }, [radUtile, radCat, radErreur]);

  useEffect(() => {
    // Les modèles Brugman sont locaux : sans Finimetal, la lecture de la base a échoué et on ne touche pas aux lignes.
    if (!radCat || !radCat.modeles.some((m) => m.fab !== 'Brugman')) return;
    const generated = genererRadiateurs(answers.radiateurs, radCat);
    setProject((p) => ({
      ...p,
      lines: mergeGenerated(p.lines, generated, (id) => radCat.produits.get(id), {
        moduleId: RADIATEURS_MODULE_ID,
        moduleLabel: 'Radiateurs',
        configLabel: `${answers.radiateurs.length} choix`,
      }),
    }));
  }, [answers.radiateurs, radCat]);

  // Module vannes et équipements : données locales, ne modifie que ses propres lignes.
  useEffect(() => {
    const generated = genererVannes(answers.vannes);
    setProject((p) => ({
      ...p,
      lines: mergeGenerated(p.lines, generated, produitVanne, {
        moduleId: VANNES_MODULE_ID,
        moduleLabel: 'Vannes et équipements',
        configLabel: configLabelVannes(answers.vannes),
      }),
    }));
  }, [answers.vannes]);

  // Module circulateurs, relevage, surpression : données locales, ne modifie que ses propres lignes.
  useEffect(() => {
    const generated = genererPompes(answers.pompes);
    setProject((p) => ({
      ...p,
      lines: mergeGenerated(p.lines, generated, produitPompe, {
        moduleId: POMPES_MODULE_ID,
        moduleLabel: 'Circulateurs, relevage, surpression',
        configLabel: configLabelPompes(answers.pompes),
      }),
    }));
  }, [answers.pompes]);

  // Module régulation : données locales, ne modifie que ses propres lignes.
  useEffect(() => {
    const generated = genererRegul(answers.regulation);
    setProject((p) => ({
      ...p,
      lines: mergeGenerated(p.lines, generated, produitRegul, {
        moduleId: REGULATION_MODULE_ID,
        moduleLabel: 'Vannes motorisées et régulation',
        configLabel: configLabelRegul(answers.regulation),
      }),
    }));
  }, [answers.regulation]);

  // Lien entre chaudières, réseaux, vannes motorisées et circulateurs.
  const etatChaufferie = useMemo<EtatChaufferie>(
    () => ({
      chaudiere: answers.chaudiere ? normalizeAnswers(answers.chaudiere) : null,
      rubis: answers.rubis !== null,
      pompes: answers.pompes,
      radiateurs: answers.radiateurs,
      regulation: answers.regulation,
      reseaux: answers.reseaux,
    }),
    [answers.chaudiere, answers.rubis, answers.pompes, answers.radiateurs, answers.regulation, answers.reseaux],
  );
  const chaufferie = useMemo(() => analyser(etatChaufferie), [etatChaufferie]);
  const agirChaufferie = (a: ActionChaufferie): void => {
    if (a.modif) setAnswers((prev) => ({ ...prev, ...a.modif }));
    if (a.aller === 'reseaux') openReseaux();
    else if (a.aller) setView(a.aller);
  };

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

  const warnings = useMemo(() => {
    const out: string[] = [];
    if (answers.chaudiere) out.push(...generateWarnings(normalizeAnswers(answers.chaudiere)));
    if (answers.rubis) {
      const kW = boilerPowerKw(answers.chaudiere);
      out.push(...generateRubisWarnings(normalizeRubisAnswers(answers.rubis, catalog, kW), catalog, kW));
    }
    if (radCat) out.push(...alertesRadiateurs(answers.radiateurs, radCat));
    out.push(...alertesVannes(answers.vannes));
    out.push(...alertesPompes(answers.pompes));
    out.push(...alertesRegul(answers.regulation), ...alertesChaufferie(etatChaufferie));
    return out;
  }, [answers, catalog, radCat, etatChaufferie]);

  const packGroups = useMemo(
    () =>
      PACK_GROUPS.map((g) => ({
        ...g,
        lines: visible.filter((l) => packGroupOf(l, catalog) === g.key),
      })).filter((g) => g.lines.length > 0),
    [visible, catalog],
  );

  const reseauxEcran = (
    <Suspense fallback={<p className="empty">Chargement des réseaux…</p>}>
      <Reseaux etat={etatChaufferie} onModif={(modif) => setAnswers((prev) => ({ ...prev, ...modif }))} />
    </Suspense>
  );

  // Vue 3D et pack à droite des configurateurs Varmax 2, Varfree Evo et Rubis Evo :
  // lignes de ces deux modules, régulation et circulateurs des réseaux, lignes libres,
  // sans les radiateurs ni les vannes.
  const installation = (
    <InstallationPanel
      groupes={packGroups
        .map((g) => ({
          ...g,
          lines: g.lines.filter(
            (l) =>
              l.manual ||
              'manual' in l.origin ||
              l.origin.moduleId === BOILER_MODULE_ID ||
              l.origin.moduleId === RUBIS_MODULE_ID ||
              l.origin.moduleId === REGULATION_MODULE_ID ||
              (l.origin.moduleId === POMPES_MODULE_ID && chaufferie.reseaux.some((r) => r.pompe)),
          ),
        }))
        .filter((g) => g.lines.length > 0)}
      reglages={{ kW: answers.chaudiere?.kW ?? 0, flue: answers.chaudiere?.flue ?? 'B23', reseaux: answers.regulation.length > 0 || answers.pompes.length > 0 ? reseauxScene(chaufferie) : undefined }}
      controle={view === 'regulation' ? null : <Chaufferie compact analyse={chaufferie} onAction={agirChaufferie} />}
      nomProjet={project.name}
      onQty={(key, q) => setProject((p) => ({ ...p, lines: setQty(p.lines, key, q) }))}
      onToggle={(key) => setProject((p) => ({ ...p, lines: toggleRemoved(p.lines, key) }))}
      onDelete={(key) => setProject((p) => ({ ...p, lines: removeManualLine(p.lines, key) }))}
      onListing={goPack}
    />
  );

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
        answers: {
          chaudiere: answers.chaudiere,
          rubis: answers.rubis,
          radiateurs: answers.radiateurs,
          vannes: answers.vannes,
          pompes: answers.pompes,
          regulation: answers.regulation,
          reseaux: answers.reseaux,
          demande: answers.demande,
        },
        lines: project.lines,
        status: project.status,
        discount_pct: project.discountPct,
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
    setAnswers(parseAnswers(p.answers));
    setCloudId(p.id);
    setShowCloud(false);
    setView('home');
    setCloudMsg('Projet chargé depuis Supabase.');
  }

  function openBoiler(family: 'varmax' | 'varfree'): void {
    setAnswers((prev) => {
      const base = prev.chaudiere ?? DEFAULT_ANSWERS;
      const sameFamily = base.family === family;
      const list = catalog?.powers(family) ?? [];
      const wantedKw = sameFamily ? base.kW : family === 'varmax' ? 180 : 70;
      const kW = list.includes(wantedKw) ? wantedKw : (list[0] ?? wantedKw);
      return {
        ...prev,
        chaudiere: normalizeAnswers({
          ...base,
          family,
          kW,
          flue: sameFamily ? base.flue : 'B23',
          v3vCircuits: sameFamily ? base.v3vCircuits : 0,
        }),
      };
    });
    setEtapeChaudiere(0);
    setView('boiler');
  }

  /** Réseaux de chauffage : dernière étape de la chaudière, ou page seule sans chaudière. */
  function openCalcul(c: Calcul): void {
    setCalcul(c);
    setView('dimensionnement');
    window.scrollTo(0, 0);
  }

  function openReseaux(): void {
    if (answers.chaudiere) setEtapeChaudiere(ETAPE_RESEAUX);
    setView(answers.chaudiere ? 'boiler' : 'reseaux');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function openRubis(): void {
    setAnswers((prev) => ({
      ...prev,
      rubis: normalizeRubisAnswers(prev.rubis ?? DEFAULT_RUBIS, catalog, boilerPowerKw(prev.chaudiere)),
    }));
    setView('rubis');
  }

  /** Espace Production de chaleur : on choisit d'abord le type, puis la marque. */
  function openChaleur(): void {
    setChaleurType(null);
    setChaleurMarque(null);
    setView('chaleur');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function removeBoiler(): void {
    setAnswers((prev) => ({ ...prev, chaudiere: null }));
  }

  function removeRubis(): void {
    setAnswers((prev) => ({ ...prev, rubis: null }));
  }

  function goPack(): void {
    setView('listing');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setPackPulse(true);
    window.setTimeout(() => setPackPulse(false), 900);
  }

  function copyPack(): void {
    const lines = project.lines.filter((l) => !l.removed);
    if (lines.length === 0) {
      setCopyMsg('Pack vide.');
      return;
    }
    const text = lines
      .map((l) => `${l.qty} ${l.designation} — Réf. ${l.reference || '—'}`)
      .join('\n');
    if (navigator.clipboard?.writeText) {
      navigator.clipboard
        .writeText(text)
        .then(() => {
          setCopyMsg('Pack copié.');
          window.setTimeout(() => setCopyMsg(''), 2500);
        })
        .catch(() => setCopyMsg('Copie impossible.'));
    } else {
      setCopyMsg('Copie impossible.');
    }
  }

  return (
    <div className="app">
      {intro !== 'open' && (
        <Welcome
          unfolding={intro === 'unfolding'}
          onEnter={() => {
            if (intro !== 'closed') return;
            setIntro('unfolding');
            window.setTimeout(() => setIntro('open'), 460);
          }}
        />
      )}
      <div className="top-shell">
      <header className="topbar">
        <div className="brand">
          <span className="logo">BIRD</span>
          <span className="brand-text">
            <strong>BIRD</strong>
            <span>Votre configurateur CVC clé en main</span>
          </span>
        </div>
        <div className="project-fields">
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
          {AFFICHER_PRIX && (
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
          )}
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

      <nav className="main-nav" aria-label="Menu principal">
        <button
          type="button"
          className={`nav-item ${view === 'home' ? 'nav-active' : ''}`}
          onClick={() => {
            setView('home');
          }}
        >
          Accueil
        </button>
        <button
          type="button"
          className={`nav-item ${view === 'chaleur' || view === 'boiler' || view === 'rubis' || view === 'reseaux' ? 'nav-active' : ''}`}
          onClick={openChaleur}
        >
          Production de chaleur
        </button>
        <button
          type="button"
          className={`nav-item ${view === 'radiateurs' ? 'nav-active' : ''}`}
          onClick={() => {
            setView('radiateurs');
          }}
        >
          Radiateurs
        </button>
        <button
          type="button"
          className={`nav-item ${view === 'vannes' ? 'nav-active' : ''}`}
          onClick={() => {
            setView('vannes');
          }}
        >
          Vannes Papillon & Brides
        </button>
        <button
          type="button"
          className={`nav-item ${view === 'pompes' || view === 'dimensionnement' ? 'nav-active' : ''}`}
          onClick={() => {
            setDepartPompe(undefined);
            setView('pompes');
          }}
        >
          Circulateurs &amp; Relevage
        </button>
        <button
          type="button"
          className={`nav-item ${view === 'regulation' ? 'nav-active' : ''}`}
          onClick={() => {
            setView('regulation');
          }}
        >
          Régulation
        </button>
        <button
          type="button"
          className={`nav-item ${view === 'listing' ? 'nav-active' : ''}`}
          onClick={goPack}
        >
          Listing
        </button>
        <button
          type="button"
          className={`nav-item ${showCloud ? 'nav-active' : ''}`}
          onClick={() => {
            void openCloud();
          }}
        >
          Mes projets
        </button>
        {userEmail ? (
          <button
            type="button"
            className="nav-item nav-user"
            title="Se déconnecter"
            onClick={() => {
              void handleSignOut();
            }}
          >
            {userEmail} · Déconnexion
          </button>
        ) : (
          <button
            type="button"
            className={`nav-item nav-auth ${showAuth ? 'nav-active' : ''}`}
            onClick={() => {
              openAuth('signin');
            }}
          >
            Connexion
          </button>
        )}
      </nav>
      </div>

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

      {showDemande && (
        <DemandePrixModal
          projet={project.name}
          lignes={project.lines}
          radiateurs={answers.radiateurs}
          cat={radCat}
          demande={answers.demande}
          onChange={(demande) => setAnswers((prev) => ({ ...prev, demande }))}
          onClose={() => setShowDemande(false)}
        />
      )}

      <main className={`layout ${view === 'listing' ? 'layout-wide' : ''}`}>
        <section className="work">
          {catalogError ? (
            <div className="card">
              <h2>Catalogue indisponible</h2>
              <p className="cloud-error">Erreur : {catalogError}</p>
            </div>
          ) : !catalog ? (
            <div className="card">
              <p className="hint">Chargement du catalogue…</p>
            </div>
          ) : view === 'boiler' && answers.chaudiere ? (
            <div className="avec-installation">
              <Configurator
                catalog={catalog}
                answers={answers.chaudiere}
                onChange={(next) => setAnswers((prev) => ({ ...prev, chaudiere: next }))}
                onReset={() => setAnswers((prev) => ({ ...prev, chaudiere: DEFAULT_ANSWERS }))}
                onHome={() => setView('home')}
                onDevis={goPack}
                rubisInPack={answers.rubis !== null}
                onAddRubis={openRubis}
                onRemoveRubis={removeRubis}
                step={etapeChaudiere}
                setStep={setEtapeChaudiere}
                reseaux={reseauxEcran}
              />
              {installation}
            </div>
          ) : view === 'reseaux' ? (
            <div className="avec-installation">
              <div className="config">
                <div className="rubis-top">
                  <button type="button" className="btn btn-ghost btn-sm" onClick={openChaleur}>← Production de chaleur</button>
                </div>
                {reseauxEcran}
              </div>
              {installation}
            </div>
          ) : view === 'rubis' && answers.rubis ? (
            <div className="avec-installation">
              <RubisConfigurator
                catalog={catalog}
                answers={answers.rubis}
                onChange={(next) => setAnswers((prev) => ({ ...prev, rubis: next }))}
                onReset={() => setAnswers((prev) => ({ ...prev, rubis: DEFAULT_RUBIS }))}
                onHome={() => setView('home')}
                onDevis={goPack}
                boilerPower={boilerPowerKw(answers.chaudiere)}
              />
              {installation}
            </div>
          ) : view === 'chaleur' ? (
            <div className="config chaleur-space">
              <section className="card chaleur-etape">
                <h2>Production de chaleur</h2>
                <p className="hint">Choisissez d’abord le type de produit.</p>
                <div className="pills" role="tablist" aria-label="Type de produit">
                  {(['chaudieres', 'ecs'] as const).map((type) => (
                    <button
                      key={type}
                      type="button"
                      role="tab"
                      aria-selected={chaleurType === type}
                      className={`pill ${chaleurType === type ? 'pill-on' : ''}`}
                      onClick={() => {
                        setChaleurType(type);
                        setChaleurMarque(null);
                      }}
                    >
                      {type === 'chaudieres' ? 'Chaudières' : 'Eau chaude sanitaire'}
                    </button>
                  ))}
                </div>
              </section>

              {!chaleurType && (
                <section className="card chaleur-etape">
                  <h2>Réseaux de chauffage</h2>
                  <p className="hint">Débit et HMT de chaque réseau : circulateur Wilo ou Grundfos et vanne 3 voies proposés.</p>
                  <div>
                    <button type="button" className="btn btn-primary" onClick={openReseaux}>
                      {answers.reseaux.length ? `Voir les réseaux (${answers.reseaux.length})` : 'Définir les réseaux'}
                    </button>
                  </div>
                </section>
              )}

              {chaleurType && (
                <section className="card chaleur-etape">
                  <h2>Marque</h2>
                  <div className="pills" role="tablist" aria-label="Marque">
                    <button
                      type="button"
                      role="tab"
                      aria-selected={chaleurMarque === 'Atlantic'}
                      className={`pill chaleur-marque ${chaleurMarque === 'Atlantic' ? 'pill-on' : ''}`}
                      onClick={() => setChaleurMarque('Atlantic')}
                    >
                      <MarqueLogo marque="Atlantic" />
                      Atlantic
                    </button>
                  </div>
                </section>
              )}

              {chaleurType && chaleurMarque && (
                <section className="card chaleur-etape">
                  <h2>{chaleurType === 'chaudieres' ? 'Chaudières' : 'Eau chaude sanitaire'} — Atlantic</h2>
                  <div className="hub-family-grid chaleur-grid">
                    {CHALEUR_PRODUITS.filter(
                      (p) => p.type === chaleurType && chaleurMarque === 'Atlantic',
                    ).map((p) => {
                      const active =
                        p.type === 'ecs'
                          ? answers.rubis !== null
                          : answers.chaudiere?.family === p.famille;
                      const open = (): void => {
                        if (p.type === 'ecs') openRubis();
                        else if (p.famille) openBoiler(p.famille);
                      };
                      const remove = (): void => {
                        if (p.type === 'ecs') removeRubis();
                        else removeBoiler();
                      };
                      return (
                        <div
                          key={p.slug}
                          className={`choice menu-card ${active ? 'choice-on' : ''}`}
                          role="button"
                          tabIndex={0}
                          onClick={open}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              open();
                            }
                          }}
                        >
                          <span className="menu-logo categorie-icone-sm">
                            <CategorieIcon type={p.type === 'ecs' ? 'ecs' : 'chaudiere'} size={34} />
                          </span>
                          <MarqueLogo marque="Atlantic" className="choix-marque" />
                          <span className="choice-badge">{p.badge}</span>
                          <strong>{p.nom}</strong>
                          <span className="choice-sub">{p.sous}</span>
                          {active && (
                            <>
                              <span className="pack-tag">Dans le pack</span>
                              <button
                                type="button"
                                className="btn btn-ghost btn-sm"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  remove();
                                }}
                              >
                                Retirer du pack
                              </button>
                            </>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}
            </div>
          ) : view === 'radiateurs' ? (
            radErreur ? (
              <div className="card">
                <h2>Radiateurs indisponibles</h2>
                <p className="cloud-error">Erreur : {radErreur}</p>
                <button type="button" className="btn btn-primary" onClick={() => setRadErreur(null)}>
                  Réessayer
                </button>
              </div>
            ) : !radCat ? (
              <div className="card">
                <p className="hint">Chargement des radiateurs…</p>
              </div>
            ) : (
              <RadiateursEspace
                cat={radCat}
                liste={answers.radiateurs}
                onChange={(radiateurs, codes) => {
                  setProject((p) => ({
                    ...p,
                    lines: p.lines.map((l) =>
                      l.productId && codes.includes(l.productId) && !l.manual
                        ? { ...l, touched: false, removed: false }
                        : l,
                    ),
                  }));
                  setAnswers((prev) => ({ ...prev, radiateurs }));
                }}
                onHome={() => setView('home')}
                onDemande={() => setShowDemande(true)}
                onDevis={goPack}
              />
            )
          ) : view === 'dimensionnement' ? (
            <Suspense fallback={<p className="empty">Chargement du calcul…</p>}>
              <Dimensionnement
                calcul={calcul}
                onCalcul={setCalcul}
                circulateur={dimension}
                onCirculateur={setDimension}
                relevage={relevage}
                onRelevage={setRelevage}
                puissanceProjet={etatChaufferie.chaudiere ? etatChaufferie.chaudiere.kW * etatChaufferie.chaudiere.qty : 0}
                onOuvrir={(d) => {
                  setDepartPompe(d);
                  setView('pompes');
                  window.scrollTo(0, 0);
                }}
                onHome={() => setView('home')}
              />
            </Suspense>
          ) : view === 'pompes' ? (
            <Suspense fallback={<p className="empty">Chargement du configurateur…</p>}>
              <PompesConfigurator
                key={departPompe ? `${departPompe.pompeId}-${departPompe.q}-${departPompe.h}` : 'libre'}
                depart={departPompe}
                onDimensionner={openCalcul}
                liste={answers.pompes}
                onChange={(pompes) => setAnswers((prev) => ({ ...prev, pompes }))}
                onHome={() => setView('home')}
                onDevis={goPack}
              />
            </Suspense>
          ) : view === 'regulation' ? (
            <Suspense fallback={<p className="empty">Chargement du configurateur…</p>}>
              <RegulationConfigurator
                liste={answers.regulation}
                onChange={(regulation) => setAnswers((prev) => ({ ...prev, regulation }))}
                analyse={chaufferie}
                onAction={agirChaufferie}
                onHome={() => setView('home')}
                onDevis={goPack}
                installation={installation}
              />
            </Suspense>
          ) : view === 'vannes' ? (
            <VannesConfigurator
              liste={answers.vannes}
              onChange={(vannes) => setAnswers((prev) => ({ ...prev, vannes }))}
              onHome={() => setView('home')}
              onDevis={goPack}
            />
          ) : view === 'listing' ? (
            <div className={`config listing-page ${packPulse ? 'bom-pulse' : ''}`} id="pack-complet">
              <section className="card listing-head">
                <div>
                  <h2>Listing final de prix</h2>
                  <span className="bom-count">
                    {activeCount} ligne(s) • {totalUnits} unité(s)
                  </span>
                  <div className="listing-projet">
                    <label>
                      <span>Nom du projet</span>
                      <input
                        value={project.name}
                        onChange={(e) => setProject((p) => ({ ...p, name: e.target.value }))}
                      />
                    </label>
                    <label>
                      <span>Client</span>
                      <input
                        value={project.client}
                        onChange={(e) => setProject((p) => ({ ...p, client: e.target.value }))}
                      />
                    </label>
                  </div>
                </div>
                <div className="bom-head-actions">
                  <button type="button" className="btn btn-ghost btn-sm" onClick={copyPack}>
                    Copier
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => {
                      if (project.lines.length === 0) return;
                      if (window.confirm('Vider le pack ? Toutes les lignes seront effacées.')) {
                        setProject((p) => ({ ...p, lines: [] }));
                        setAnswers((prev) => ({ ...prev, chaudiere: null, rubis: null, radiateurs: [], vannes: [], pompes: [], regulation: [], reseaux: [] }));
                        setView('home');
                      }
                    }}
                  >
                    Vider
                  </button>
                </div>
              </section>

              {copyMsg && <div className="bom-warning">{copyMsg}</div>}

              {warnings.map((w) => (
                <div className="bom-warning" key={w}>
                  {w}
                </div>
              ))}

              <div className="listing-grid">
                <section className="card listing-lines">
                  <div className="listing-cols listing-cols-head">
                    <span>Produit</span>
                    <span>Référence</span>
                    <span>Quantité</span>
                    <span></span>
                  </div>
                  {visible.length === 0 ? (
                    <p className="hint listing-empty">
                      La liste est vide. Choisis un équipement dans l’accueil ou ajoute une ligne
                      libre.
                    </p>
                  ) : (
                    packGroups.map((group) => (
                      <Fragment key={group.key}>
                        <div className="listing-group">{group.label}</div>
                        <ul className="bom-list">
                          {group.lines.map((line) => (
                            <BomRow
                              key={line.key}
                              line={line}
                              onQty={(q) =>
                                setProject((p) => ({ ...p, lines: setQty(p.lines, line.key, q) }))
                              }
                              onToggle={() =>
                                setProject((p) => ({
                                  ...p,
                                  lines: toggleRemoved(p.lines, line.key),
                                }))
                              }
                              onDelete={() =>
                                setProject((p) => ({
                                  ...p,
                                  lines: removeManualLine(p.lines, line.key),
                                }))
                              }
                            />
                          ))}
                        </ul>
                      </Fragment>
                    ))
                  )}
                  <footer className="listing-foot">
                    <span className="listing-foot-info">
                      {activeCount} ligne(s) • {totalUnits} unité(s)
                      <span className="listing-foot-hint">
                        Le PDF reprend toutes les références du listing.
                      </span>
                    </span>
                    <button
                      type="button"
                      id="demande"
                      className="btn btn-primary listing-cta"
                      disabled={activeCount === 0}
                      onClick={() => setShowDemande(true)}
                    >
                      Demande de prix
                    </button>
                  </footer>
                </section>

                <aside className="listing-aside">
                  <section className="card">
                    <h2>Total du projet</h2>
                    <div className="bom-totals">
                      <div className="bom-total-row">
                        <span>Total catalogue HT</span>
                        <strong>{formatEuro(priced.totalList)}</strong>
                      </div>
                      <div className="bom-total-row">
                        <label htmlFor="listing-remise">Remise</label>
                        <span className="bom-discount">
                          <input
                            id="listing-remise"
                            type="number"
                            min={0}
                            max={100}
                            step={0.5}
                            value={project.discountPct}
                            onChange={(e) => {
                              const v = Number(e.target.value);
                              setProject((p) => ({
                                ...p,
                                discountPct: Number.isFinite(v) ? Math.min(100, Math.max(0, v)) : 0,
                              }));
                            }}
                          />
                          <span>%</span>
                        </span>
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
                  </section>

                  <section className="card">
                    <ManualAdd
                      onAdd={(input) =>
                        setProject((p) => ({ ...p, lines: addManualLine(p.lines, input) }))
                      }
                    />
                  </section>
                </aside>
              </div>
            </div>
          ) : (
            <HomeMenu
              onChaleur={openChaleur}
              onRadiateurs={() => setView('radiateurs')}
              nbRadiateurs={answers.radiateurs.length}
              onPompes={() => {
                setDepartPompe(undefined);
                setView('pompes');
              }}
              onDimensionner={openCalcul}
              nbPompes={answers.pompes.length}
              onRegulation={() => setView('regulation')}
              nbRegulation={answers.regulation.length}
              onVannes={() => setView('vannes')}
              nbVannes={answers.vannes.length}
              onListing={goPack}
              nbLignes={activeCount}
            />
          )}
        </section>
      </main>
    </div>
  );
}

function BomRow({
  line,
  onQty,
  onToggle,
  onDelete,
}: {
  line: BomLine;
  onQty: (q: number) => void;
  onToggle: () => void;
  onDelete: () => void;
}) {
  const details = [line.characteristics, line.manual ? line.manufacturer : null, line.note]
    .filter((v): v is string => Boolean(v && v.trim()))
    .join(' • ');

  return (
    <li className={`bom-row listing-cols ${line.removed ? 'bom-removed' : ''}`}>
      <div className="bom-main">
        <div className="bom-title">
          {!line.manual && <MarqueLogo marque={line.manufacturer} className="bom-marque" />}
          <strong>{line.designation}</strong>
          {line.status === 'to_confirm' && (
            <span className="badge badge-warn" title={line.source?.note}>
              à confirmer
            </span>
          )}
          {line.touched && <span className="badge badge-edit">quantité modifiée</span>}
          {line.obsolete && <span className="badge badge-warn">n’est plus générée</span>}
        </div>
        {details && <div className="bom-sub">{details}</div>}
      </div>

      <span className={`bom-ref mono ${line.reference ? '' : 'bom-ref-vide'}`}>
        {line.reference || '—'}
      </span>

      <div className="bom-qty">
        <button
          type="button"
          className="bom-pas"
          aria-label={`Diminuer la quantité de ${line.designation}`}
          disabled={line.qty <= 0}
          onClick={() => onQty(line.qty - 1)}
        >
          −
        </button>
        <input
          type="number"
          min={0}
          step={1}
          value={line.qty}
          onChange={(e) => onQty(Number(e.target.value))}
          aria-label={`Quantité ${line.designation}`}
        />
        <button
          type="button"
          className="bom-pas"
          aria-label={`Augmenter la quantité de ${line.designation}`}
          onClick={() => onQty(line.qty + 1)}
        >
          +
        </button>
      </div>

      {line.manual ? (
        <button type="button" className="bom-action" onClick={onDelete}>
          Supprimer
        </button>
      ) : (
        <button type="button" className="bom-action" onClick={onToggle}>
          {line.removed ? 'Rétablir' : 'Retirer'}
        </button>
      )}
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
