export interface PostSummaryDto {
  id: number;
  platform: string;
  channel: string;
  format: string;
  theme: string;
  status: string;
  hook: string;
  caption: string;
  cta: string;
  hashtags: string[];
  scheduledAt: string | null;
  publishedAt: string | null;
  externalUrl: string | null;
  simulated?: boolean;
  error?: string | null;
  /** étape de fabrication en cours, ex. « 4/6 · Rendu des slides » */
  pipelineStep?: string | null;
  /** ce que le post promet et que le moteur livre en message privé */
  resource?: {
    kind: 'article' | 'guide' | 'outil';
    title: string | null;
    url: string | null;
    assetId: string | null;
    error: string | null;
    /** la ressource s'atteint par le lien du post, pas en commentant (LinkedIn) */
    viaLien?: boolean;
  };
  createdAt: string;
  commentTriggerKeyword: string | null;
  /** ce qui empêcherait le post de tenir ses promesses, en phrases (vide = conforme) */
  problemes?: ProblemeDto[];
  /** vidéo avatar : état de fabrication et adresse du MP4 */
  video?: {
    status: 'none' | 'pending' | 'ready' | 'failed';
    script: string | null;
    error: string | null;
    durationMs: number | null;
    url: string | null;
  };
  /** le compte qui publie, en clair : « Alexis Duquenoy », « page Odile AI », « Instagram » */
  surface?: string;
  /** compte LinkedIn qui publie (clé de connexion), null pour Instagram */
  liAccountKey?: string | null;
  /** clé de surface : « ig », la clé du compte LinkedIn, ou null = compte non attribué */
  surfaceKey?: string | null;
  /** miroir Facebook d'un post Instagram */
  facebook?: { prevu: boolean; url: string | null; error: string | null } | null;
  /** identifiants des visuels rendus, dans l'ordre (vignettes de validation) */
  vignettes?: string[];
  /** diffusion simultanée : ce post et ses copies sur les autres comptes */
  broadcast?: {
    group: string;
    surface: string;
    others: string[];
    /** le plus ancien du groupe : celui que l'on valide */
    original?: boolean;
    /** les copies, ouvrables une à une */
    members?: { id: number; surface: string; status: string; scheduledAt: string | null; platform: string }[];
  } | null;
  reviewSummary: { iterations: number; finalScores: Record<string, number>; passed: boolean } | null;
  newsTitle: string | null;
  newsUrl: string | null;
  slideCount: number;
}

export interface SurfaceDto {
  key: string;
  platform: 'linkedin' | 'instagram' | 'facebook';
  channel: string;
  label: string;
  initiales: string;
  actif: boolean;
  enPanne: boolean;
  panne: string;
}

export interface ProblemeDto {
  code: string;
  niveau: 'bloquant' | 'attention';
  message: string;
  /** une réécriture par le modèle (« Réaligner ») sait le corriger */
  reecriture?: boolean;
  corrigeable: boolean;
}

export interface SlideDto {
  id: number;
  idx: number;
  kind: string;
  content: Record<string, unknown> & { kind: string; title: string };
  renderAssetId: string | null;
  screenshotAssetId: string | null;
  heroAssetId: string | null;
  /** illustration détourée (PNG alpha) : placement réglable */
  heroCutout?: boolean;
}

export interface ReviewDto {
  id: number;
  iteration: number;
  reviewer: string;
  score: number;
  verdict: string;
  issues: { severity: string; slideIdx: number | null; target: string; problem: string; fix: string }[];
  passed: boolean;
  modelUsed: string;
  createdAt: string;
}

export interface PostDetailDto extends PostSummaryDto {
  slides: SlideDto[];
  reviews: ReviewDto[];
  clicks: number;
  /** profil personnel : le moteur prépare, la personne publie elle-même (stratégie LinkedIn 2026) */
  publieParLaPersonne?: boolean;
  /** le texte final, hashtags compris, tel qu'il faut le coller dans LinkedIn */
  texteAPublier?: string | null;
  /** le fait vécu raconté (banque de faits), et si le post attend encore le sien */
  faitId?: number | null;
  faitACompleter?: boolean;
  /** le post promotionnel du cycle : le seul qui nomme la marque et l'offre */
  promo?: boolean;
  /** part du texte réécrite par une personne (0 à 1), null si inconnue */
  reecriture?: number | null;
  /** les reposts commentés préparés pour les autres profils */
  reposts?: { compte: string; nom: string; texte: string }[];
  /** objets flottants choisis pour ce post */
  visualOverrides?: {
    float1?: string | null;
    float2?: string | null;
    float3?: string | null;
    float4?: string | null;
    floatSize?: number;
    floatLayout?: string;
    floatBleed?: boolean;
    floatTilt?: number;
    floatSlides?: 'centrees' | 'accroche' | 'toutes';
    heroPlacement?: 'centre' | 'haut' | 'droite' | 'gauche' | null;
    heroSize?: number | null;
  };
}

