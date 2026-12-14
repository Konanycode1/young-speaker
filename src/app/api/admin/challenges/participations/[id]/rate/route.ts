import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { featurablePerformance } from "@/lib/performances";
import { isStaff } from "@/lib/permissions";
import { MAX_RATING } from "@/lib/rating-criteria";

const note = z.number().int().min(1).max(MAX_RATING);
const schema = z.object({ relevance: note, creativity: note, eloquence: note, persuasion: note });

// Enregistre (ou remplace) la note du juré connecté.
export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const juror = await getCurrentUser();
  if (!juror || !isStaff(juror.role)) return NextResponse.json({ error: "Permission insuffisante." }, { status: 403 });
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Donne une note de 1 à 5 pour chaque critère." }, { status: 400 });
  const { id } = await params;
  const participation = await db.challengeParticipation.findFirst({ where: { AND: [featurablePerformance, { id, challenge: { format: { not: "FREE" } } }] }, select: { userId: true } });
  if (!participation) return NextResponse.json({ error: "Cette prestation n’est pas publiée ou ne peut pas être notée." }, { status: 409 });
  if (participation.userId === juror.id) return NextResponse.json({ error: "Tu ne peux pas noter ta propre prestation." }, { status: 403 });

  const rating = await db.performanceRating.upsert({
    where: { participationId_jurorId: { participationId: id, jurorId: juror.id } },
    update: parsed.data,
    create: { participationId: id, jurorId: juror.id, ...parsed.data },
  });
  return NextResponse.json({ data: rating });
}
