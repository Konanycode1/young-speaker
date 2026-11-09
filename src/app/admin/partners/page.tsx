import { redirect } from "next/navigation";
import { PartnerAdminForm } from "@/components/partner-admin-form";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/dashboard";
import { canManageSettings, partnerTypeLabels } from "@/lib/permissions";

export default async function PartnersAdminPage() {
  const user = await getCurrentUser();
  if (!user || !canManageSettings(user.role)) redirect("/admin");
  const partners = await db.user.findMany({ where: { role: "PARTNER", deletedAt: null }, include: { profile: true }, orderBy: { createdAt: "desc" } });
  return <div className="container section"><div className="dash-head"><div><span className="eyebrow">Administration</span><h1>Partenaires</h1></div><span className="status">{partners.length} partenaire{partners.length !== 1 ? "s" : ""}</span></div><div className="admin-split"><PartnerAdminForm/><section className="panel"><h2>Partenaires actifs</h2><div className="admin-list">{partners.map((partner) => <article key={partner.id}><div><h3>{partner.profile?.displayName ?? "Partenaire"}</h3><p className="helper-text">{partnerTypeLabels[partner.partnerType!]} · {partner.email}{partner.profile?.phone ? ` · ${partner.profile.phone}` : ""} · @{partner.profile?.username} · ajouté le {formatDate(partner.createdAt)}</p></div><span className="status">Actif</span></article>)}{!partners.length && <div className="empty-note">Aucun partenaire ajouté pour le moment.</div>}</div></section></div></div>;
}
