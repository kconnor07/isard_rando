/**
 * Des SUJETS, pas des articles.
 *
 * La veille remonte des dizaines d'items par jour. Un item seul ne dit pas s'il y
 * a matière à un post : c'est quand trois sources parlent de la même chose dans la
 * semaine qu'un thème devient un sujet. Ce module regroupe les items par thème,
 * fait nommer chaque groupe et proposer trois angles, écarte ce qui a déjà été
 * publié, et y ajoute les rendez-vous du calendrier des PME. Le fondateur choisit
 * alors un sujet et un angle, au lieu de lire une liste d'articles.
 */
import { and, desc, eq, gt, inArray, ne } from 'drizzle-orm';
import { z } from 'zod';
import { db, schema } from '../db/client.js';
import { logger } from '../lib/logger.js';
import { completeJson } from '../llm/router.js';
import { normalizeTitle, titleSimilarity } from '../scraper/dedupe.js';
import { rendezVousCyberDuMoment } from '../scraper/cyber.js';
import { marronniersDuMoment } from '../scraper/saison.js';

/** Un tableau d'identifiants en JSON, ou rien. */
function lireIds(json: string | null | undefined): number[] {
  try {
    const v = json ? (JSON.parse(json) as unknown) : [];
    return Array.isArray(v) ? v.filter((x): x is number => typeof x === 'number') : [];
  } catch {
    return [];
  }
}

/** Un groupe d'items qui parlent de la même chose. */
export interface Groupe {
  itemIds: number[];
  titres: string[];
  topics: string[];
  sourceIds: number[];
  score: number;
  /** médias distincts, échos du dédoublonnage compris */
  medias: number;
  /** une actualité chaude : fort potentiel de clic ou fort signal social, en moins de 36 h */
  chaud: boolean;
}

export interface AngleSujet {
  titre: string;
  angle: string;
}

const JACCARD_MIN = 0.34;
/** Deux titres qui se ressemblent beaucoup parlent du même fait, même sans sujet commun. */
const TITRE_PROCHE = 0.5;
const FENETRE_JOURS = 7;
const MAX_SUJETS = 12;

function jaccard(a: string[], b: string[]): number {
  if (a.length === 0 || b.length === 0) return 0;
  const sa = new Set(a);
  const sb = new Set(b);
  let commun = 0;
  for (const t of sa) if (sb.has(t)) commun++;
  return commun / (sa.size + sb.size - commun);
}

interface ItemPourGroupe {
  id: number;
  title: string;
  topics: string[];
  sourceId: number | null;
  score: number;
  /** les autres médias qui ont repris l'histoire (dédoublonnage) */
  echoSources?: number[];
  echoes?: number;
  /** actualité chaude : clic ≥ 40 ou engagement ≥ 45, publiée il y a moins de 36 h */
  chaud?: boolean;
}

/** Les médias d'un groupe : ses sources, plus celles des échos. */
function compterMedias(sourceIds: number[], items: ItemPourGroupe[]): number {
  const medias = new Set(sourceIds);
  let sansSource = 0;
  for (const it of items) {
    for (const s of it.echoSources ?? []) medias.add(s);
    sansSource += Math.max(0, (it.echoes ?? 0) - (it.echoSources ?? []).length);
  }
  return Math.max(1, medias.size + sansSource);
}

/**
 * Regroupement glouton : chaque item rejoint le premier groupe avec lequel il
 * partage assez de sujets (ou un titre très proche), sinon il ouvre le sien.
 * Fonction pure, testée — le reste du module dépend de la base et du modèle.
 */
