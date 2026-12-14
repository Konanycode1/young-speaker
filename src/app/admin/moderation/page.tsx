import type { ArticleStatus } from "@prisma/client";
import { ModerationCard } from "@/components/moderation-card";
import { Pagination } from "@/components/pagination";
import { RepublishCard, UnpublishCard } from "@/components/publish-toggle-card";
import { searchArticleIds } from "@/lib/articles";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/dashboard";
import { paginate } from "@/lib/pagination";

const PAGE_SIZE = 20;

async function listArticles(status: ArticleStatus, query: string, pageParam?: string) {
  const where = { status, deletedAt: null, ...(query ? { id: { in: await searchArticleIds(query, status) } } : {}) };
  const total = await db.article.count({ where });
  const { page, pages, skip, take } = paginate(pageParam, total, PAGE_SIZE);
  const articles = await db.article.findMany({
    where,
    include: { author: { include: { profile: true } }, category: true },
    orderBy: status === "APPROVED" ? [{ publishedAt: "desc" }, { id: "desc" }] : [{ updatedAt: "desc" }, { id: "desc" }],
    skip,
    take,
  });
  return {
    total, page, pages,
    articles: articles.map((article) => ({ id: article.id, title: article.title, author: article.author.profile?.displayName ?? "Young Speaker", category: article.category.name, date: formatDate((status === "APPROVED" && article.publishedAt) || article.updatedAt) })),
  };
}

export default async function ModerationPage({ searchParams }: { searchParams: Promise<{ q?: string; publies?: string; retires?: string }> }) {
  const { q = "", publies, retires } = await searchParams;
  const query = String(q).trim().slice(0, 80);
  const [articles, published, unpublished] = await Promise.all([
    db.article.findMany({ where: { status: "PENDING_REVIEW", deletedAt: null }, include: { author: { include: { profile: true } }, category: true }, orderBy: { updatedAt: "asc" } }),
    listArticles("APPROVED", query, publies),
    listArticles("ARCHIVED", query, retires),
  ]);
  // Chaque liste a sa page ; changer l'une garde la recherche et la position de l'autre.
  const href = (pages: { publies: number; retires: number }, anchor: string) => `/admin/moderation?${new URLSearchParams({ ...(query ? { q: query } : {}), publies: String(pages.publies), retires: String(pages.retires) })}#${anchor}`;

  return <div className="container section">
    <div className="dash-head"><div><span className="eyebrow">Administration</span><h1>Modération</h1></div><span className="status pending">{articles.length} à examiner</span></div>
    <div className="moderation-list">{articles.map((article) => <ModerationCard key={article.id} article={{ id: article.id, title: article.title, excerpt: article.excerpt, content: article.content, author: article.author.profile?.displayName ?? "Young Speaker", category: article.category.name, submittedAt: formatDate(article.updatedAt) }} />)}{!articles.length && <div className="empty-note">Tout est à jour. Merci de prendre soin de la communauté.</div>}</div>

    <div className="section-head compact theme-subhead anchor" id="publies"><div><span className="eyebrow">Publiés</span><h2>Articles en ligne ({published.total})</h2></div></div>
    <form className="user-filters" method="get" action="/admin/moderation#publies" role="search">
      <input type="search" name="q" defaultValue={query} maxLength={80} placeholder="Rechercher un titre, un auteur ou un mot" aria-label="Rechercher un article publié ou retiré" />
      <button className="button small">Rechercher</button>
    </form>
    <div className="moderation-list">{published.articles.map((article) => <UnpublishCard key={article.id} article={article} />)}{!published.total && <div className="empty-note">{query ? "Aucun article en ligne ne correspond à cette recherche." : "Aucun article publié pour le moment."}</div>}</div>
    <Pagination page={published.page} pages={published.pages} total={published.total} label="Pages des articles en ligne" href={(page) => href({ publies: page, retires: unpublished.page }, "publies")} />

    <div className="section-head compact theme-subhead anchor" id="retires"><div><span className="eyebrow">Retirés</span><h2>Articles dépubliés ({unpublished.total})</h2></div></div>
    <div className="moderation-list">{unpublished.articles.map((article) => <RepublishCard key={article.id} article={article} />)}{!unpublished.total && <div className="empty-note">{query ? "Aucun article retiré ne correspond à cette recherche." : "Aucun article retiré pour le moment."}</div>}</div>
    <Pagination page={unpublished.page} pages={unpublished.pages} total={unpublished.total} label="Pages des articles dépubliés" href={(page) => href({ publies: published.page, retires: page }, "retires")} />
  </div>;
}
