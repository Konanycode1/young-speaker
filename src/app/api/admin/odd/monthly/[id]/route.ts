import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { canManageSettings } from "@/lib/permissions";

const schema = z.object({ enabled: z.boolean() });

// Un seul « Défi ODD du mois » actif (fenêtre de dates) à la fois.
export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user || !canManageSettings(user.role)) return NextResponse.json({ error: "Permission insuffisante." }, { status: 403 });
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Requête invalide." }, { status: 400 });

  const { id } = await params;
  const challenge = await db.challenge.findUnique({ where: { id } });
  if (!challenge) return NextResponse.json({ error: "Challenge introuvable." }, { status: 404 });

  if (parsed.data.enabled) {
    const overlapping = await db.challenge.findFirst({
      where: { id: { not: id }, isOddMonthlyChallenge: true, startsAt: { lte: challenge.endsAt }, endsAt: { gte: challenge.startsAt } },
      select: { title: true },
    });
    if (overlapping) return NextResponse.json({ error: `« ${overlapping.title} » est déjà le défi ODD du mois sur une période qui chevauche celle-ci.` }, { status: 409 });
    const hasOdd = await db.challengeOdd.findFirst({ where: { challengeId: id } });
    if (!hasOdd) return NextResponse.json({ error: "Associe au moins un ODD à ce challenge avant de l’activer." }, { status: 400 });
  }

  await db.challenge.update({ where: { id }, data: { isOddMonthlyChallenge: parsed.data.enabled } });
  return NextResponse.json({ data: { ok: true } });
}
