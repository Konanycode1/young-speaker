import { Prisma, type ArticleStatus } from "@prisma/client";
import { db } from "@/lib/db";
import { avatarColor, initials } from "@/lib/utils";

export const publishedArticle = { status: "APPROVED", deletedAt: null } satisfies Prisma.ArticleWhereInput;
export const articleCardInclude = { category: true, campaign: true, author: { include: { profile: true } } } satisfies Prisma.ArticleInclude;

// Forme attendue par ExplorerCard.
export function toExplorerArticle(article: Prisma.ArticleGetPayload<{ include: typeof articleCardInclude }>) {
  const author = article.author.profile?.displayName ?? "Young Speaker";
  return {
    slug: article.slug,
    title: article.title,
    excerpt: article.excerpt,
    category: article.category.name,
    campaign: article.campaign?.name ?? null,
    author,
    initials: initials(author),
    color: avatarColor(article.author.profile?.username ?? article.authorId),
    votes: article.voteCount,
    views: article.views,
    comments: article.commentCount,
    readTime: Math.max(2, Math.ceil(article.content.split(/\s+/).length / 220)),
    date: new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short", year: "numeric" }).format(article.publishedAt ?? article.createdAt),
    sensitive: article.sensitiveWarning ?? undefined,
    content: article.content.split(/\n\n+/),
  };
}

// Même nettoyage en JavaScript et en SQL : « sante » trouve « Santé », « l'ecole » trouve « l’école ».
const simplify = (value: string) => value.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replaceAll("’", "'").replaceAll("œ", "oe");
const simplified = (column: Prisma.Sql) => Prisma.sql`replace(replace(lower(regexp_replace(normalize(${column}, NFD), ${"[\\u0300-\\u036f]"}, '', 'g')), '’', ''''), 'œ', 'oe')`;

const MAX_WORDS = 8;

// Identifiants des articles contenant tous les mots cherchés (titre, résumé, texte, catégorie
// ou auteur) : ceux dont le titre correspond d'abord, puis les plus récents.
export async function searchArticleIds(query: string, status: ArticleStatus) {
  const words = simplify(query).split(/\s+/).filter(Boolean).slice(0, MAX_WORDS);
  if (!words.length) return [];
  const contains = (column: Prisma.Sql) => Prisma.join(words.map((word) => Prisma.sql`strpos(${column}, ${word}) > 0`), " AND ");
  const rows = await db.$queryRaw<Array<{ id: string }>>`
    SELECT id FROM (
      SELECT a.id, a."publishedAt", a."createdAt",
        ${simplified(Prisma.sql`a.title`)} AS title,
        ${simplified(Prisma.sql`concat_ws(' ', a.title, a.excerpt, a.content, c.name, p."displayName", p.username)`)} AS everything
      FROM "Article" a
      JOIN "Category" c ON c.id = a."categoryId"
      LEFT JOIN "Profile" p ON p."userId" = a."authorId"
      WHERE a.status = ${status}::"ArticleStatus" AND a."deletedAt" IS NULL
    ) article
    WHERE ${contains(Prisma.sql`everything`)}
    ORDER BY (${contains(Prisma.sql`title`)}) DESC, coalesce("publishedAt", "createdAt") DESC, id DESC`;
  return rows.map(({ id }) => id);
}
