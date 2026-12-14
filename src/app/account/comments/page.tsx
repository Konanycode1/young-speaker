import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { commentTarget, commentTargetInclude } from "@/lib/comments";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/dashboard";

export default async function MyAccountComments() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/account/comments");
  if (user.role === "SUPER_ADMIN" || user.role === "ADMIN" || user.role === "MODERATOR") redirect("/admin");
  if (user.role === "YOUNG_SPEAKER") redirect("/dashboard/comments");

  const comments = await db.comment.findMany({
    where: { authorId: user.id, deletedAt: null },
    include: commentTargetInclude,
    orderBy: { createdAt: "desc" },
  });
  return <section className="container section account-space">
    <div className="dash-head"><div><span className="eyebrow">Mon activité</span><h1>Mes commentaires</h1></div></div>
    <div className="panel">
      {comments.length ? <div className="account-comments">{comments.map((comment) => {
        const target = commentTarget(comment);
        return <article key={comment.id}><p>{comment.content}</p><small>{formatDate(comment.createdAt)}{target.title ? ` · ${target.title}` : ""}</small>{target.href && <Link href={target.href}>Voir la discussion</Link>}</article>;
      })}</div> : <div className="empty-note">Tu n’as pas encore commenté d’article.<br /><br /><Link className="button small" href="/articles">Explorer les articles</Link></div>}
    </div>
  </section>;
}
