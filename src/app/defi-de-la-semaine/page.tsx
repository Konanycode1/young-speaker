import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { ChallengeCover } from "@/components/challenge-cover";
import { PerformanceList } from "@/components/performance-card";
import { ShareButton } from "@/components/share-button";
import { getCurrentUser } from "@/lib/auth";
import { CHALLENGE_FORMATS } from "@/lib/challenge-format";
import { formatDate, formatNumber } from "@/lib/dashboard";
import { listPerformances } from "@/lib/performances";
import { getPastWeeklyChallenges, getWeeklyChallenge } from "@/lib/weekly-challenge";

export const metadata: Metadata = { title: "Défi de la semaine", description: "Chaque semaine, un nouveau défi pour faire entendre ta voix : vidéo, texte, débat ou proposition de solution." };

export default async function WeeklyChallengePage() {
  const user = await getCurrentUser();
  const [challenge, past] = await Promise.all([getWeeklyChallenge(), getPastWeeklyChallenges()]);
  const performances = challenge ? await listPerformances(challenge, user?.id, 6) : [];
  const steps = challenge?.instructions.split(/\n+/).map((step) => step.trim()).filter(Boolean) ?? [];

  return <>
    <section className="page-hero container"><span className="eyebrow">Chaque semaine, un nouveau défi</span><h1>Le défi de la semaine</h1><p>Une vidéo, un texte, un débat ou une solution : à toi de prendre la parole. Les meilleures prestations entrent dans le <Link className="text-link" href="/classement">classement du mois</Link>.</p></section>
    <section className="container section" style={{ paddingTop: 0 }}>
      {challenge ? <article className="weekly-challenge">
        <ChallengeCover imageUrl={challenge.imageUrl} odd={challenge.odds[0]?.odd} />
        <div>
          <div className="challenge-feature-tags"><span className="chip chip-violet">{CHALLENGE_FORMATS[challenge.format].label}</span><span className="chip">{challenge.difficulty}</span><span className="chip">{challenge.points} points</span></div>
          <h2>{challenge.title}</h2>
          <p>{challenge.description}</p>
          <ol className="challenge-feature-steps" aria-label="Consignes de participation">{steps.map((step, index) => <li key={index}>{step}</li>)}</ol>
          <p className="weekly-deadline"><b>Encore {challenge.daysLeft} jour{challenge.daysLeft !== 1 ? "s" : ""}</b> · {formatNumber(challenge._count.participations)} participant{challenge._count.participations !== 1 ? "s" : ""}</p>
          <div className="article-row-actions"><Link className="button violet" href={`/challenges/${challenge.slug}`}>Je relève le défi <ArrowRight size={17} /></Link><ShareButton path="/defi-de-la-semaine" title={`Défi de la semaine : ${challenge.title}`} /></div>
        </div>
      </article> : <div className="empty-note">Le prochain défi arrive bientôt.<br /><br /><Link className="button small" href="/challenges">Voir les autres challenges</Link></div>}
    </section>

    {challenge && <section className="container section" style={{ paddingTop: 0 }}>
      <div className="section-head"><div><span className="eyebrow">La communauté</span><h2>Leurs prestations</h2></div>{performances.length > 0 && <Link className="arrow-link" href={`/challenges/${challenge.slug}#prestations`}>Tout voir <ArrowRight size={17} /></Link>}</div>
      {performances.length ? <PerformanceList performances={performances} sensitive={challenge.sensitive} debate={challenge.format === "DEBATE"} /> : <div className="empty-note">Aucune prestation publiée pour l’instant. Sois la première voix !</div>}
    </section>}

    {past.length > 0 && <section className="section section-soft"><div className="container">
      <div className="section-head"><div><span className="eyebrow">Archives</span><h2>Les défis précédents</h2></div></div>
      <div className="article-grid">{past.map((item) => <Link className="article-card" key={item.id} href={`/challenges/${item.slug}`}><ChallengeCover imageUrl={item.imageUrl} odd={item.odds[0]?.odd} className="flush" /><div className="weekly-past"><span className="eyebrow">{CHALLENGE_FORMATS[item.format].label}</span><h3>{item.title}</h3><small>Terminé le {formatDate(item.endsAt)} · {formatNumber(item._count.participations)} participant{item._count.participations !== 1 ? "s" : ""}</small></div></Link>)}</div>
    </div></section>}
  </>;
}
