import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";

export async function listComments(target: Prisma.CommentWhereInput) {
  const comments = await db.comment.findMany({
    where: { AND: [target], parentId: null, deletedAt: null, isHidden: false },
    include: {
      author: { include: { profile: true } },
      replies: { where: { deletedAt: null, isHidden: false }, include: { author: { include: { profile: true } } }, orderBy: { createdAt: "asc" } },
    },
    orderBy: { createdAt: "desc" },
    take: 50,
  });
  return comments.map((comment) => ({
    id: comment.id,
    content: comment.content,
    createdAt: comment.createdAt,
    author: comment.author.profile?.displayName ?? "Membre",
    authorId: comment.authorId,
    replies: comment.replies.map((reply) => ({ id: reply.id, content: reply.content, createdAt: reply.createdAt, author: reply.author.profile?.displayName ?? "Membre", authorId: reply.authorId })),
  }));
}

// À inclure dans les listes « Mes commentaires », puis à passer à commentTarget.
export const commentTargetInclude = {
  article: { select: { title: true, slug: true } },
  participation: { select: { id: true, experienceStatus: true, challenge: { select: { title: true } } } },
} satisfies Prisma.CommentInclude;

export function commentTarget(comment: Prisma.CommentGetPayload<{ include: typeof commentTargetInclude }>) {
  if (comment.participation) return { title: comment.participation.challenge.title, href: comment.participation.experienceStatus === "APPROVED" ? `/prestations/${comment.participation.id}` : null };
  const slug = comment.article?.slug ?? comment.articleSlug;
  return { title: comment.article?.title ?? null, href: slug ? `/articles/${slug}` : null };
}
