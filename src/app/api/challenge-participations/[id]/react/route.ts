import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { countReactions } from "@/lib/challenge-format";
import { db } from "@/lib/db";
import { visiblePerformance } from "@/lib/performances";

const schema = z.object({ type: z.enum(["SUPPORT", "INSPIRING", "CONVINCING", "CREATIVE"]) });

// Une seule réaction par membre et par prestation : en choisir une autre la
// remplace, choisir la même la retire.
export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Connecte-toi pour réagir." }, { status: 401 });
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Réaction inconnue." }, { status: 400 });
  const { type } = parsed.data;
  const { id } = await params;
  const participation = await db.challengeParticipation.findFirst({ where: { AND: [visiblePerformance], id }, include: { challenge: true } });
  if (!participation) return NextResponse.json({ error: "Cette prestation n’est pas disponible." }, { status: 404 });
  // Sujets sensibles : la qualité du témoignage prime, pas les réactions.
  if (participation.challenge.sensitive) return NextResponse.json({ error: "Les réactions sont désactivées pour ce challenge." }, { status: 403 });
  if (participation.userId === user.id) return NextResponse.json({ error: "Tu ne peux pas réagir à ta propre prestation." }, { status: 403 });

  const key = { participationId_userId: { participationId: id, userId: user.id } };
  const existing = await db.experienceReaction.findUnique({ where: key });
  const removed = existing?.type === type;
  if (removed) await db.experienceReaction.deleteMany({ where: { participationId: id, userId: user.id } });
  else await db.experienceReaction.upsert({ where: key, update: { type }, create: { participationId: id, userId: user.id, type } });

  const reactions = await db.experienceReaction.findMany({ where: { participationId: id }, select: { type: true } });
  return NextResponse.json({ data: { counts: countReactions(reactions), mine: removed ? null : type } });
}
