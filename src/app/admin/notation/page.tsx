import type { Metadata } from "next";
import Link from "next/link";
import { MonthNav } from "@/components/month-nav";
import { RatingForm } from "@/components/rating-form";
import { VideoPlayer } from "@/components/video-player";
import { getCurrentUser } from "@/lib/auth";
import { CHALLENGE_FORMATS, STANCES } from "@/lib/challenge-format";
import { formatDate } from "@/lib/dashboard";
import { db } from "@/lib/db";
import { parseMonth } from "@/lib/month";
import { juryAverage, rateablePerformance } from "@/lib/ranking";

export const metadata: Metadata = { title: "Notation" };

export default async function RatingPage({ searchParams }: { searchParams: Promise<{ mois?: string }> }) {
  const month = parseMonth((await searchParams).mois);
  const juror = await getCurrentUser();
  const performances = (await db.challengeParticipation.findMany({
    where: rateablePerformance(month),
    include: { challenge: true, user: { include: { profile: true } }, ratings: true },
    orderBy: { completedAt: "asc" },
  })).map((performance) => ({ ...performance, mine: performance.ratings.find(({ jurorId }) => jurorId === juror?.id) ?? null }));
  const remaining = performances.filter(({ mine }) => !mine).length;
  // Ce qu'il me reste à noter d'abord.
  const sorted = [...performances].sort((first, second) => Number(Boolean(first.mine)) - Number(Boolean(second.mine)));

  return <div className="container section">
    <div className="dash-head"><div><span className="eyebrow">Jury</span><h1>Notation des prestations</h1></div><span className={remaining ? "status pending" : "status"}>{remaining} à noter par toi</span></div>
    <p className="helper-text">Note chaque critère de 1 (à travailler) à 5 (excellent). Si plusieurs membres de l’équipe notent, la moyenne compte. Seules les prestations notées entrent dans le <Link className="text-link" href={`/classement?mois=${month.key}`}>classement du mois</Link>. Les témoignages libres et les sujets sensibles ne sont pas notés.</p>
    <MonthNav path="/admin/notation" month={month} />
    <div className="moderation-list">{sorted.map(({ id, challenge, user, completedAt, experience, videoUrl, stance, ratings, mine }) => {
      const name = user.profile?.displayName ?? "Membre";
      return <article className="moderation-card" key={id}>
        <div className="moderation-summary"><span><b>{challenge.title}</b><small>{name} · {formatDate(completedAt!)} · {CHALLENGE_FORMATS[challenge.format].label}{stance && ` · ${STANCES[stance]}`}</small></span><span>{ratings.length ? `${Math.round(juryAverage(ratings) * 20)}/20 · ${ratings.length} juré${ratings.length !== 1 ? "s" : ""}` : "Pas encore notée"}</span></div>
        <div className="moderation-content">{videoUrl && <VideoPlayer url={videoUrl} title={`Vidéo de ${name}`} />}<div className="moderation-text">{experience}</div><RatingForm id={id} initial={mine} /></div>
      </article>;
    })}{!sorted.length && <div className="empty-note">Aucune prestation publiée à noter pour ce mois.</div>}</div>
  </div>;
}
