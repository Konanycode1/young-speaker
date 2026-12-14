import type { Metadata } from "next";
import { Search } from "lucide-react";
import { ExplorerCard } from "@/components/article-explorer";
import { Pagination } from "@/components/pagination";
import { articleCardInclude, publishedArticle, searchArticleIds, toExplorerArticle } from "@/lib/articles";
import { db } from "@/lib/db";
import { paginate } from "@/lib/pagination";

export const metadata: Metadata = { title: "Recherche" };

const PAGE_SIZE = 24;

export default async function SearchPage({ searchParams }: { searchParams: Promise<{ q?: string; page?: string }> }) {
  const { q = "", page: pageParam } = await searchParams;
  const query = String(q).trim().slice(0, 80);
  const ids = await searchArticleIds(query, "APPROVED");
  const { page, pages, skip, take } = paginate(pageParam, ids.length, PAGE_SIZE);
  const pageIds = ids.slice(skip, skip + take);
  const found = await db.article.findMany({ where: { ...publishedArticle, id: { in: pageIds } }, include: articleCardInclude });
  const articles = pageIds.flatMap((id) => found.filter((article) => article.id === id)).map(toExplorerArticle);

  return <>
    <section className="page-hero container"><span className="eyebrow">Recherche</span><h1>Qu’est-ce qui te parle ?</h1><form className="search-box" role="search"><Search /><input className="search-input" type="search" name="q" defaultValue={query} maxLength={80} placeholder="Un sujet, un mot, un Speaker…" aria-label="Rechercher un article" autoFocus /></form></section>
    <section className="container section" style={{ paddingTop: 0 }}>{query ? <>
      <div className="section-head"><h2>{ids.length} résultat{ids.length !== 1 ? "s" : ""} pour « {query} »</h2></div>
      {articles.length ? <div className="explorer-grid">{articles.map((article) => <ExplorerCard key={article.slug} article={article} />)}</div> : <div className="empty-note">Aucune voix trouvée. Essaie un sujet plus général, comme « santé » ou « école ».</div>}
      <Pagination page={page} pages={pages} total={ids.length} href={(target) => `/search?${new URLSearchParams({ q: query, page: String(target) })}`} />
    </> : <div className="empty-note">Commence à écrire pour explorer les voix de la communauté.</div>}</section>
  </>;
}
