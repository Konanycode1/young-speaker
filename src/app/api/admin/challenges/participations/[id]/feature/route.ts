import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { featurablePerformance } from "@/lib/performances";
import { isStaff } from "@/lib/permissions";

const schema = z.object({ featured: z.boolean() });

// Met une prestation publiée à l'honneur dans « La voix des jeunes », ou l'en retire.
export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const moderator = await getCurrentUser();
  if (!moderator || !isStaff(moderator.role)) return NextResponse.json({ error: "Permission insuffisante." }, { status: 403 });
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Demande invalide." }, { status: 400 });
  const { id } = await params;
  const { featured } = parsed.data;

  if (!featured) {
    await db.challengeParticipation.updateMany({ where: { id }, data: { featuredAt: null } });
    return NextResponse.json({ data: { featured } });
  }

  const participation = await db.challengeParticipation.findFirst({ where: { ...featurablePerformance, id }, include: { challenge: true } });
  if (!participation) return NextResponse.json({ error: "Seule une participation publiée, sur un sujet non sensible, peut être mise à l’honneur." }, { status: 409 });
  const { count } = await db.challengeParticipation.updateMany({ where: { id, featuredAt: null, experienceStatus: "APPROVED" }, data: { featuredAt: new Date() } });
  if (count) await db.notification.create({ data: { userId: participation.userId, type: "PERFORMANCE_FEATURED", title: "Ta voix est à l’honneur !", body: `Ta participation à « ${participation.challenge.title} » est mise en avant dans « La voix des jeunes ».`, href: "/voix-des-jeunes" } });
  return NextResponse.json({ data: { featured } });
}