export function grouperParSujet(items: ItemPourGroupe[]): Groupe[] {
  const groupes: (Groupe & { items: ItemPourGroupe[] })[] = [];
  for (const item of [...items].sort((a, b) => b.score - a.score)) {
    const proche = groupes.find(
      (g) => jaccard(g.topics, item.topics) >= JACCARD_MIN || g.titres.some((t) => titleSimilarity(t, item.title) >= TITRE_PROCHE),
    );
    if (proche) {
      proche.itemIds.push(item.id);
      proche.titres.push(item.title);
      for (const t of item.topics) if (!proche.topics.includes(t)) proche.topics.push(t);
      // Le buzz : une histoire reprise par un média de plus pèse bien plus qu'un
      // deuxième article de la même source.
      const nouveauMedia = Boolean(item.sourceId && !proche.sourceIds.includes(item.sourceId));
      if (item.sourceId && nouveauMedia) proche.sourceIds.push(item.sourceId);
      proche.score = Math.max(proche.score, item.score) + item.score * (nouveauMedia ? 0.25 : 0.05);
      proche.items.push(item);
      proche.chaud = proche.chaud || Boolean(item.chaud);
      continue;
    }
    groupes.push({
      itemIds: [item.id],
      titres: [item.title],
      topics: [...item.topics],
      sourceIds: item.sourceId ? [item.sourceId] : [],
      score: item.score,
      medias: 1,
      chaud: Boolean(item.chaud),
      items: [item],
    });
  }
  // Les échos comptent comme des médias, et une histoire reprise pèse plus lourd.
  for (const g of groupes) {
    g.medias = compterMedias(g.sourceIds, g.items);
    const echos = g.medias - g.sourceIds.length;
    if (echos > 0) g.score += Math.min(0.5, 0.15 * echos) * Math.max(...g.items.map((i) => i.score));
  }
  return groupes.sort((a, b) => b.score - a.score).map(({ items: _items, ...g }) => g);
}

/**
 * Ce qui a déjà été raconté : les accroches des posts des deux derniers mois, les
 * titres des articles du blog, et les items déjà transformés en post. Un sujet
 * qui ressemble à l'un d'eux n'est pas reproposé.
 */
export function dejaTraite(now = new Date()): string[] {
  const depuis = new Date(now.getTime() - 60 * 86400000).toISOString();
  const hooks = db
    .select({ hook: schema.posts.hook, caption: schema.posts.caption })
    .from(schema.posts)
    .where(gt(schema.posts.createdAt, depuis))
    .all()
    .map((p) => p.hook);
  const articles = db
    .select({ title: schema.articles.title })
    .from(schema.articles)
    .where(gt(schema.articles.createdAt, depuis))
    .all()
    .map((a) => a.title);
  const utilises = db
    .select({ title: schema.newsItems.title })
    .from(schema.newsItems)
    .where(and(eq(schema.newsItems.status, 'used'), gt(schema.newsItems.fetchedAt, depuis)))
    .all()
    .map((n) => n.title);
  return [...hooks, ...articles, ...utilises].filter((t) => t && t.trim().length > 0);
}

/** Un sujet déjà raconté, au titre près. */
export function ressembleADejaTraite(label: string, deja: string[]): boolean {
  return deja.some((t) => titleSimilarity(t, label) >= 0.45 || partageLesMotsForts(t, label));
}

function partageLesMotsForts(a: string, b: string): boolean {
  const ma = new Set(normalizeTitle(a));
  const mb = normalizeTitle(b);
  if (ma.size < 3 || mb.length < 3) return false;
  const communs = mb.filter((m) => ma.has(m)).length;
  return communs >= Math.min(4, Math.ceil(Math.min(ma.size, mb.length) * 0.7));
}

const sujetsSchema = z.object({
  sujets: z.array(
    z.object({
      groupe: z.number().int(),
      label: z.string().min(10).max(140),
      reason: z.string().min(10).max(320),
      angles: z.array(z.object({ titre: z.string().min(3).max(40), angle: z.string().min(15).max(280) })).min(2).max(3),
      garder: z.boolean(),
    }),
  ),
});

export interface SujetsSummary {
  groupes: number;
  crees: number;
  ecartesDejaTraites: number;
  saison: number;
  /** rendez-vous cybersécurité proposés */
  cyber: number;
}

/**
 * Construit les sujets du moment à partir des items des sept derniers jours,
 * puis ajoute les rendez-vous du calendrier des PME. Idempotent : un sujet déjà
 * présent est mis à jour (nouveaux items, nouveau score), pas dupliqué.
 */
