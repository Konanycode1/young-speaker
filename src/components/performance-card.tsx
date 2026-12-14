import Link from "next/link";
import { MessageCircle, Play } from "lucide-react";
import { ReactionBar } from "@/components/reaction-bar";
import { STANCES } from "@/lib/challenge-format";
import type { Performance } from "@/lib/performances";

const EXCERPT_LENGTH = 280;

export function PerformanceCard({ performance, sensitive, challengeTitle, children }: { performance: Performance; sensitive: boolean; challengeTitle?: string; children?: React.ReactNode }) {
  const { id, author, text, stance, videoUrl, comments } = performance;
  return <article className="panel performance-card">
    <div className="performance-head"><b>{author}</b>{stance && <span className={`stance ${stance === "FOR" ? "for" : "against"}`}>{STANCES[stance]}</span>}</div>
    {challengeTitle && <small className="performance-context">Défi « {challengeTitle} »</small>}
    <p>{text.length > EXCERPT_LENGTH ? `${text.slice(0, EXCERPT_LENGTH).trimEnd()}…` : text}</p>
    <div className="performance-links">
      <Link className="button small" href={`/prestations/${id}`}>{videoUrl ? <><Play size={14} /> Voir la vidéo</> : "Lire en entier"}</Link>
      {!sensitive && <Link className="text-link" href={`/prestations/${id}#commentaires`}><MessageCircle size={14} /> {comments} commentaire{comments !== 1 ? "s" : ""}</Link>}
      {children}
    </div>
    {!sensitive && <ReactionBar participationId={id} initialCounts={performance.reactionCounts} initialMine={performance.myReaction} readOnly={performance.isOwn} />}
  </article>;
}

// Débat : les deux camps côte à côte. Autres formats : une simple grille.
export function PerformanceList({ performances, sensitive, debate }: { performances: Performance[]; sensitive: boolean; debate: boolean }) {
  if (!debate) return <div className="performance-grid">{performances.map((performance) => <PerformanceCard key={performance.id} performance={performance} sensitive={sensitive} />)}</div>;
  return <div className="debate-columns">{(["FOR", "AGAINST"] as const).map((stance) => {
    const side = performances.filter((performance) => performance.stance === stance);
    return <section key={stance}>
      <h3><span className={`stance ${stance === "FOR" ? "for" : "against"}`}>{STANCES[stance]}</span> {side.length} argument{side.length !== 1 ? "s" : ""}</h3>
      {side.map((performance) => <PerformanceCard key={performance.id} performance={performance} sensitive={sensitive} />)}
      {!side.length && <div className="empty-note">Personne n’a encore défendu ce camp.</div>}
    </section>;
  })}</div>;
}
