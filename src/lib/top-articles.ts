import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { avatarColor, initials } from "@/lib/utils";

const MONTH_MS = 30 * 24 * 60 * 60 * 1000;
const rankable = { status: "APPROVED", deletedAt: null, author: { deletedAt: null, blockedAt: null } } satisfies Prisma.ArticleWhereInput;
const include = { category: true, author: { include: { profile: true } } } satisfies Prisma.ArticleInclude;

export type TopArticle = ReturnType<typeof toTopArticle>;

function toTopArticle(article: Prisma.ArticleGetPayload<{ include: typeof include }>, votes: number) {
  const author = article.author.profile?.displayName ?? "Young Speaker";
  return {
    id: article.id,
    slug: article.slug,
    title: article.title,
    excerpt: article.excerpt,
    category: article.category.name,
    sensitive: Boolean(article.sensitiveWarning),
    author,
    initials: initials(author),
    color: avatarColor(article.author.profile?.username ?? article.authorId),
    votes,
    totalVotes: article.voteCount,
  };
}

// Votes reçus ces 30 derniers jours, quelle que soit la date de publication.
export async function topArticlesOfMonth(take: number) {
  const ranking = await db.vote.groupBy({
    by: ["articleId"],
    where: { createdAt: { gte: new Date(Date.now() - MONTH_MS) }, article: rankable },
    _count: { id: true },
    orderBy: [{ _count: { id: "desc" } }, { articleId: "asc" }],
    take,
  });
  const articles = await db.article.findMany({ where: { id: { in: ranking.map((row) => row.articleId) } }, include });
  return ranking.flatMap((row) => {
    const article = articles.find(({ id }) => id === row.articleId);
    return article ? [toTopArticle(article, row._count.id)] : [];
  });
}

export async function topArticlesOfAllTime(take: number) {
  const articles = await db.article.findMany({ where: { ...rankable, voteCount: { gt: 0 } }, include, orderBy: [{ voteCount: "desc" }, { id: "asc" }], take });
  return articles.map((article) => toTopArticle(article, article.voteCount));
}
