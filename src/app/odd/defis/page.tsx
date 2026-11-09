import type { Metadata } from "next";
import Link from "next/link";
import { db } from "@/lib/db";
import { formatDate, formatNumber } from "@/lib/dashboard";

export const metadata: Metadata = { title: "Défis ODD du mois" };

export default async function OddChallengesArchivePage() {
  const challenges = await db.challenge.findMany({
    where: { isOddMonthlyChallenge: true },
    include: { odds: { where: { principal: true }, include: { odd: true }, take: 1 }, _count: { select: { participations: true } } },
    orderBy: { startsAt: "desc" },
  });

  return <>
    <section className="page-hero container"><span className="eyebrow">ODD</span><h1>Les défis du mois</h1><p>Chaque mois, un défi met en avant un objectif de développement durable.</p></section>
    <section className="container section" style={{ paddingTop: 0 }}>
      <div className="admin-list">{challenges.map((challenge) => {
        const odd = challenge.odds[0]?.odd;
        return <Link href={`/challenges/${challenge.slug}`} key={challenge.id} className="speaker-card theme-preview" style={{ display: "block" }}>
          {odd && <span className="eyebrow" style={{ color: odd.color }}>ODD {odd.number} · {odd.nameSimple}</span>}
          <h3>{challenge.title}</h3>
          <p>{formatDate(challenge.startsAt)} → {formatDate(challenge.endsAt)} · {formatNumber(challenge._count.participations)} participation{challenge._count.participations !== 1 ? "s" : ""}</p>
        </Link>;
      })}</div>
      {!challenges.length && <div className="empty-note">Aucun défi ODD du mois pour le moment.</div>}
    </section>
  </>;
}