export async function construireSujets(now = new Date()): Promise<SujetsSummary> {
  const depuis = new Date(now.getTime() - FENETRE_JOURS * 86400000).toISOString();
  const items = db
    .select()
    .from(schema.newsItems)
    .where(
      and(
        inArray(schema.newsItems.status, ['scored', 'shortlisted']),
        gt(schema.newsItems.fetchedAt, depuis),
        ne(schema.newsItems.status, 'discarded'),
      ),
    )
    .orderBy(desc(schema.newsItems.scoreTotal))
    .limit(120)
    .all();

  const groupes = grouperParSujet(
    items.map((it) => ({
      id: it.id,
      title: it.title,
      topics: it.topics ? (JSON.parse(it.topics) as string[]) : [],
      sourceId: it.sourceId,
      score: it.scoreFinal ?? it.scoreTotal ?? 0,
      echoes: it.echoes,
      echoSources: lireIds(it.echoSources),
      chaud:
        (now.getTime() - new Date(it.publishedAt ?? it.fetchedAt).getTime()) / 3_600_000 <= 36 &&
        ((it.scoreClick ?? 0) >= 40 || (it.engagement ?? 0) >= 45),
    })),
  )
    // Un sujet mérite ce nom quand plusieurs médias en parlent (échos compris), quand
    // il est chaud (fort clic ou fort signal social, tout récent), ou quand un seul
    // item est excellent. Le reste reste dans la liste d'articles.
    .filter((g) => g.itemIds.length >= 2 || g.medias >= 2 || g.chaud || g.score >= 75)
    .slice(0, MAX_SUJETS);

  const resume: SujetsSummary = { groupes: groupes.length, crees: 0, ecartesDejaTraites: 0, saison: 0, cyber: 0 };
  const deja = dejaTraite(now);

  if (groupes.length > 0) {
    const liste = groupes
      .map(
        (g, i) =>
          `[groupe=${i}] (${g.itemIds.length} article${g.itemIds.length > 1 ? 's' : ''}, ${g.medias} média${g.medias > 1 ? 's' : ''}${g.chaud ? ', TENDANCE : repris ou très partagé ces 36 dernières heures' : ''}, sujets : ${g.topics.slice(0, 6).join(', ') || 'aucun'})\n- ${g.titres.slice(0, 6).join('\n- ')}`,
      )
      .join('\n\n');
    try {
      const { value } = await completeJson(
        {
          task: 'scoring',
          label: 'veille:sujets',
          tier: 'fast',
          system: `Tu es le rédacteur en chef de la veille d'Odile AI, agence française d'automatisation IA pour les PME et TPE, basée à Toulouse.
Tu cherches des SUJETS de publication LinkedIn qui font cliquer un dirigeant de petite entreprise :
d'abord l'actualité IA dont tout le monde parle en ce moment, racontée par ce qu'elle change pour lui ;
ensuite les sujets de fond (cas d'entreprises, échéances, méthodes).`,
          prompt: `Voici des groupes d'articles remontés par la veille cette semaine. Pour chacun, dis s'il y a
un vrai sujet de post pour une PME française, et lequel.

Pour chaque groupe :
- "label" : le sujet en une phrase, du point de vue du dirigeant. Pour une actualité chaude, nomme-la
  et dis ce qu'elle change (« ChatGPT affiche de la pub : ce que vos équipes y écrivent devient une cible »),
  pour un sujet de fond, parle du bénéfice (« Les relances de factures qui partent toutes seules »).
  Un groupe repris par plusieurs médias dans les 48 dernières heures est une TENDANCE : c'est la priorité.
- "reason" : pourquoi ce sujet maintenant, en une ou deux phrases, avec le chiffre marquant s'il y en a un.
- "angles" : deux ou trois façons différentes de le traiter, chacune avec un "titre" court (le type d'angle)
  et un "angle" (ce que le post raconterait concrètement). Varie : le cas d'entreprise chiffré, la méthode
  pas à pas, l'erreur à éviter, le calcul du temps gagné, la prise de position.
- "garder" : false si le groupe n'intéresse pas un dirigeant de PME (actu corporate, levée de fonds,
  recherche, politique, annonce produit sans usage concret, promotion d'un éditeur par lui-même,
  grand groupe sans leçon transposable, chiffre étranger sans lien avec la France), ou s'il redit
  un sujet déjà publié ; true sinon. Sois exigeant : mieux vaut trois bons sujets que huit moyens.
  Si deux groupes parlent du même thème (deux statistiques d'adoption de l'IA par les PME, deux
  histoires d'appels clients…), ne garde que le meilleur : le lecteur verrait deux fois la même chose.

SUJETS DÉJÀ PUBLIÉS ces deux derniers mois, à ne pas reproposer :
${deja.slice(0, 40).map((t) => `- ${t}`).join('\n') || '- (aucun)'}

GROUPES :

${liste}`,
          maxTokens: 4000,
        },
        sujetsSchema,
      );
      for (const s of value.sujets) {
        const g = groupes[s.groupe];
        if (!g || !s.garder) continue;
        if (ressembleADejaTraite(s.label, deja)) {
          resume.ecartesDejaTraites++;
          continue;
        }
        if (enregistrerSujet({
          label: s.label,
          reason: s.reason,
          angles: s.angles,
          topics: g.topics.slice(0, 6),
          itemIds: g.itemIds,
          sourcesCount: g.medias,
          score: Math.round(g.score * 10) / 10,
          kind: 'actu',
        })) resume.crees++;
      }
    } catch (err) {
      logger.warn({ err: String(err).slice(0, 200) }, 'construction des sujets de veille en échec');
    }
  }

  // Les rendez-vous du calendrier : aucun appel au modèle, ils sont écrits d'avance.
  for (const m of marronniersDuMoment(now)) {
    if (ressembleADejaTraite(m.label, deja)) continue;
    if (enregistrerSujet({
      label: m.label,
      reason: m.reason,
      angles: m.angles,
      topics: m.topics,
      itemIds: [],
      sourcesCount: 0,
      score: 60,
      kind: 'saison',
    })) resume.saison++;
  }

  // Les rendez-vous cybersécurité : la checklist, puis deux rubriques qui tournent chaque semaine.
  for (const r of rendezVousCyberDuMoment(now)) {
    if (ressembleADejaTraite(r.label, deja)) continue;
    if (enregistrerSujet({
      label: r.label,
      reason: r.reason,
      angles: r.angles,
      topics: r.topics,
      itemIds: [],
      sourcesCount: 0,
      score: 58,
      kind: 'cyber',
    })) resume.cyber++;
  }

  return resume;
}

