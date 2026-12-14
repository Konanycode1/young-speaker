import Link from "next/link";
import { ArrowUp, Eye, MessageCircle } from "lucide-react";
import { Avatar } from "@/components/avatar";
import { Pagination } from "@/components/pagination";
import type { Article } from "@/lib/data";

export type ExplorerArticle = Article & { campaign: string | null; comments: number };

const STAGGER_MS = 60;
const MAX_STAGGERED = 8;

export function ExplorerCard({ article }: { article: ExplorerArticle }) {
  return <Link href={`/articles/${article.slug}`} className="explorer-card">
    <span className={`explorer-tag ${article.campaign ? "pink" : ""}`}>{article.campaign ?? article.category}</span>
    <h3>{article.title}</h3>
    <p>{article.excerpt}</p>
    <span className="explorer-foot"><span className="explorer-author"><Avatar initials={article.initials} color={article.color} size="sm" /><span>{article.author} · {article.readTime} min</span></span><span className="explorer-counts"><span aria-label={`${article.votes} votes`}><ArrowUp size={14} />{article.votes}</span><span aria-label={`${article.views} vues`}><Eye size={14} />{article.views}</span><span aria-label={`${article.comments} commentaires`}><MessageCircle size={14} />{article.comments}</span></span></span>
  </Link>;
}

type Category = { name: string; count: number };

const pageHref = (category: string | undefined, page: number) => {
  const params = new URLSearchParams();
  if (category) params.set("category", category);
  if (page > 1) params.set("page", String(page));
  return `/articles${params.size ? `?${params}` : ""}#articles`;
};

export function ArticleExplorer({ articles, categories, category, page, pages, total }: { articles: ExplorerArticle[]; categories: Category[]; category?: string; page: number; pages: number; total: number }) {
  const allCount = categories.reduce((sum, { count }) => sum + count, 0);
  const filters = [{ label: "Tous", value: undefined, count: allCount }, ...categories.map(({ name, count }) => ({ label: name, value: name, count }))];
  return <div id="articles" className="explorer">
    <nav className="filters" aria-label="Filtrer par catégorie">
      {filters.map(({ label, value, count }) => <Link key={label} scroll={false} href={pageHref(value, 1)} aria-current={category === value ? "true" : undefined} className={`filter ${category === value ? "active" : ""}`}>{label} <small>{count}</small></Link>)}
    </nav>
    <div className="explorer-grid" key={`${category}/${page}`}>
      {articles.map((article, index) => <div className="explorer-item" style={{ animationDelay: `${Math.min(index, MAX_STAGGERED) * STAGGER_MS}ms` }} key={article.slug}>
        <ExplorerCard article={article} />
      </div>)}
      <Link href="/dashboard/new-article" className="explorer-add">
        <b>Ton article ici ?</b>
      </Link>
    </div>
    <Pagination page={page} pages={pages} total={total} href={(target) => pageHref(category, target)} />
  </div>;
}
