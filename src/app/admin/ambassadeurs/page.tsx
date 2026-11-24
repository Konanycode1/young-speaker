import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { GrantAmbassadorButton } from "@/components/grant-ambassador-button";
import { getCurrentUser } from "@/lib/auth";
import { formatDate, formatNumber } from "@/lib/dashboard";
import { db } from "@/lib/db";
import { canManageSettings, roleLabels } from "@/lib/permissions";

export const metadata: Metadata = { title: "Ambassadeurs" };

export default async function AdminAmbassadorsPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const actor = await getCurrentUser();
  if (!actor || !canManageSettings(actor.role)) redirect("/admin");
  const { q = "" } = await searchParams;
  const search = q.trim().slice(0, 80);

  const [ambassadors, candidates] = await Promise.all([
    db.ambassador.findMany({
      include: { user: { include: { profile: true } }, _count: { select: { referrals: true } } },
      orderBy: [{ referrals: { _count: "desc" } }, { createdAt: "asc" }],
    }),
    search ? db.user.findMany({
      where: {
        deletedAt: null,
        role: { in: ["VISITOR", "YOUNG_SPEAKER"] },
        ambassador: null,
        OR: [
          { email: { contains: search, mode: "insensitive" } },
          { profile: { is: { username: { contains: search, mode: "insensitive" } } } },
          { profile: { is: { displayName: { contains: search, mode: "insensitive" } } } },
        ],
      },
      include: { profile: true },
      take: 10,
    }) : Promise.resolve([]),
  ]);

  return <div className="container section">
    <div className="dash-head"><div><span className="eyebrow">Administration</span><h1>Ambassadeurs</h1></div><span className="status">{formatNumber(ambassadors.length)} ambassadeur{ambassadors.length !== 1 ? "s" : ""}</span></div>

    <section className="panel">
      <h2>Nommer un ambassadeur</h2>
      <p className="helper-text">Recherche un compte existant (visiteur ou Young Speaker) pour lui attribuer un code de parrainage.</p>
      <form className="user-filters" method="get"><input type="search" name="q" defaultValue={search} placeholder="Rechercher un nom, un pseudo ou un email" aria-label="Rechercher un utilisateur" /><button className="button small">Rechercher</button></form>
      {search && (candidates.length
        ? <div className="admin-list" style={{ marginTop: "1rem" }}>{candidates.map((user) => <article key={user.id}><div><b>{user.profile?.displayName ?? user.email}</b><p>{user.email} · {roleLabels[user.role]}</p></div><GrantAmbassadorButton userId={user.id} /></article>)}</div>
        : <div className="empty-note">Aucun compte éligible trouvé pour « {search} ».</div>)}
    </section>

    <section className="panel">
      <h2>Classement des ambassadeurs</h2>
      {ambassadors.length
        ? <table className="simple-table"><thead><tr><th>Ambassadeur</th><th>Code</th><th>Filleuls</th><th>Depuis</th></tr></thead><tbody>{ambassadors.map((ambassador, index) => <tr key={ambassador.id}><td className="cell-title"><b>{index + 1}. {ambassador.user.profile?.displayName ?? ambassador.user.email}</b></td><td><code>{ambassador.code}</code></td><td>{formatNumber(ambassador._count.referrals)}</td><td>{formatDate(ambassador.createdAt)}</td></tr>)}</tbody></table>
        : <div className="empty-note">Aucun ambassadeur pour le moment.</div>}
    </section>
  </div>;
}