interface SujetAEnregistrer {
  label: string;
  reason: string;
  angles: AngleSujet[];
  topics: string[];
  itemIds: number[];
  sourcesCount: number;
  score: number;
  kind: 'actu' | 'douleur' | 'local' | 'saison' | 'cyber';
}

/**
 * Deux sujets bâtis sur les mêmes articles racontent la même chose, quel que soit
 * le titre que le modèle leur a donné d'une construction à l'autre (« Seules 5 %
 * des PME… », « Pourquoi 95 % des PME… »). Un sujet d'un seul article est le jumeau
 * de tout sujet qui contient cet article ; au-delà, il faut partager la moitié.
 */
export function memesArticles(a: number[], b: number[]): boolean {
  if (a.length === 0 || b.length === 0) return false;
  const sa = new Set(a);
  const communs = b.filter((id) => sa.has(id)).length;
  return communs > 0 && communs >= Math.ceil(Math.min(sa.size, new Set(b).size) / 2);
}

function idsDe(itemIds: string): number[] {
  try {
    return JSON.parse(itemIds) as number[];
  } catch {
    return [];
  }
}

/** Crée le sujet, ou met à jour celui qui dit déjà la même chose. Renvoie vrai si c'est un nouveau. */
export function enregistrerSujet(sujet: SujetAEnregistrer): boolean {
  const now = new Date().toISOString();
  const tous = db.select().from(schema.newsSubjects).all();
  // Des articles déjà écartés par le fondateur ne reviennent pas sous un autre titre.
  if (tous.some((e) => e.status === 'ecarte' && memesArticles(idsDe(e.itemIds), sujet.itemIds))) return false;
  const existants = tous.filter((e) => e.status !== 'ecarte');
  // Exigeant sur les titres : deux sujets proches mais distincts (« les devis » et
  // « les relances ») doivent rester deux sujets. Seul un quasi-doublon fusionne —
  // ou un sujet construit sur les mêmes articles, qui en est un par définition.
  const jumeau = existants.find(
    (e) =>
      memesArticles(idsDe(e.itemIds), sujet.itemIds) ||
      titleSimilarity(e.label, sujet.label) >= 0.6 ||
      partageLesMotsForts(e.label, sujet.label),
  );
  if (jumeau) {
    // Déjà utilisé : on ne le ressuscite pas, on ne le remonte pas dans la liste.
    if (jumeau.status === 'utilise') return false;
    const anciens = JSON.parse(jumeau.itemIds) as number[];
    const fusion = [...new Set([...anciens, ...sujet.itemIds])];
    db.update(schema.newsSubjects)
      .set({
        itemIds: JSON.stringify(fusion),
        sourcesCount: Math.max(jumeau.sourcesCount, sujet.sourcesCount),
        // Le score suit l'actualité : un sujet qui retombe doit pouvoir descendre.
        score: sujet.score,
        reason: sujet.reason || jumeau.reason,
        updatedAt: now,
      })
      .where(eq(schema.newsSubjects.id, jumeau.id))
      .run();
    return false;
  }
  db.insert(schema.newsSubjects)
    .values({
      label: sujet.label,
      reason: sujet.reason,
      angles: JSON.stringify(sujet.angles),
      topics: JSON.stringify(sujet.topics),
      itemIds: JSON.stringify(sujet.itemIds),
      sourcesCount: sujet.sourcesCount,
      score: sujet.score,
      kind: sujet.kind,
      createdAt: now,
      updatedAt: now,
    })
    .run();
  return true;
}

