import type { MetadataRoute } from "next";
import { publishedArticle } from "@/lib/articles";
import { db } from "@/lib/db";

// Lu dans la base à chaque demande : elle n'est pas accessible pendant la construction de l'image.
export const dynamic = "force-dynamic";

const PAGES = ["", "/articles", "/voix-des-jeunes", "/classement", "/speakers", "/themes", "/challenges", "/defi-de-la-semaine", "/become-speaker", "/safety", "/terms", "/privacy"];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  const articles = await db.article.findMany({ where: publishedArticle, select: { slug: true, publishedAt: true, createdAt: true }, orderBy: { publishedAt: "desc" } });
  return [
    ...PAGES.map((path) => ({ url: `${base}${path}` })),
    ...articles.map(({ slug, publishedAt, createdAt }) => ({ url: `${base}/articles/${slug}`, lastModified: publishedAt ?? createdAt })),
  ];
}
