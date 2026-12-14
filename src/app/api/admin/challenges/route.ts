import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { challengeCreateSchema, weeklyConflict } from "@/lib/challenge-schema";
import { db } from "@/lib/db";
import { isStaff } from "@/lib/permissions";

const slugify = (value: string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Connexion requise." }, { status: 401 });
  if (!isStaff(user.role)) return NextResponse.json({ error: "Permission insuffisante." }, { status: 403 });
  const parsed = challengeCreateSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Vérifie les informations du challenge." }, { status: 400 });
  const { title, reward, ...data } = parsed.data;
  const conflict = await weeklyConflict(data);
  if (conflict) return NextResponse.json({ error: conflict }, { status: 409 });
  const challenge = await db.challenge.create({ data: { ...data, title, reward: reward || null, slug: `${slugify(title)}-${crypto.randomUUID().slice(0, 6)}` } });
  return NextResponse.json({ data: challenge }, { status: 201 });
}
