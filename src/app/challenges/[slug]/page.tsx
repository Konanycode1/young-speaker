import type { Metadata } from "next";
import Link from "next/link";
import { Award, ArrowLeft, CalendarDays, ScrollText, Target, Users } from "lucide-react";
import { notFound } from "next/navigation";
import { ChallengeAction } from "@/components/challenge-action";
import { ChallengeCover } from "@/components/challenge-cover";
import { OddBadgeList } from "@/components/odd-badge";
import { PerformanceList } from "@/components/performance-card";
import { getCurrentUser } from "@/lib/auth";
import { CHALLENGE_FORMATS } from "@/lib/challenge-format";
import { db } from "@/lib/db";
import { formatDate, formatNumber } from "@/lib/dashboard";
import { listPerformances } from "@/lib/performances";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const challenge = await db.challenge.findUnique({ where: { slug }, select: { title: true, description: true } });
  return challenge ? { title: challenge.title, description: challenge.description } : {};
}

export default async function ChallengePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const user = await getCurrentUser();
  const challenge = await db.challenge.findFirst({
    where: { slug, status: "ACTIVE" },
    include: {
      participations: { where: { userId: user?.id ?? "__anonymous__" }, take: 1 },
      _count: { select: { participations: true } },
      odds: { include: { odd: true }, orderBy: { principal: "desc" } },
    },
  });
  if (!challenge) notFound();
  const performances = await listPerformances(challenge, user?.id, 60);
  const now = new Date();
  const phase = challenge.endsAt < now ? "ended" : challenge.startsAt > now ? "upcoming" : "open";
  const isPerformance = challenge.format !== "FREE";
  const participation = challenge.participations?.[0];
  const instructions = challenge.instructions.split(/\n+/).map((item) => item.trim()).filter(Boolean);

  const experienceLabel = participation?.experienceStatus === "PENDING_REVIEW" ? "Publication autorisée, en attente de modération." : participation?.experienceStatus === "APPROVED" ? "Publié : la communauté peut le voir." : participation?.experienceStatus === "REJECTED" ? `Publication refusée : ${participation.experienceRejectionReason}` : "Visible uniquement par toi.";
  return <div className="container challenge-detail"><Link className="arrow-link" href="/challenges"><ArrowLeft size={16}/> Tous les challenges</Link><ChallengeCover className="large" imageUrl={challenge.imageUrl} odd={challenge.odds[0]?.odd} /><section className="challenge-detail-hero"><div><div className="challenge-feature-tags">{challenge.isWeekly && <Link className="chip chip-violet" href="/defi-de-la-semaine">Défi de la semaine</Link>}{isPerformance && <span className="chip">{CHALLENGE_FORMATS[challenge.format].label}</span>}<span className="tag">{challenge.difficulty}</span></div><h1>{challenge.title}</h1><p>{challenge.description}</p><OddBadgeList odds={challenge.odds.map((link) => ({ number: link.odd.number, nameSimple: link.odd.nameSimple, color: link.odd.color, icon: link.odd.icon }))} /></div><div className="challenge-reward"><Award size={30}/><b>{challenge.points} points</b><small>{challenge.reward || "Badge Challenge Master"}</small></div></section><div className="challenge-detail-grid"><div><section className="panel"><span className="eyebrow">Ton objectif</span><h2>{challenge.objective}</h2><div className="challenge-meta"><span><Users size={18}/><b>{formatNumber(challenge._count.participations)}</b><small>participants</small></span><span><CalendarDays size={18}/><b>{formatDate(challenge.endsAt)}</b><small>date de fin</small></span><span><Target size={18}/><b>{challenge.difficulty}</b><small>niveau</small></span></div></section><section className="panel"><span className="eyebrow">Comment participer</span><ol className="challenge-steps">{instructions.map((instruction, index) => <li key={instruction}><span>{index + 1}</span><p>{instruction}</p></li>)}</ol></section></div><aside className="panel challenge-side-panel"><span className="eyebrow">{participation ? "Ma progression" : phase === "ended" ? "Challenge terminé" : "Prêt·e à commencer ?"}</span><h2>{participation?.status === "COMPLETED" ? "Bravo, défi relevé !" : participation ? "Va à ton rythme." : phase === "ended" ? "Découvre les participations." : "Fais le premier pas."}</h2><p>{participation ? "Tu peux revenir ici quand tu veux pour terminer et partager ce que tu as appris." : phase === "ended" ? "Les participations sont closes, mais tu peux toujours lire celles de la communauté." : isPerformance ? "Ta prestation est relue par l’équipe avant d’être publiée. La communauté pourra ensuite réagir et te donner son avis." : "Ta participation est privée. Seul le témoignage que tu autorises pourra être proposé à la publication."}</p><ChallengeAction id={challenge.id} format={challenge.format} phase={phase} status={participation?.status} experienceStatus={participation?.experienceStatus} />{participation?.status === "COMPLETED" && <Link className="text-link" href={`/challenges/${challenge.slug}/certificate`} style={{ display: "flex", alignItems: "center", gap: ".4rem", marginTop: "1rem" }}><ScrollText size={16}/> Voir mon certificat de participation</Link>}{participation?.experience && <div className="experience-note"><b>{isPerformance ? "Ta prestation" : "Ton retour"}</b>{participation.videoUrl && <p><a className="text-link" href={participation.videoUrl} target="_blank" rel="noopener noreferrer">Ma vidéo</a></p>}<p>{participation.experience}</p><small>{experienceLabel}</small></div>}</aside></div>{performances.length > 0 && <section className="challenge-community" id="prestations"><span className="eyebrow">La communauté</span><h2>{isPerformance ? "Leurs prestations" : "Ce que les participants ont appris"}</h2><PerformanceList performances={performances} sensitive={challenge.sensitive} debate={challenge.format === "DEBATE"} /></section>}</div>;
}
