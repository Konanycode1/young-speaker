import Link from "next/link";
import { ApproveAllTestimonialsButton } from "@/components/approve-all-testimonials-button";
import { ChallengeAdminForm, type EditableChallenge } from "@/components/challenge-admin-form";
import { ChallengeCover } from "@/components/challenge-cover";
import { ChallengeModerationCard } from "@/components/challenge-moderation-card";
import { FeaturePerformanceButton } from "@/components/feature-performance-button";
import { RevokeTestimonialButton } from "@/components/revoke-testimonial-button";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/dashboard";
import { isStaff } from "@/lib/permissions";

export default async function ChallengeAdminPage({ searchParams }: { searchParams: Promise<{ edit?: string }> }) {
  const { edit } = await searchParams;
  const user = await getCurrentUser();
  const canManage = isStaff(user?.role);
  const [reviews, published, challenges] = await Promise.all([
    db.challengeParticipation.findMany({ where: { experienceStatus: "PENDING_REVIEW", experience: { not: null } }, include: { challenge: true, user: { include: { profile: true } } }, orderBy: { completedAt: "asc" } }),
    db.challengeParticipation.findMany({ where: { experienceStatus: "APPROVED", experience: { not: null } }, include: { challenge: true, user: { include: { profile: true } } }, orderBy: { completedAt: "desc" } }),
    db.challenge.findMany({ include: { _count: { select: { participations: true } }, odds: { include: { odd: true }, orderBy: { principal: "desc" }, take: 1 }, participations: { where: { status: "COMPLETED" }, select: { id: true }, take: 1 } }, orderBy: { startsAt: "desc" } }),
  ]);
  const now = new Date();
  // Les vidéos ne sont jamais approuvées en lot : il faut les regarder.
  const textReviews = reviews.filter((review) => !review.videoUrl).length;
  const toEdit = edit ? challenges.find((challenge) => challenge.id === edit) : undefined;
  const editable: EditableChallenge | undefined = toEdit && {
    id: toEdit.id, title: toEdit.title, description: toEdit.description, objective: toEdit.objective, instructions: toEdit.instructions,
    difficulty: toEdit.difficulty, reward: toEdit.reward, points: toEdit.points, sensitive: toEdit.sensitive,
    startsAt: toEdit.startsAt.toISOString(), endsAt: toEdit.endsAt.toISOString(),
    status: toEdit.status === "COMPLETED" ? "ARCHIVED" : toEdit.status,
    imageUrl: toEdit.imageUrl, format: toEdit.format, isWeekly: toEdit.isWeekly, locked: toEdit.participations.length > 0,
  };

  return <div className="container section"><div className="dash-head"><div><span className="eyebrow">Administration</span><h1>Gestion des challenges</h1></div><span className="status pending">{reviews.length} participation{reviews.length !== 1 ? "s" : ""} à examiner</span></div>{canManage && <div className="admin-split"><ChallengeAdminForm key={editable?.id ?? "new"} challenge={editable} /><section className="panel"><h2>Challenges enregistrés</h2><div className="admin-list">{challenges.map((challenge) => { const state = challenge.status === "DRAFT" ? "Brouillon" : challenge.status === "ARCHIVED" ? "Archivé" : challenge.endsAt < now ? "Terminé" : challenge.startsAt > now ? "À venir" : "Actif"; return <article key={challenge.id}><ChallengeCover className="thumb" imageUrl={challenge.imageUrl} odd={challenge.odds[0]?.odd} /><div style={{ flex: 1, minWidth: 0 }}><span className={`status ${state === "Actif" ? "" : "pending"}`}>{state}</span>{challenge.isWeekly && <span className="status">Défi de la semaine</span>}{challenge.sensitive && <span className="status pending">Sensible · hors classement</span>}<h3>{challenge.title}</h3><p>{formatDate(challenge.startsAt)} → {formatDate(challenge.endsAt)} · {challenge.points} points · {challenge._count.participations} participant{challenge._count.participations !== 1 ? "s" : ""}</p></div><div className="article-row-actions">{challenge.status === "ACTIVE" && <Link className="button small outline" href={`/challenges/${challenge.slug}`}>Voir</Link>}<Link className="button small outline" href={`/admin/challenges?edit=${challenge.id}#challenge-form`}>Modifier</Link></div></article>; })}{!challenges.length && <div className="empty-note">Aucun challenge enregistré.</div>}</div></section></div>}<section className="challenge-review-section"><div className="section-head"><div><span className="eyebrow">Modération</span><h2>Prestations et témoignages</h2></div>{canManage && textReviews > 0 && <ApproveAllTestimonialsButton count={textReviews} />}</div><div className="moderation-list">{reviews.map((review) => <ChallengeModerationCard key={review.id} review={{ id: review.id, challenge: review.challenge.title, participant: review.user.profile?.displayName ?? "Membre", experience: review.experience!, format: review.challenge.format, videoUrl: review.videoUrl, stance: review.stance, completedAt: formatDate(review.completedAt ?? review.joinedAt) }} />)}{!reviews.length && <div className="empty-note">Aucune participation en attente.</div>}</div></section>{canManage && <section className="challenge-review-section"><div className="section-head"><div><span className="eyebrow">Publié</span><h2>Participations visibles sur le site ({published.length})</h2></div></div><div className="moderation-list">{published.map((review) => <article className="moderation-card" key={review.id}><div className="moderation-summary"><span><b>{review.challenge.title}</b><small>{review.user.profile?.displayName ?? "Membre"} · {formatDate(review.completedAt ?? review.joinedAt)}{review.featuredAt && " · ★ À l’honneur dans « La voix des jeunes »"}</small></span><Link className="text-link" href={`/prestations/${review.id}`}>Voir la page</Link></div><div className="moderation-content"><div className="moderation-text">{review.experience}</div><div className="moderation-actions">{review.experiencePublic && !review.challenge.sensitive && <FeaturePerformanceButton id={review.id} featured={Boolean(review.featuredAt)} />}<RevokeTestimonialButton id={review.id} /></div></div></article>)}{!published.length && <div className="empty-note">Aucune participation publiée actuellement.</div>}</div></section>}</div>;
}