/**
 * Garde, dans l'ordre, les sujets qui apportent quelque chose de neuf : un sujet
 * dont tous les articles sont déjà derrière un sujet mieux classé, ou dont le titre
 * redit celui d'un sujet déjà gardé, n'est pas reproposé. Fonction pure, testée.
 */
export function sujetsDistincts<T extends { label: string; itemIds: number[]; topics?: string[] }>(sujets: T[], limit: number): T[] {
  const gardes: T[] = [];
  const vus = new Set<number>();
  for (const s of sujets) {
    if (gardes.length >= limit) break;
    const dejaCouvert = s.itemIds.length > 0 && s.itemIds.every((id) => vus.has(id));
    const memeTitre = gardes.some((g) => titleSimilarity(g.label, s.label) >= 0.5 || partageLesMotsForts(g.label, s.label));
    // Même thème, autres articles (deux statistiques d'adoption, deux histoires d'appels
    // téléphoniques) : pour le lecteur, c'est la même chose deux fois.
    const memeTheme = (s.topics?.length ?? 0) >= 2 && gardes.some((g) => (g.topics?.length ?? 0) >= 2 && jaccard(g.topics!, s.topics!) >= 0.5);
    if (dejaCouvert || memeTitre || memeTheme) continue;
    gardes.push(s);
    for (const id of s.itemIds) vus.add(id);
  }
  return gardes;
}

/**
 * Change le statut d'un sujet et de ses jumeaux (mêmes articles) : un sujet écrit
 * ou écarté ne doit pas revenir le lendemain sous un autre titre.
 */
export function marquerSujet(id: number, status: 'utilise' | 'ecarte', postId: number | null = null): number {
  const cible = db.select().from(schema.newsSubjects).where(eq(schema.newsSubjects.id, id)).get();
  if (!cible) return 0;
  const now = new Date().toISOString();
  db.update(schema.newsSubjects)
    .set({ status, ...(status === 'utilise' ? { postId } : {}), updatedAt: now })
    .where(eq(schema.newsSubjects.id, id))
    .run();
  const ids = idsDe(cible.itemIds);
  if (ids.length === 0) return 1;
  const jumeaux = db
    .select({ id: schema.newsSubjects.id, itemIds: schema.newsSubjects.itemIds })
    .from(schema.newsSubjects)
    .where(and(eq(schema.newsSubjects.status, 'nouveau'), ne(schema.newsSubjects.id, id)))
    .all()
    .filter((s) => memesArticles(ids, idsDe(s.itemIds)))
    .map((s) => s.id);
  if (jumeaux.length > 0) {
    db.update(schema.newsSubjects).set({ status, updatedAt: now }).where(inArray(schema.newsSubjects.id, jumeaux)).run();
  }
  return 1 + jumeaux.length;
}

function idsTopics(topics: string | null): string[] {
  try {
    return (JSON.parse(topics ?? '[]') as string[]).map((t) => t.toLowerCase());
  } catch {
    return [];
  }
}

/** Les thèmes des articles qui ont servi aux posts des dix derniers jours. */
export function themesPublies(now = new Date()): Set<string> {
  const depuis = new Date(now.getTime() - 10 * 86400000).toISOString();
  const ids = db
    .select({ id: schema.posts.newsItemId })
    .from(schema.posts)
    .where(gt(schema.posts.createdAt, depuis))
    .all()
    .map((p) => p.id)
    .filter((id): id is number => id != null);
  if (ids.length === 0) return new Set();
  const themes = new Set<string>();
  for (const it of db.select({ topics: schema.newsItems.topics }).from(schema.newsItems).where(inArray(schema.newsItems.id, [...new Set(ids)])).all()) {
    for (const t of idsTopics(it.topics)) themes.add(t);
  }
  return themes;
}

