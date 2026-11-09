import { Prisma } from "@prisma/client";
import bcrypt from "bcryptjs";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { sendVerificationEmail } from "@/lib/email-verification";

const schema = z.object({ currentPassword: z.string().min(8).max(72), newEmail: z.email().max(254) });

export async function PATCH(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Connexion requise." }, { status: 401 });
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Vérifie la nouvelle adresse et ton mot de passe actuel." }, { status: 400 });
  if (!(await bcrypt.compare(parsed.data.currentPassword, user.passwordHash))) return NextResponse.json({ error: "Le mot de passe actuel est incorrect." }, { status: 400 });

  const newEmail = parsed.data.newEmail.toLowerCase();
  if (newEmail === user.email) return NextResponse.json({ error: "C’est déjà ton adresse actuelle." }, { status: 400 });

  try {
    await db.user.update({ where: { id: user.id }, data: { email: newEmail, emailVerifiedAt: null } });
    void sendVerificationEmail({ userId: user.id, email: newEmail, displayName: user.profile?.displayName ?? "Young Speaker" });
    return NextResponse.json({ data: { email: newEmail } });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") return NextResponse.json({ error: "Cette adresse email est déjà utilisée par un autre compte." }, { status: 409 });
    throw error;
  }
}
