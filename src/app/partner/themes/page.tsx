import Link from "next/link";
import { db } from "@/lib/db";
import { formatDate, requirePartner } from "@/lib/dashboard";

export default async function PartnerThemesPage() {
  await requirePartner();
  const articleSelect = { select: { id: true, slug: true, title: true, author: { select: { profile: { select: { displayName: true } } } } } } as const;
  const [themes, orphanArticles] = await Promise.all([
    db.weeklyTheme.findMany({
      include: { articles: { where: { status: "APPROVED", deletedAt: null }, orderBy: { publishedAt: "desc" }, ...articleSelect } },
      orderBy: { startsAt: "desc" },
    }),
    db.article.findMany({ where: { weeklyThemeId: null, status: "APPROVED", deletedAt: null }, orderBy: { publishedAt: "desc" }, ...articleSelect }),
  ]);

  return <>
    <div className="dash-head"><div><span className="eyebrow">Lecture seule</span><h1>Thèmes & articles</h1></div></div>
    <div className="admin-list">
      {themes.map((theme) => <article key={theme.id} style={{ flexDirection: "column", alignItems: "stretch" }}>
        <div><h3>{theme.title}</h3><p className="helper-text">{formatDate(theme.startsAt)} → {formatDate(theme.endsAt)} · {theme.articles.length} article{theme.articles.length !== 1 ? "s" : ""}</p></div>
        {theme.articles.length > 0 && <ul style={{ margin: ".6rem 0 0", paddingLeft: "1.1rem" }}>{theme.articles.map((article) => <li key={article.id}><Link className="text-link" href={`/articles/${article.slug}`}>{article.title}</Link> — {article.author.profile?.displayName ?? "Young Speaker"}</li>)}</ul>}
      </article>)}
      {!themes.length && <div className="empty-note">Aucun thème enregistré.</div>}
    </div>

    {orphanArticles.length > 0 && <section className="panel">
      <h2>Articles hors thème ({orphanArticles.length})</h2>
      <ul style={{ margin: ".6rem 0 0", paddingLeft: "1.1rem" }}>{orphanArticles.map((article) => <li key={article.id}><Link className="text-link" href={`/articles/${article.slug}`}>{article.title}</Link> — {article.author.profile?.displayName ?? "Young Speaker"}</li>)}</ul>
    </section>}
  </>;
}
