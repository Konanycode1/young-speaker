import type { Metadata } from "next";
import Link from "next/link";
import { Avatar } from "@/components/avatar";
import { MonthNav } from "@/components/month-nav";
import { formatNumber } from "@/lib/dashboard";
import { parseMonth } from "@/lib/month";
import { bestPerformances, COMMUNITY_WEIGHT, JURY_WEIGHT, mostActive } from "@/lib/ranking";

export const metadata: Metadata = { title: "Classement du mois", description: "Chaque mois, les meilleures prestations et les jeunes les plus actifs de la communauté Young Speaker." };

const TOP_COUNT = 10;
const plural = (count: number, word: string) => `${formatNumber(count)} ${word}${count > 1 ? "s" : ""}`;

export default async function RankingPage({ searchParams }: { searchParams: Promise<{ mois?: string }> }) {
  const month = parseMonth((await searchParams).mois);
  const [performances, active] = await Promise.all([bestPerformances(month, TOP_COUNT), mostActive(month, TOP_COUNT)]);

  return <>
    <section className="page-hero container"><span className="eyebrow">Chaque mois</span><h1>Le classement</h1><p>Les prestations qui ont marqué le mois et les jeunes qui font vivre la communauté.</p></section>
    <section className="container section" style={{ paddingTop: 0 }}>
      <MonthNav path="/classement" month={month} />
      <div className="section-head"><div><span className="eyebrow">Jury et communauté</span><h2>Les meilleures prestations</h2></div></div>
      {performances.length ? <ol className="voice-ranking">{performances.map((performance, index) => <li key={performance.id} className={index < 3 ? "top" : ""}>
        <span className="voice-rank">{index + 1}</span>
        <div className="voice-text"><span className="author"><Avatar initials={performance.initials} color={performance.color} size="sm" /><span><b>{performance.name}</b><small>Défi « {performance.challenge} »</small></span></span></div>
        <div className="voice-side ranking-score"><span><b>{Math.round(performance.score)}</b> <small>/ 100 · {plural(performance.reactions, "réaction")}</small></span><Link className="text-link" href={`/prestations/${performance.id}`} aria-label={`Voir la prestation de ${performance.name}`}>Voir la prestation</Link></div>
      </li>)}</ol> : <div className="empty-note">{month.next ? "Aucune prestation n’a été classée ce mois-là." : "Le classement apparaîtra dès que le jury aura noté les premières prestations du mois."} <Link className="text-link" href="/defi-de-la-semaine">Relever le défi de la semaine</Link></div>}
    </section>

    <section className="section section-soft"><div className="container">
      <div className="section-head"><div><span className="eyebrow">Engagement</span><h2>Les plus actifs</h2></div></div>
      {active.length ? <ol className="voice-ranking">{active.map((member, index) => <li key={member.userId} className={index < 3 ? "top" : ""}>
        <span className="voice-rank">{index + 1}</span>
        <div className="voice-text"><span className="author"><Avatar initials={member.initials} color={member.color} size="sm" /><span><b>{member.name}</b><small>{[member.articles && plural(member.articles, "article"), member.challenges && plural(member.challenges, "défi")].filter(Boolean).join(" · ")}</small></span></span></div>
        <div className="voice-side"><b>{plural(member.total, "publication")}</b>{member.href && <Link className="text-link" href={member.href} aria-label={`Voir le profil de ${member.name}`}>Voir le profil</Link>}</div>
      </li>)}</ol> : <div className="empty-note">Personne n’a encore publié ce mois-ci. Et si tu commençais ?</div>}
    </div></section>

    <section className="container section">
      <div className="section-head"><div><span className="eyebrow">En toute transparence</span><h2>Comment ça marche ?</h2></div></div>
      <div className="ranking-rules">
        <div className="panel"><h3>Le jury : {JURY_WEIGHT} %</h3><p>L’équipe Young Speaker note la pertinence des arguments, la créativité, l’éloquence et la capacité à convaincre.</p></div>
        <div className="panel"><h3>La communauté : {COMMUNITY_WEIGHT} %</h3><p>Les réactions reçues avant la fin du mois. La prestation la plus soutenue obtient les {COMMUNITY_WEIGHT} points, les autres en proportion.</p></div>
        <div className="panel"><h3>L’activité</h3><p>Les articles et participations aux défis publiés dans le mois. Les défis sur un sujet sensible ne sont jamais classés.</p></div>
      </div>
    </section>
  </>;
}
