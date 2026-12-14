import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUp, ImageDown } from "lucide-react";
import { FrameStudio, type FrameItem } from "@/components/frame-studio";
import { PerformanceCard } from "@/components/performance-card";
import { getCurrentUser } from "@/lib/auth";
import { formatNumber } from "@/lib/dashboard";
import { listFeaturedPerformances } from "@/lib/performances";
import { quoteFrom } from "@/lib/share-frame";
import { topArticlesOfAllTime, topArticlesOfMonth } from "@/lib/top-articles";
import { avatarColor, initials } from "@/lib/utils";

export const metadata: Metadata = { title: "La voix des jeunes", description: "Les articles les plus votés et les meilleures interventions de la communauté Young Speaker, à lire et à partager." };

const TOP_COUNT = 10;
const FEATURED_COUNT = 12;

export default async function YouthVoicePage({ searchParams }: { searchParams: Promise<{ periode?: string; cadre?: string }> }) {
  const { periode, cadre } = await searchParams;
  const user = await getCurrentUser();
  const [monthArticles, featured] = await Promise.all([topArticlesOfMonth(TOP_COUNT), listFeaturedPerformances(user?.id, FEATURED_COUNT)]);
  // Sans choix explicite : le mois en cours, ou tout l'historique si personne n'a voté récemment.
  const month = periode === "mois" || (periode !== "toujours" && monthArticles.length > 0);
  const articles = month ? monthArticles : await topArticlesOfAllTime(TOP_COUNT);

  const frames: FrameItem[] = [
    // Un texte sensible reste ici avec son avertissement : il ne part pas seul en image.
    ...articles.filter((article) => !article.sensitive).map((article) => ({
      id: article.id,
      group: "Articles les plus votés",
      label: article.title,
      path: `/articles/${article.slug}`,
      content: { tag: article.category, text: article.title, detail: quoteFrom(article.excerpt, 300), author: article.author, initials: article.initials, color: article.color, votes: article.totalVotes },
    })),
    ...featured.map((performance) => ({
      id: performance.id,
      group: "Interventions à l’honneur",
      label: `${performance.author} · ${performance.challenge.title}`,
      path: `/prestations/${performance.id}`,
      content: { tag: performance.challenge.title, text: quoteFrom(performance.text), author: performance.author, initials: initials(performance.author), color: avatarColor(performance.author) },
    })),
  ];
  const frameLink = (id: string) => `/voix-des-jeunes?periode=${month ? "mois" : "toujours"}&cadre=${id}#cadres`;
  const host = new URL(process.env.NEXT_PUBLIC_APP_URL ?? "https://youngspeaker.org").host;

  return <>
    <section className="page-hero container"><span className="eyebrow">À l’honneur</span><h1>La voix des jeunes</h1><p>Les textes que la communauté soutient le plus et les interventions qui nous ont marqués. Lis-les, puis fais-les voyager avec un cadre à partager.</p></section>

    <section className="container section" style={{ paddingTop: 0 }}>
      <div className="section-head"><div><span className="eyebrow">Choisis par vos votes</span><h2>Les articles les plus votés</h2></div>
        <nav className="filters voice-periods" aria-label="Période du classement"><Link scroll={false} className={`filter ${month ? "active" : ""}`} aria-current={month ? "true" : undefined} href="/voix-des-jeunes?periode=mois">30 derniers jours</Link><Link scroll={false} className={`filter ${month ? "" : "active"}`} aria-current={month ? undefined : "true"} href="/voix-des-jeunes?periode=toujours">Depuis le début</Link></nav>
      </div>
      {articles.length ? <ol className="voice-ranking">{articles.map((article, index) => <li key={article.id} className={index < 3 ? "top" : ""}>
        <span className="voice-rank">{index + 1}</span>
        <div className="voice-text"><span className="tag">{article.category}</span><h3><Link href={`/articles/${article.slug}`}>{article.title}</Link></h3><p>{article.excerpt}</p><small>Par {article.author}</small></div>
        <div className="voice-side"><b><ArrowUp size={16} /> {formatNumber(article.votes)} vote{article.votes !== 1 ? "s" : ""}</b>{!article.sensitive && <Link className="text-link" href={frameLink(article.id)} aria-label={`Créer un cadre pour « ${article.title} »`}><ImageDown size={15} /> Créer un cadre</Link>}</div>
      </li>)}</ol> : <div className="empty-note">{month ? "Aucun vote ces 30 derniers jours." : "Le classement apparaîtra avec les premiers votes."} <Link className="text-link" href="/articles">Lire les articles et voter</Link></div>}
    </section>

    <section className="section section-soft"><div className="container">
      <div className="section-head"><div><span className="eyebrow">Choisies par l’équipe</span><h2>Les interventions à l’honneur</h2></div></div>
      {featured.length ? <div className="performance-grid">{featured.map((performance) => <PerformanceCard key={performance.id} performance={performance} sensitive={false} challengeTitle={performance.challenge.title}><Link className="text-link" href={frameLink(performance.id)} aria-label={`Créer un cadre pour l’intervention de ${performance.author}`}><ImageDown size={15} /> Créer un cadre</Link></PerformanceCard>)}</div> : <div className="empty-note">Les meilleures interventions des défis seront bientôt affichées ici. <Link className="text-link" href="/defi-de-la-semaine">Relever le défi de la semaine</Link></div>}
    </div></section>

    {frames.length > 0 && <section className="section" id="cadres"><div className="container">
      <div className="section-head"><div><span className="eyebrow">À partager</span><h2>Mets leur voix dans ton statut</h2><p>Un cadre prêt à publier en statut WhatsApp, en story ou sur Facebook.</p></div></div>
      <FrameStudio key={cadre} items={frames} initialId={cadre} host={host} />
    </div></section>}
  </>;
}
