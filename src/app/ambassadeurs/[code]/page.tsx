import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Avatar } from "@/components/avatar";
import { formatDate, formatNumber } from "@/lib/dashboard";
import { db } from "@/lib/db";
import { avatarColor, initials } from "@/lib/utils";

async function findAmbassador(code: string) {
  return db.ambassador.findUnique({ where: { code }, include: { user: { include: { profile: true } }, _count: { select: { referrals: true } } } });
}

export async function generateMetadata({ params }: { params: Promise<{ code: string }> }): Promise<Metadata> {
  const ambassador = await findAmbassador((await params).code);
  return ambassador ? { title: `${ambassador.user.profile?.displayName ?? "Ambassadeur"} — Ambassadeurs` } : {};
}

export default async function AmbassadorDetailPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const ambassador = await findAmbassador(code);
  if (!ambassador) notFound();

  const profile = ambassador.user.profile;
  const name = profile?.displayName ?? "Ambassadeur";

  return <section className="page-hero container odd-hero">
    <Avatar initials={initials(name)} color={avatarColor(profile?.username ?? ambassador.id)} size="lg" />
    <span className="eyebrow">Ambassadeur VoiceUp</span>
    <h1>{name}</h1>
    {profile?.bio && <p>{profile.bio}</p>}
    <div className="theme-stats" style={{ justifyContent: "center" }}>
      <span><b>{ambassador.code}</b><small>code de parrainage</small></span>
      <span><b>{formatNumber(ambassador._count.referrals)}</b><small>filleul{ambassador._count.referrals !== 1 ? "s" : ""}</small></span>
      <span><b>{formatDate(ambassador.createdAt)}</b><small>ambassadeur depuis</small></span>
    </div>
  </section>;
}
