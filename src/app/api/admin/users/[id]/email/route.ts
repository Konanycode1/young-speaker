import { Prisma } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { sendVerificationEmail } from "@/lib/email-verification";
import { isStaff } from "@/lib/permissions";

const schema = z.object({ email: z.email().max(254) });

// Correction d'une adresse mal saisie (ex. rebond "adresse introuvable").
// Réservé au staff, sans mot de passe à fournir puisque ce n'est pas le
// titulaire du compte qui agit.
export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const actor = await getCurrentUser();
  if (!actor || !isStaff(actor.role)) return NextResponse.json({ error: "Permission insuffisante." }, { status: 403 });
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Adresse email invalide." }, { status: 400 });

  const { id } = await params;
  const target = await db.user.findFirst({ where: { id, deletedAt: null }, select: { email: true, profile: { select: { displayName: true } } } });
  if (!target) return NextResponse.json({ error: "Utilisateur introuvable." }, { status: 404 });

  const newEmail = parsed.data.email.toLowerCase();
  if (newEmail === target.email) return NextResponse.json({ error: "C’est déjà son adresse actuelle." }, { status: 400 });

  try {
    await db.user.update({ where: { id }, data: { email: newEmail, emailVerifiedAt: null } });
    void sendVerificationEmail({ userId: id, email: newEmail, displayName: target.profile?.displayName ?? "Young Speaker" });
    return NextResponse.json({ data: { email: newEmail } });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") return NextResponse.json({ error: "Cette adresse email est déjà utilisée par un autre compte." }, { status: 409 });
    throw error;
  }
}
