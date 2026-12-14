import type { Metadata } from "next";
import Link from "next/link";
import { ArticleExplorer } from "@/components/article-explorer";
import { articleCardInclude, publishedArticle, toExplorerArticle } from "@/lib/articles";
import { db } from "@/lib/db";
import { paginate } from "@/lib/pagination";

export const metadata: Metadata = { title: "Les articles", description: "Explore les articles, témoignages et opinions de la communauté Young Speaker." };

// Avec la case « Ton article ici ? », une page remplit 8 rangées de 3.
const PAGE_SIZE = 23;

export default async function ArticlesPage({ searchParams }: { searchParams: Promise<{ category?: string; page?: string }> }) {
  const { category: categoryParam, page: pageParam } = await searchParams;
  const databaseCategories = await db.category.findMany({ where: { articles: { some: publishedArticle } }, select: { name: true, _count: { select: { articles: { where: publishedArticle } } } } });
  // Les catégories les plus fournies d'abord, « Autres » toujours à la fin.
  const categories = databaseCategories.map(({ name, _count }) => ({ name, count: _count.articles }))
    .sort((first, second) => Number(first.name === "Autres") - Number(second.name === "Autres") || second.count - first.count || first.name.localeCompare(second.name, "fr"));
  const category = categories.find(({ name }) => name === categoryParam)?.name;
  const total = categories.reduce((sum, { name, count }) => sum + (!category || name === category ? count : 0), 0);
  const { page, pages, skip, take } = paginate(pageParam, total, PAGE_SIZE);

  const articles = (await db.article.findMany({
    where: { ...publishedArticle, ...(category ? { category: { name: category } } : {}) },
    include: articleCardInclude,
    orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }, { id: "desc" }],
    skip,
    take,
  })).map(toExplorerArticle);

  return <><section className="page-hero container"><span className="eyebrow">Explorer</span><h1>Tous les articles</h1><p>Des expériences vraies, des idées fortes et des mots qui nous rapprochent. <Link className="text-link" href="/voix-des-jeunes">Voir les plus votés</Link></p></section><section className="container section" style={{ paddingTop: 0 }}><ArticleExplorer articles={articles} categories={categories} category={category} page={page} pages={pages} total={total} /></section></>;
}