export interface NewsDto {
  id: number;
  title: string;
  summary: string | null;
  url: string;
  lang: string;
  source: string;
  publishedAt: string | null;
  score: number | null;
  scoreRelevance: number | null;
  scoreClick: number | null;
  scoreFinal: number | null;
  engagement: number | null;
  topics: string[];
  contentExtracted: boolean;
  reason: string | null;
  status: string;
  shortlistRank: number | null;
}

export interface CommentDto {
  id: number;
  platform: string;
  authorName: string;
  text: string;
  matchedKeyword: string | null;
  dmStatus: string;
  dmError?: string | null;
  /** refus Meta traduit en cause et en marche à suivre */
  dmCause?: string | null;
  dmRemede?: string | null;
  publicReplyStatus?: string;
  publicReplyError?: string | null;
  suggestedReply: string | null;
  externalPostUrl: string | null;
  createdTime: string;
}

/** Bilan de la messagerie Meta, lu sur le jeton qui sert vraiment aux envois. */
export interface MessagerieDiagDto {
  compteInstagram: { id: string; username: string } | null;
  page: { id: string; nom: string } | null;
  jetonDePage: { permissions: string[]; erreur: string | null };
  abonnementPage: { champs: string[]; erreur: string | null };
  fonctions: Record<string, { pret: boolean; manque: string[] }>;
  dernierRefus: { quand: string; message: string | null; cause: string | null; remede: string | null } | null;
}

export interface ConnectionWarningDto {
  provider: string;
  subject: string;
  level: 'warn' | 'error';
  message: string;
}

export interface SummaryDto {
  awaitingApproval: number;
  scheduled: number;
  published: number;
  /** posts de profil prêts, que la personne doit publier elle-même */
  aPublier?: number;
  /** part moyenne du texte réécrite par une personne, posts LinkedIn des 30 derniers jours */
  reecriture30j?: number | null;
  clicks7d: number;
  /** personnes atteintes et interactions des posts publiés sur 7 jours (dernier relevé) */
  reach7d: number;
  engagement7d: number;
  pendingComments: number;
  cadence: { due: boolean; reason: string };
  nextSlots: { instagram: string; linkedin: string };
  warnings: ConnectionWarningDto[];
}

/** Résultat d'une action sur un post (approbation, programmation…) */
export interface ActionOutcomeDto {
  ok: boolean;
  message: string;
  postId: number;
  scheduledAt?: string | null;
}

/** Créneau de publication configuré, avec le post qui l'occupe */
/** Une histoire chaude : reprise par plusieurs médias ou très partagée ces dernières heures. */
export interface TendanceDto {
  itemId: number;
  label: string;
  url: string;
  medias: number;
  engagement: number;
  chaleur: number;
  ageHeures: number;
  sources: string[];
  items: { id: number; title: string; url: string; source: string }[];
}

export interface SujetDto {
  id: number;
  label: string;
  reason: string | null;
  angles: { titre: string; angle: string }[];
  topics: string[];
  kind: 'actu' | 'douleur' | 'local' | 'saison' | 'cyber';
  score: number;
  sourcesCount: number;
  createdAt: string;
  items: { id: number; title: string; url: string; sourceId: number | null }[];
}

export interface SlotDto {
  at: string;
  platform: 'instagram' | 'linkedin';
  past: boolean;
  postId: number | null;
  postHook: string | null;
  /** les occupants du créneau, avec leur surface : un créneau est pris PAR COMPTE */
  posts?: { id: number; hook: string; surfaceKey: string }[];
}

export interface PostMetricsDto {
  fetchedAt: string;
  reach: number | null;
  impressions: number | null;
  likes: number | null;
  comments: number | null;
  shares: number | null;
  saves: number | null;
  engagement: number | null;
  partial: string | null;
}

export interface PostStatDto {
  id: number;
  hook: string;
  channel: string;
  format: string;
  publishedAt: string | null;
  externalUrl: string | null;
  simulated: boolean;
  clicks: number;
  comments: number;
  score: number;
  metrics: PostMetricsDto | null;
}

export interface ChannelStatsDto {
  channel: string;
  posts: number;
  withMetrics: number;
  reach: number;
  impressions: number;
  likes: number;
  comments: number;
  shares: number;
  saves: number;
  engagement: number;
  clicks: number;
}

