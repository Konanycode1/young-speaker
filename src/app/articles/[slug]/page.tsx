import type { Metadata } from "next";
import { ArrowLeft, Eye } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Avatar } from "@/components/avatar";
import { CampaignRibbon } from "@/components/campaign-ribbon";
import { Comments } from "@/components/comments";
import { ShareButton } from "@/components/share-button";
import { VoteButton } from "@/components/vote-button";
import { db } from "@/lib/db";
import { formatNumber } from "@/lib/dashboard";
import { avatarColor, initials } from "@/lib/utils";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const article = await db.article.findFirst({ where: { slug, status: "APPROVED", deletedAt: null }, select: { title: true, excerpt: true } });
  return article ? { title: article.title, description: article.excerpt, openGraph: { title: article.title, description: article.excerpt, type: "article" } } : {};
}

export default async function ArticlePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const article = await db.article.findFirst({
    where: { slug, status: "APPROVED", deletedAt: null },
    include: { category: true, author: { include: { profile: true } } },
  });
  if (!article) notFound();

  // Chaque ouverture de l'article compte comme une vue, affichée pour valoriser l'audience du texte.
  const { views } = await db.article.update({ where: { id: article.id }, data: { views: { increment: 1 } }, select: { views: true } });

  const author = article.author.profile?.displayName ?? "Young Speaker";
  const authorInitials = initials(author);
  const date = new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium" }).format(article.publishedAt ?? article.createdAt);
  const readTime = Math.max(2, Math.ceil(article.content.split(/\s+/).length / 220));
  const content = article.content.split(/\n\n+/);
  return <article className="detail-wrap"><Link className="arrow-link" href="/articles" style={{ justifyContent: "center" }}><ArrowLeft size={16} /> Tous les articles</Link><header className="detail-head"><span className="tag">{article.category.name}</span><CampaignRibbon size={16} /><h1>{article.title}</h1><p className="dek">{article.excerpt}</p><div className="detail-author"><Avatar initials={authorInitials} color={avatarColor(article.author.profile?.username ?? article.authorId)} size="sm" /><span className="author"><span><b>{author}</b><small>{date} · {readTime} min de lecture · <Eye size={13} style={{ verticalAlign: "-2px" }} /> {formatNumber(views)} vue{views !== 1 ? "s" : ""}</small></span></span></div></header><div className={`detail-cover art-${slug.split("-")[0]}`}><span>{authorInitials[0]}</span></div>{article.sensitiveWarning && <div className="sensitive"><b>Prends soin de toi.</b> {article.sensitiveWarning} Ce contenu ne remplace pas l’avis d’un professionnel.</div>}<div className="article-content">{content.map((paragraph, index) => <p key={`${index}-${paragraph.slice(0, 20)}`}>{paragraph}</p>)}</div><div className="vote-row"><VoteButton initial={article.voteCount} articleId={article.id} /><ShareButton slug={article.slug} title={article.title} /></div><Comments endpoint={`/api/articles/${article.slug}/comments`} pagePath={`/articles/${article.slug}`} /></article>;
}
