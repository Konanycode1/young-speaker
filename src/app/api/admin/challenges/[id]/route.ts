import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { challengeUpdateSchema, weeklyConflict } from "@/lib/challenge-schema";
import { db } from "@/lib/db";
import { isStaff } from "@/lib/permissions";

// Le slug ne change jamais, même si le titre change : les liens déjà partagés
// et les certificats continuent de fonctionner.
export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Connexion requise." }, { status: 401 });
  if (!isStaff(user.role)) return NextResponse.json({ error: "Permission insuffisante." }, { status: 403 });
  const parsed = challengeUpdateSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Vérifie les informations du challenge." }, { status: 400 });

  const { id } = await params;
  const challenge = await db.challenge.findUnique({ where: { id }, include: { _count: { select: { participations: { where: { status: "COMPLETED" } } } } } });
  if (!challenge) return NextResponse.json({ error: "Challenge introuvable." }, { status: 404 });
  const { reward, ...data } = parsed.data;

  // Les points déjà gagnés figurent sur les profils et les certificats.
  if (challenge._count.participations > 0 && data.points !== challenge.points) return NextResponse.json({ error: "Des participants ont déjà terminé ce challenge : ses points ne peuvent plus changer." }, { status: 400 });

  // Les prestations déjà envoyées ont été écrites pour ce format.
  if (challenge._count.participations > 0 && data.format !== challenge.format) return NextResponse.json({ error: "Des participants ont déjà terminé ce challenge : son format ne peut plus changer." }, { status: 400 });

  const conflict = await weeklyConflict(data, id);
  if (conflict) return NextResponse.json({ error: conflict }, { status: 409 });

  // Un seul « Défi ODD du mois » à la fois, y compris après un changement de dates.
  if (challenge.isOddMonthlyChallenge) {
    const overlapping = await db.challenge.findFirst({
      where: { id: { not: id }, isOddMonthlyChallenge: true, startsAt: { lte: data.endsAt }, endsAt: { gte: data.startsAt } },
      select: { title: true },
    });
    if (overlapping) return NextResponse.json({ error: `« ${overlapping.title} » est déjà le défi ODD du mois sur une période qui chevauche celle-ci.` }, { status: 409 });
  }

  const updated = await db.challenge.update({ where: { id }, data: { ...data, reward: reward || null } });
  return NextResponse.json({ data: updated });
}