export interface AnalyticsOverviewDto {
  days: number;
  totals: { posts: number; reach: number; engagement: number; clicks: number; withMetrics: number; followers: number | null };
  channels: ChannelStatsDto[];
  perDay: { day: string; reach: number; clicks: number; posts: number }[];
  bestSlots: { dow: number; hour: number; posts: number; total: number; label: string; avg: number }[];
  lastFetchAt: string | null;
  warnings: ConnectionWarningDto[];
  connected: { linkedin: boolean; instagram: boolean };
}

export interface OauthTokenDto {
  provider: string;
  subject: string;
  externalId: string;
  expiresAt: string | null;
  scopes: string;
  updatedAt: string;
  refreshable: boolean;
  meta: Record<string, unknown> | null;
}

export interface ConnectionCheckDto {
  provider: string;
  subject: string;
  label: string;
  ok: boolean;
  detail: string;
  checkedAt: string;
}

/** Image de la bibliothèque (studio, upload, détourage) */
export interface LibraryImageDto {
  id: string;
  width: number | null;
  height: number | null;
  mime: string;
  createdAt: string;
  source: 'studio' | 'upload' | 'cutout' | 'monochrome' | 'edit';
  prompt: string | null;
  cutout: boolean;
  monochrome: boolean;
  model: string | null;
  op: string | null;
}

/** Catalogue Freepik / Magnific : modèles de génération et outils d'édition */
export interface ImageModelsDto {
  available: boolean;
  provider: 'auto' | 'gemini' | 'freepik';
  defaultModel: string;
  models: { id: string; label: string; family: string; speed: string; note: string | null; recommended: boolean }[];
  edits: { id: string; label: string; needsPrompt: boolean; needsReference: boolean; hint: string }[];
  styles: { id: 'full' | 'objets' | 'chrome' | 'personnage'; label: string; hint: string }[];
  defaultStyle: 'auto' | 'full' | 'objets' | 'chrome' | 'personnage';
  /** image de référence par style (asset de la bibliothèque) */
  references: { full?: string | null; objets?: string | null; chrome?: string | null; personnage?: string | null };
  notesByStyle: { full?: string; objets?: string; chrome?: string };
  cutoutStyles: string[];
  /** modèle par style (vide = modèle par défaut) */
  modelByStyle: { full?: string; objets?: string; chrome?: string };
  /** couleurs signature proposées */
  popPresets: { id: string; hex: string; label: string }[];
  /** PUBLIC_URL en https : requis pour passer une référence aux modèles Google */
  publicHttps: boolean;
}

/** Proposition de l'agent visuel (capture d'écran ou image générée) */
export interface VisualCandidateDto {
  id: string;
  width: number | null;
  height: number | null;
  createdAt: string;
  origin: 'screenshot' | 'image';
  label: string;
  why?: string;
  url?: string;
  prompt?: string;
  slideIdx: number | null;
  model?: string;
  monochrome?: boolean;
  style?: 'full' | 'objets' | 'chrome' | 'personnage';
  cutout?: boolean;
  popColor?: string | null;
  /** série d'objets cohérents */
  set?: string;
  setIdx?: number;
  batch: number;
}

/** Clés des apps LinkedIn / Meta (identifiants publics, secrets jamais renvoyés) */
export interface OauthAppsDto {
  linkedin: { clientId: string; secretSet: boolean; source: 'dashboard' | 'env' | 'aucune'; configured: boolean };
  meta: { appId: string; secretSet: boolean; verifyToken: string; configId: string; source: 'dashboard' | 'env' | 'aucune'; configured: boolean };
  framer: { projectUrl: string; secretSet: boolean; configured: boolean };
  heygen: { secretSet: boolean; configured: boolean };
  updatedAt: string | null;
  urls: { linkedinRedirect: string; metaRedirect: string; metaWebhook: string };
}

/** Consommation des modèles de langage : ce qui a été dépensé, et par quelle tâche. */
export interface LlmUsageDto {
  aujourdhui: { jour: string; appels: number; entree: number; sortie: number; cout: number };
  plafond: number | null;
  partUtilisee: number | null;
  jours: { jour: string; appels: number; entree: number; sortie: number; cout: number }[];
  repartition: {
    /** le métier (« post:redaction », « studio:copy »…) ; la tâche pour les lignes d'avant le suivi par métier */
    label: string;
    task: string;
    provider: string;
    appels: number;
    tokens: number;
    cout: number;
    /** reprises après réponse invalide, et leur coût */
    reprises: number;
    coutReprises: number;
  }[];
}
