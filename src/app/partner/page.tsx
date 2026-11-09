import { db } from "@/lib/db";
import { formatNumber, requirePartner } from "@/lib/dashboard";
import { partnerTypeLabels } from "@/lib/permissions";

export default async function PartnerOverviewPage() {
  const user = await requirePartner();
  const now = new Date();
  const [speakers, visitors, published, activeThemes, activeChallenges] = await Promise.all([
    db.user.count({ where: { role: "YOUNG_SPEAKER", deletedAt: null } }),
    db.user.count({ where: { role: "VISITOR", deletedAt: null } }),
    db.article.count({ where: { status: "APPROVED", deletedAt: null } }),
    db.weeklyTheme.count({ where: { startsAt: { lte: now }, endsAt: { gte: now } } }),
    db.challenge.count({ where: { status: "ACTIVE", startsAt: { lte: now }, endsAt: { gte: now } } }),
  ]);
  const stats = [["Young Speakers", speakers], ["Visiteurs", visitors], ["Articles publiés", published], ["Thèmes en cours", activeThemes], ["Challenges actifs", activeChallenges]] as const;

  return <>
    <div className="dash-head"><div><span className="eyebrow">{partnerTypeLabels[user.partnerType!]}</span><h1>Bonjour {user.profile?.displayName}.</h1></div></div>
    <div className="stat-grid">{stats.map(([label, value]) => <div className="stat-card" key={label}><small>{label}</small><b>{formatNumber(value)}</b></div>)}</div>
    <p className="helper-text" style={{ marginTop: "1.5rem" }}>Tu as accès en lecture aux thèmes, challenges et utilisateurs de la plateforme, et tu peux contacter un utilisateur par email depuis les listes.</p>
  </>;
}