/** Au-delà, un sujet d'actualité dont aucun article n'est plus récent n'est plus proposé. */
export const SUJET_EXPIRE_JOURS = 7;

/**
 * Fraîcheur d'un sujet d'après son article le plus récent : plein tarif le premier
 * jour, puis 12 % de moins par jour, 0 au-delà de sept jours. Fonction pure, testée.
 */
export function fraicheurSujet(dernierArticle: string | null, now: Date): number {
  if (!dernierArticle) return 0.9;
  const jours = (now.getTime() - new Date(dernierArticle).getTime()) / 86400000;
  if (Number.isNaN(jours) || jours <= 1) return 1;
  if (jours > SUJET_EXPIRE_JOURS) return 0;
  return Math.round((1 - (jours - 1) * 0.12) * 1000) / 1000;
}

/** Les sujets à proposer, le plus fort et le plus frais d'abord, avec leurs articles — un seul sujet par article. */
export function sujetsDuMoment(limit = 12, now = new Date()) {
  const recents = themesPublies(now);
  const candidats = db
    .select()
    .from(schema.newsSubjects)
    .where(eq(schema.newsSubjects.status, 'nouveau'))
    .all()
    .map((s) => {
      const itemIds = idsDe(s.itemIds);
      const dates = itemIds.length
        ? db
            .select({ publishedAt: schema.newsItems.publishedAt, fetchedAt: schema.newsItems.fetchedAt })
            .from(schema.newsItems)
            .where(inArray(schema.newsItems.id, itemIds))
            .all()
            .map((d) => d.publishedAt ?? d.fetchedAt)
            .filter((d): d is string => Boolean(d))
            .sort()
        : [];
      // Un sujet de saison n'a pas d'article : il vit au rythme du calendrier.
      const fraicheur = s.kind === 'saison' || s.kind === 'cyber' ? 1 : fraicheurSujet(dates.at(-1) ?? null, now);
      const topics = idsTopics(s.topics);
      // Un thème déjà publié ces derniers jours passe au second plan (pas interdit :
      // une vraie nouveauté sur le même thème peut encore passer devant).
      const redite = recents.size > 0 && topics.length >= 2 && topics.filter((t) => recents.has(t)).length / topics.length >= 0.6;
      return { ...s, itemIds, topics, rang: s.score * fraicheur * (redite ? 0.6 : 1), fraicheur };
    })
    .filter((s) => s.fraicheur > 0)
    .sort((a, b) => b.rang - a.rang);
  const sujets = sujetsDistincts(candidats, limit);
  return sujets.map((s) => {
    const ids = s.itemIds;
    const items = ids.length
      ? db
          .select({ id: schema.newsItems.id, title: schema.newsItems.title, url: schema.newsItems.url, sourceId: schema.newsItems.sourceId })
          .from(schema.newsItems)
          .where(inArray(schema.newsItems.id, ids))
          .all()
      : [];
    return {
      id: s.id,
      label: s.label,
      reason: s.reason,
      angles: JSON.parse(s.angles) as AngleSujet[],
      topics: s.topics,
      kind: s.kind,
      score: Math.round(s.rang * 10) / 10,
      sourcesCount: s.sourcesCount,
      createdAt: s.createdAt,
      items,
    };
  });
}

/** L'item de veille le plus fort d'un sujet : c'est lui que le rédacteur recevra. */
export function itemPrincipal(subjectId: number): number | null {
  const sujet = db.select().from(schema.newsSubjects).where(eq(schema.newsSubjects.id, subjectId)).get();
  if (!sujet) return null;
  const ids = JSON.parse(sujet.itemIds) as number[];
  if (ids.length === 0) return null;
  const meilleur = db
    .select({ id: schema.newsItems.id })
    .from(schema.newsItems)
    .where(inArray(schema.newsItems.id, ids))
    .orderBy(desc(schema.newsItems.scoreFinal), desc(schema.newsItems.scoreTotal))
    .limit(1)
    .get();
  return meilleur?.id ?? null;
}
