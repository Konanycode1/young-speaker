import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { notFound } from "next/navigation";
import { Comments } from "@/components/comments";
import { ReactionBar } from "@/components/reaction-bar";
import { ShareButton } from "@/components/share-button";
import { VideoPlayer } from "@/components/video-player";
import { getCurrentUser } from "@/lib/auth";
import { CHALLENGE_FORMATS, STANCES } from "@/lib/challenge-format";
import { formatDate } from "@/lib/dashboard";
import { getPerformance } from "@/lib/performances";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const performance = await getPerformance((await params).id);
  return performance ? { title: `${performance.author} · ${performance.challenge.title}`, description: performance.text.slice(0, 160) } : {};
}

export default async function PerformancePage({ params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  const performance = await getPerformance((await params).id, user?.id);
  if (!performance) notFound();
  const { challenge, author, text, stance, videoUrl, completedAt } = performance;
  const path = `/prestations/${performance.id}`;

  return <div className="detail-wrap performance-page">
    <Link className="arrow-link" href={`/challenges/${challenge.slug}`}><ArrowLeft size={16} /> {challenge.title}</Link>
    <header>
      <div className="challenge-feature-tags">{challenge.format !== "FREE" && <span className="chip chip-violet">{CHALLENGE_FORMATS[challenge.format].label}</span>}{stance && <span className={`stance ${stance === "FOR" ? "for" : "against"}`}>{STANCES[stance]}</span>}</div>
      <h1>{author}</h1>
      <p className="helper-text">{challenge.isWeekly ? "Défi de la semaine" : "Challenge"} « {challenge.title} »{completedAt && ` · ${formatDate(completedAt)}`}</p>
    </header>
    {videoUrl && <VideoPlayer url={videoUrl} title={`Vidéo de ${author}`} />}
    <div className="performance-text">{text}</div>
    <div className="performance-actions">
      {!challenge.sensitive && <ReactionBar participationId={performance.id} initialCounts={performance.reactionCounts} initialMine={performance.myReaction} readOnly={performance.isOwn} />}
      <ShareButton path={path} title={`${author} relève le défi « ${challenge.title} »`} />
    </div>
    {!challenge.sensitive && <div id="commentaires"><Comments endpoint={`/api/challenge-participations/${performance.id}/comments`} pagePath={path} /></div>}
  </div>;
}
