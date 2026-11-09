import { Prisma } from "@prisma/client";
import bcrypt from "bcryptjs";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { sendVerificationEmail } from "@/lib/email-verification";
import { canManageSettings } from "@/lib/permissions";

const schema = z.object({
  email: z.email().max(254),
  password: z.string().min(8).max(72),
  username: z.string().trim().min(3).max(30).regex(/^[\p{L}\p{N}._-]+$/u),
  displayName: z.string().trim().min(2).max(80),
  phone: z.string().trim().max(30).optional(),
  partnerType: z.enum(["ECOUTANT", "AFFAIRE", "ONG"]),
});

// Noms de champs lisibles, pour que l'erreur dise précisément ce qui manque
// plutôt qu'un message générique qui ne pointe rien.
const FIELD_LABELS: Record<string, string> = {
  email: "l’email",
  password: "le mot de passe (8 caractères minimum)",
  username: "le pseudonyme",
  displayName: "le nom affiché",
  partnerType: "le type de partenaire",
};

// Un admin ou le super admin peut ajouter un partenaire (contrairement aux
// modérateurs, réservés au super admin).
export async function POST(request: NextRequest) {
  const actor = await getCurrentUser();
  if (!actor) return NextResponse.json({ error: "Connexion requise." }, { status: 401 });
  if (!canManageSettings(actor.role)) return NextResponse.json({ error: "Seul un administrateur peut ajouter un partenaire." }, { status: 403 });
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    const fields = [...new Set(parsed.error.issues.map((issue) => FIELD_LABELS[String(issue.path[0])] ?? String(issue.path[0])))];
    return NextResponse.json({ error: `Vérifie ${fields.join(", ")}.` }, { status: 400 });
  }
  const { email, password, username, displayName, phone, partnerType } = parsed.data;
  try {
    const partner = await db.user.create({
      data: { email: email.toLowerCase(), passwordHash: await bcrypt.hash(password, 12), role: "PARTNER", partnerType, profile: { create: { username: username.toLowerCase(), displayName, phone: phone || null, interests: [] } } },
      include: { profile: true },
    });
    void sendVerificationEmail({ userId: partner.id, email: partner.email, displayName });
    return NextResponse.json({ data: { id: partner.id, email: partner.email, role: partner.role, partnerType: partner.partnerType, profile: partner.profile } }, { status: 201 });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") return NextResponse.json({ error: "Cet email ou ce pseudonyme est déjà utilisé." }, { status: 409 });
    throw error;
  }
}
