import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { canManageSettings } from "@/lib/permissions";

const schema = z.object({ oddIds: z.array(z.string()).min(1).max(3), principalId: z.string() });

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user || !canManageSettings(user.role)) return NextResponse.json({ error: "Permission insuffisante." }, { status: 403 });
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Choisis 1 à 3 ODD et un ODD principal parmi eux." }, { status: 400 });
  if (!parsed.data.oddIds.includes(parsed.data.principalId)) return NextResponse.json({ error: "L’ODD principal doit faire partie des ODD sélectionnés." }, { status: 400 });

  const { id } = await params;
  const challenge = await db.challenge.findUnique({ where: { id }, select: { id: true } });
  if (!challenge) return NextResponse.json({ error: "Challenge introuvable." }, { status: 404 });

  await db.$transaction([
    db.challengeOdd.deleteMany({ where: { challengeId: id } }),
    db.challengeOdd.createMany({ data: parsed.data.oddIds.map((oddId) => ({ challengeId: id, oddId, principal: oddId === parsed.data.principalId })) }),
  ]);
  return NextResponse.json({ data: { ok: true } });
}
