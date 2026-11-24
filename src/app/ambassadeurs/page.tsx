import type { Metadata } from "next";
import Link from "next/link";
import { Avatar } from "@/components/avatar";
import { SpeakerPodium } from "@/components/speaker-podium";
import { formatNumber } from "@/lib/dashboard";
import { db } from "@/lib/db";
import { avatarColor, initials } from "@/lib/utils";

export const metadata: Metadata = { title: "Ambassadeurs" };

export default async function AmbassadorsPage() {
  const ambassadors = await db.ambassador.findMany({
    include: { user: { include: { profile: true } }, _count: { select: { referrals: true } } },
    orderBy: [{ referrals: { _count: "desc" } }, { createdAt: "asc" }],
  });

  const ranked = ambassadors.map((ambassador) => {
    const name = ambassador.user.profile?.displayName ?? "Ambassadeur";
    const username = ambassador.user.profile?.username ?? ambassador.id;
    return { id: ambassador.id, code: ambassador.code, name, username, initials: initials(name), color: avatarColor(username), weeklyVotes: ambassador._count.referrals };
  });
  const podium = ranked.slice(0, 3).filter((ambassador) => ambassador.weeklyVotes > 0);
  const rest = ranked.filter((ambassador) => !podium.some((top) => top.id === ambassador.id));

  return <>
    <section className="page-hero container"><span className="eyebrow">VoiceUp</span><h1>Les Ambassadeurs Young Speaker</h1><p>Ils font grandir la communauté en partageant leur code de parrainage.</p></section>

    {podium.length > 0 && <section className="container section podium-section" style={{ paddingTop: 0 }}>
      <div className="podium-head"><span className="eyebrow">Classement</span><h2>Ceux qui <em className="accent">font grandir</em> la communauté.</h2><p>Nombre de personnes parrainées.</p></div>
      <SpeakerPodium ranked={podium} />
    </section>}

    <section className="container section" style={{ paddingTop: 0 }}>
      {rest.length
        ? <div className="speaker-rows">{rest.map((ambassador) => <Link className="speaker-row" href={`/ambassadeurs/${ambassador.code}`} key={ambassador.id}><Avatar initials={ambassador.initials} color={ambassador.color} size="md" /><span className="speaker-row-info"><b>{ambassador.name}</b><small>{ambassador.code} · {formatNumber(ambassador.weeklyVotes)} filleul{ambassador.weeklyVotes !== 1 ? "s" : ""}</small></span></Link>)}</div>
        : ambassadors.length ? null : <div className="empty-note">Aucun ambassadeur pour le moment.</div>}
    </section>
  </>;
}
