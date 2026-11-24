import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { generateAmbassadorCode } from "@/lib/ambassador";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { canManageSettings } from "@/lib/permissions";

const schema = z.object({ userId: z.string().min(1) });

export async function POST(request: NextRequest) {
  const actor = await getCurrentUser();
  if (!actor || !canManageSettings(actor.role)) return NextResponse.json({ error: "Permission insuffisante." }, { status: 403 });

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Utilisateur invalide." }, { status: 400 });

  const target = await db.user.findUnique({ where: { id: parsed.data.userId }, select: { id: true, role: true, deletedAt: true } });
  if (!target || target.deletedAt) return NextResponse.json({ error: "Utilisateur introuvable." }, { status: 404 });
  if (target.role !== "VISITOR" && target.role !== "YOUNG_SPEAKER") return NextResponse.json({ error: "Seuls les visiteurs et Young Speakers peuvent devenir ambassadeurs." }, { status: 400 });

  const existing = await db.ambassador.findUnique({ where: { userId: target.id } });
  if (existing) return NextResponse.json({ error: "Ce compte est déjà ambassadeur." }, { status: 409 });

  const code = await generateAmbassadorCode();
  const ambassador = await db.ambassador.create({ data: { userId: target.id, code, grantedById: actor.id } });
  return NextResponse.json({ data: { id: ambassador.id, code: ambassador.code } }, { status: 201 });
}
