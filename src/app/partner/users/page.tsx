import { ContactUserButton } from "@/components/contact-user-button";
import { db } from "@/lib/db";
import { formatDate, requirePartner } from "@/lib/dashboard";

export default async function PartnerUsersPage() {
  await requirePartner();
  const users = await db.user.findMany({
    where: { role: { in: ["YOUNG_SPEAKER", "VISITOR"] }, deletedAt: null, blockedAt: null },
    include: { profile: true },
    orderBy: { createdAt: "desc" },
    take: 200,
  });

  return <>
    <div className="dash-head"><div><span className="eyebrow">Lecture seule</span><h1>Young Speakers & visiteurs</h1></div><span className="status">{users.length} compte{users.length !== 1 ? "s" : ""}</span></div>
    <div className="admin-list">
      {users.map((user) => <article key={user.id}>
        <div><h3>{user.profile?.displayName ?? user.email}</h3><p className="helper-text">{user.role === "YOUNG_SPEAKER" ? "Young Speaker" : "Visiteur"} · @{user.profile?.username} · inscrit·e le {formatDate(user.createdAt)}</p></div>
        <ContactUserButton userId={user.id} userName={user.profile?.displayName ?? user.email} />
      </article>)}
      {!users.length && <div className="empty-note">Aucun utilisateur pour le moment.</div>}
    </div>
  </>;
}
