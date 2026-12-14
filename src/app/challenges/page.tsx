import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ArrowUp, Award, Lock } from "lucide-react";
import { Avatar } from "@/components/avatar";
import { ChallengeCover } from "@/components/challenge-cover";
import { ChallengeTestimonials, type Testimonial } from "@/components/challenge-testimonials";
import { WeeklyChallengeBanner } from "@/components/weekly-challenge-banner";
import { OddBadgeList } from "@/components/odd-badge";
import { getCurrentUser } from "@/lib/auth";
import { CHALLENGE_FORMATS } from "@/lib/challenge-format";
import { BADGE_ICONS } from "@/lib/badge-icons";
import { db } from "@/lib/db";
import { formatNumber } from "@/lib/dashboard";
import { avatarColor, initials } from "@/lib/utils";
import { getWeeklyChallenge } from "@/lib/weekly-challenge";

export const metadata: Metadata = { title: "Challenges" };

const MAX_STEPS = 3;
const truncate = (value: string, max: number) => value.length > max ? `${value.slice(0, max).trimEnd()}…` : value;

export default async function ChallengesPage({ searchParams }: { searchParams: Promise<{ odd?: string }> }) {
  const { odd: oddParam } = await searchParams;
  const activeOddNumber = oddParam ? Number(oddParam) : null;
  const now = new Date();
  const weekStart = new Date(now);
  weekStart.setDate(weekStart.getDate() - 7);
  const user = await getCurrentUser();
  const [allOdds, allChallenges, publicExperiences, weeklyCompletions, badges, weeklyChallenge] = await Promise.all([
    db.odd.findMany({ where: { isActive: true }, orderBy: { number: "asc" } }),
    db.challenge.findMany({
      where: { status: "ACTIVE", startsAt: { lte: now }, endsAt: { gte: now } },
      include: { _count: { select: { participations: true } }, odds: { include: { odd: true }, orderBy: { principal: "desc" } } },
      orderBy: { endsAt: "asc" },
    }),
    db.challengeParticipation.findMany({
      where: { experienceStatus: "APPROVED", experience: { not: null } },
      include: { user: { include: { profile: true } }, challenge: { select: { title: true, slug: true } } },
      orderBy: { completedAt: "desc" },
      take: 9,
    }),
    // Les challenges sensibles (bien-être, violences, santé sexuelle…) restent hors
    // de ce classement : la participation compte, pas la popularité.
    db.challengeParticipation.findMany({
      where: { status: "COMPLETED", completedAt: { gte: weekStart }, challenge: { sensitive: false } },
      include: { user: { include: { profile: true } }, challenge: { select: { points: true } } },
    }),
    db.badge.findMany({ where: { isActive: true }, include: { users: { where: { userId: user?.id ?? "" }, select: { id: true } } }, orderBy: { createdAt: "asc" } }),
    getWeeklyChallenge(),
  ]);
  const testimonials: Testimonial[] = publicExperiences.map((participation) => ({
    id: participation.id,
    quote: truncate(participation.experience ?? "", 240),
    author: participation.user.profile?.displayName ?? "Membre Young Speaker",
    challengeTitle: participation.challenge.title,
    challengeSlug: participation.challenge.slug,
  }));

  const scoreByUser = new Map<string, { name: string; username: string; completions: number; points: number }>();
  for (const completion of weeklyCompletions) {
    const key = completion.userId;
    const entry = scoreByUser.get(key) ?? { name: completion.user.profile?.displayName ?? "Membre", username: completion.user.profile?.username ?? "", completions: 0, points: 0 };
    entry.completions += 1;
    entry.points += completion.challenge.points;
    scoreByUser.set(key, entry);
  }
  const weeklyRanking = [...scoreByUser.values()].sort((first, second) => second.points - first.points).slice(0, 3);
  // Sans filtre, le défi de la semaine a déjà son bandeau au-dessus de la liste.
  const challenges = activeOddNumber ? allChallenges.filter((challenge) => challenge.odds.some((link) => link.odd.number === activeOddNumber)) : allChallenges.filter((challenge) => challenge.id !== weeklyChallenge?.id);

  return <><section className="page-hero container"><span className="eyebrow">Passe à l’action</span><h1>Les challenges</h1><p>De petits défis pour mieux se connaître, apprendre et faire une différence autour de soi.</p></section><section className="container section" style={{ paddingTop: 0 }}>
    {weeklyChallenge && !activeOddNumber && <div style={{ marginBottom: "2rem" }}><WeeklyChallengeBanner challenge={weeklyChallenge} /></div>}
    <div className="filters" role="group" aria-label="Filtrer par ODD">
      <Link className={`filter ${!activeOddNumber ? "active" : ""}`} href="/challenges">Tous les ODD</Link>
      {allOdds.map((odd) => <Link key={odd.id} className={`filter ${activeOddNumber === odd.number ? "active" : ""}`} href={`/challenges?odd=${odd.number}`}>ODD {odd.number}</Link>)}
    </div>
    {challenges.length ? <div className="challenge-list">{challenges.map((challenge) => { const days = Math.max(1, Math.ceil((challenge.endsAt.getTime() - now.getTime()) / 86_400_000)); const steps = challenge.instructions.split(/\n+/).map((step) => step.trim()).filter(Boolean); return <article className="challenge-feature" key={challenge.id}><ChallengeCover imageUrl={challenge.imageUrl} odd={challenge.odds[0]?.odd} /><div className="challenge-feature-main"><div className="challenge-feature-tags"><span className={`chip ${challenge.isOddMonthlyChallenge ? "chip-rose" : "chip-violet"}`}>{challenge.isWeekly ? "Défi de la semaine" : challenge.isOddMonthlyChallenge ? "Défi ODD du mois" : "Challenge en cours"}</span>{challenge.format !== "FREE" && <span className="chip">{CHALLENGE_FORMATS[challenge.format].label}</span>}<span className="chip">{challenge.difficulty}</span></div><h2>{challenge.title}</h2><p>{challenge.description}</p><ol className="challenge-feature-steps" aria-label="Consignes de participation">{steps.slice(0, MAX_STEPS).map((step, index) => <li key={index}>{step}</li>)}</ol>{steps.length > MAX_STEPS && <small className="challenge-feature-more">+ {steps.length - MAX_STEPS} autre{steps.length - MAX_STEPS !== 1 ? "s" : ""} étape{steps.length - MAX_STEPS !== 1 ? "s" : ""}</small>}<OddBadgeList odds={challenge.odds.map((link) => ({ number: link.odd.number, nameSimple: link.odd.nameSimple, color: link.odd.color, icon: link.odd.icon }))} /></div><div className="challenge-feature-side"><div className="challenge-countdown"><b>{days}</b><span>jour{days !== 1 ? "s" : ""} restant{days !== 1 ? "s" : ""}</span></div><Link className="button small" href={`/challenges/${challenge.slug}`}>Je participe <ArrowRight size={15} /></Link></div></article>; })}</div> : weeklyChallenge && !activeOddNumber ? null : <div className="empty-note">Aucun challenge actif pour le moment. Reviens bientôt.</div>}</section>

  {badges.length > 0 && <section className="container section" style={{ paddingTop: 0 }}><div className="section-head compact"><div><span className="eyebrow">Ta progression</span><h2>Badges à débloquer</h2></div></div><div className="badge-pills">{badges.map((badge) => { const earned = badge.users.length > 0; const Icon = BADGE_ICONS[badge.icon] ?? Award; return <div className={`badge-pill ${earned ? "earned" : "locked"}`} key={badge.id} style={{ animationDelay: `${badges.indexOf(badge) * 90}ms` }}><span className="badge-pill-icon">{earned ? <Icon size={18} /> : <Lock size={16} />}</span>{badge.name}</div>; })}</div></section>}

  {weeklyRanking.length > 0 && <section className="section section-soft"><div className="container home-ranking"><div><span className="eyebrow">Cette semaine</span><h2>Classement des<br/>challenges relevés.</h2><p>Basé sur les challenges terminés ces sept derniers jours. Les sujets sensibles (bien-être, violences, santé sexuelle…) n’y figurent jamais : là, seule la participation compte.</p></div><div className="panel">{weeklyRanking.map((entry, index) => <div className="rank-card" key={entry.username || entry.name}><span className="rank">{index + 1}</span><span className="author"><Avatar initials={initials(entry.name)} color={avatarColor(entry.username || entry.name)} size="sm"/><span><b>{entry.name}</b><small>{entry.completions} challenge{entry.completions !== 1 ? "s" : ""} terminé{entry.completions !== 1 ? "s" : ""}</small></span></span><span className="rank-score"><ArrowUp size={14}/> {formatNumber(entry.points)}</span></div>)}</div></div></section>}

  <ChallengeTestimonials items={testimonials} /></>;
}
