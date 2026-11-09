import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Globe2 } from "lucide-react";
import { db } from "@/lib/db";
import { formatDate, formatNumber } from "@/lib/dashboard";
import { ODD_ICONS } from "@/lib/odd-icons";

export async function generateMetadata({ params }: { params: Promise<{ number: string }> }): Promise<Metadata> {
  const odd = await db.odd.findUnique({ where: { number: Number((await params).number) } });
  return odd ? { title: `ODD ${odd.number} — ${odd.nameSimple}`, description: odd.description } : {};
}

export default async function OddDetailPage({ params }: { params: Promise<{ number: string }> }) {
  const number = Number((await params).number);
  const odd = await db.odd.findUnique({ where: { number } });
  if (!odd || !odd.isActive) notFound();

  const now = new Date();
  const [themeLinks, challengeLinks, surveys] = await Promise.all([
    db.themeOdd.findMany({ where: { oddId: odd.id }, include: { theme: { include: { _count: { select: { articles: true } } } } }, orderBy: { theme: { startsAt: "desc" } } }),
    db.challengeOdd.findMany({ where: { oddId: odd.id }, include: { challenge: { include: { _count: { select: { participations: true } } } } }, orderBy: { challenge: { startsAt: "desc" } } }),
    db.survey.findMany({ where: { oddId: odd.id, status: "ACTIVE", startsAt: { lte: now }, endsAt: { gte: now } } }),
  ]);
  const themeIds = themeLinks.map((link) => link.themeId);
  const challengeIds = challengeLinks.map((link) => link.challengeId);
  const [articleCount, participationCount] = await Promise.all([
    themeIds.length ? db.article.count({ where: { weeklyThemeId: { in: themeIds }, status: "APPROVED", deletedAt: null } }) : Promise.resolve(0),
    challengeIds.length ? db.challengeParticipation.count({ where: { challengeId: { in: challengeIds } } }) : Promise.resolve(0),
  ]);

  const Icon = ODD_ICONS[odd.icon] ?? Globe2;

  return <>
    <section className="page-hero container odd-hero" style={{ "--odd-color": odd.color } as React.CSSProperties}>
      <span className="odd-hero-icon"><Icon size={32} /></span>
      <span className="eyebrow">ODD {odd.number}</span>
      <h1>{odd.nameSimple}</h1>
      <p>{odd.description}</p>
      <div className="theme-stats" style={{ justifyContent: "center" }}><span><b>{formatNumber(articleCount + participationCount)}</b><small>contribution{articleCount + participationCount !== 1 ? "s" : ""}</small></span></div>
    </section>
    <section className="container section" style={{ paddingTop: 0 }}>
      {surveys.length > 0 && <>
        <div className="section-head theme-subhead"><div><span className="eyebrow">Baromètre jeunesse</span></div></div>
        <div className="article-grid">{surveys.map((survey) => <Link className="speaker-card theme-preview" href={`/sondages/${survey.id}`} key={survey.id}><h3>{survey.title}</h3><p>Donne ton avis en quelques clics.</p></Link>)}</div>
      </>}
      {themeLinks.length > 0 && <>
        <div className="section-head theme-subhead"><div><span className="eyebrow">Thèmes liés</span></div></div>
        <div className="article-grid">{themeLinks.map((link) => <Link className="speaker-card theme-preview" href={`/themes/${link.theme.slug}`} key={link.id}><h3>{link.theme.title}</h3><p>{link.theme._count.articles} contribution{link.theme._count.articles !== 1 ? "s" : ""}</p></Link>)}</div>
      </>}
      {challengeLinks.length > 0 && <>
        <div className="section-head theme-subhead"><div><span className="eyebrow">Challenges liés</span></div></div>
        <div className="article-grid">{challengeLinks.map((link) => <Link className="speaker-card theme-preview" href={`/challenges/${link.challenge.slug}`} key={link.id}><h3>{link.challenge.title}</h3><p>{formatNumber(link.challenge._count.participations)} participant{link.challenge._count.participations !== 1 ? "s" : ""} · jusqu’au {formatDate(link.challenge.endsAt)}</p></Link>)}</div>
      </>}
      {!themeLinks.length && !challengeLinks.length && <div className="empty-note">Aucun thème ni challenge lié à cet ODD pour le moment.</div>}
    </section>
  </>;
}
