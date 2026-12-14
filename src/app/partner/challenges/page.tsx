import Link from "next/link";
import { db } from "@/lib/db";
import { formatDate, requirePartner } from "@/lib/dashboard";

export default async function PartnerChallengesPage() {
  await requirePartner();
  const challenges = await db.challenge.findMany({
    include: {
      _count: { select: { participations: true } },
      participations: { where: { experienceStatus: "APPROVED", experience: { not: null } }, include: { user: { include: { profile: true } } }, orderBy: { completedAt: "desc" } },
    },
    orderBy: { startsAt: "desc" },
  });

  return <>
    <div className="dash-head"><div><span className="eyebrow">Lecture seule</span><h1>Challenges & témoignages</h1></div></div>
    <div className="admin-list">
      {challenges.map((challenge) => <article key={challenge.id} style={{ flexDirection: "column", alignItems: "stretch" }}>
        <div><span className="status">{challenge.difficulty}</span><h3>{challenge.title}</h3><p className="helper-text">{formatDate(challenge.startsAt)} → {formatDate(challenge.endsAt)} · {challenge._count.participations} participant{challenge._count.participations !== 1 ? "s" : ""} · {challenge.participations.length} témoignage{challenge.participations.length !== 1 ? "s" : ""} publié{challenge.participations.length !== 1 ? "s" : ""}</p></div>
        {challenge.participations.length > 0 && <div className="moderation-list" style={{ marginTop: ".8rem" }}>{challenge.participations.map((participation) => <article className="moderation-card" key={participation.id}><div className="moderation-summary"><span><b>{participation.user.profile?.displayName ?? "Membre"}</b><small>{formatDate(participation.completedAt ?? participation.joinedAt)}</small></span></div><div className="moderation-content"><div className="moderation-text">{participation.experience}</div><Link className="text-link" href={`/prestations/${participation.id}`}>Voir la page</Link></div></article>)}</div>}
      </article>)}
      {!challenges.length && <div className="empty-note">Aucun challenge enregistré.</div>}
    </div>
  </>;
}
