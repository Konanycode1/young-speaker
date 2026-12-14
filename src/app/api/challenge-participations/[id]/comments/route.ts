import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { listComments } from "@/lib/comments";
import { db } from "@/lib/db";
import { LANGUAGE_ERROR, violatesLanguageRules } from "@/lib/moderation";
import { visiblePerformance } from "@/lib/performances";

const schema = z.object({ content: z.string().trim().min(2).max(2000), parentId: z.string().cuid().optional() });

// Sujets sensibles : ni réactions ni commentaires sur les prestations.
const findPerformance = (id: string) => db.challengeParticipation.findFirst({
  where: { AND: [visiblePerformance], id, challenge: { sensitive: false } },
  select: { id: true, userId: true, challenge: { select: { title: true } } },
});

export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const performance = await findPerformance((await params).id);
  if (!performance) return NextResponse.json({ error: "Prestation introuvable." }, { status: 404 });
  return NextResponse.json({ data: await listComments({ participationId: performance.id }), contentAuthorId: performance.userId });
}

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Connecte-toi pour commenter." }, { status: 401 });
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Le commentaire doit contenir entre 2 et 2 000 caractères." }, { status: 400 });
  const { content, parentId } = parsed.data;
  if (violatesLanguageRules(content)) return NextResponse.json({ error: LANGUAGE_ERROR }, { status: 422 });
  const performance = await findPerformance((await params).id);
  if (!performance) return NextResponse.json({ error: "Prestation introuvable." }, { status: 404 });

  const author = user.profile?.displayName ?? "Membre";
  if (parentId) {
    if (user.id !== performance.userId) return NextResponse.json({ error: "Seul l’auteur de la prestation peut répondre à un commentaire." }, { status: 403 });
    const parent = await db.comment.findFirst({ where: { id: parentId, participationId: performance.id, deletedAt: null, isHidden: false }, select: { parentId: true } });
    if (!parent) return NextResponse.json({ error: "Commentaire introuvable." }, { status: 404 });
    if (parent.parentId) return NextResponse.json({ error: "Impossible de répondre à une réponse." }, { status: 400 });
  }

  const comment = await db.comment.create({ data: { authorId: user.id, participationId: performance.id, content, parentId } });
  if (performance.userId !== user.id) {
    await db.notification.create({ data: { userId: performance.userId, type: "PERFORMANCE_COMMENT", title: "Nouveau commentaire", body: `${author} a commenté ta prestation pour « ${performance.challenge.title} ».`, href: `/prestations/${performance.id}` } });
  }
  return NextResponse.json({ data: { id: comment.id, content: comment.content, createdAt: comment.createdAt, author, authorId: user.id, parentId: parentId ?? null } }, { status: 201 });
}
