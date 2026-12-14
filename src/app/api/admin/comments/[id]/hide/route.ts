import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { isStaff } from "@/lib/permissions";

// Masque un commentaire (article ou prestation) ; ses réponses disparaissent avec lui.
export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const moderator = await getCurrentUser();
  if (!moderator || !isStaff(moderator.role)) return NextResponse.json({ error: "Permission insuffisante." }, { status: 403 });
  const { id } = await params;
  const comment = await db.comment.findFirst({ where: { id, isHidden: false, deletedAt: null } });
  if (!comment) return NextResponse.json({ error: "Commentaire introuvable ou déjà masqué." }, { status: 404 });

  await db.$transaction(async (transaction) => {
    const { count } = await transaction.comment.updateMany({ where: { OR: [{ id }, { parentId: id }], isHidden: false, deletedAt: null }, data: { isHidden: true } });
    if (comment.articleId) await transaction.article.update({ where: { id: comment.articleId }, data: { commentCount: { decrement: count } } });
  });
  return NextResponse.json({ data: { ok: true } });
}
