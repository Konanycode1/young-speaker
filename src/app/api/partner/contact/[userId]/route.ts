import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { partnerContactEmail } from "@/lib/email-templates";
import { sendEmail } from "@/lib/mailer";
import { canContactUsers } from "@/lib/permissions";

const schema = z.object({ subject: z.string().trim().min(2).max(120), message: z.string().trim().min(5).max(2000) });

// Envoie un vrai email à un utilisateur depuis le tableau de bord partenaire
// ou l'administration. Chaque envoi est journalisé (PartnerMessage) : les
// destinataires peuvent être des mineurs, on garde une trace de qui a
// contacté qui.
export async function POST(request: NextRequest, { params }: { params: Promise<{ userId: string }> }) {
  const sender = await getCurrentUser();
  if (!sender) return NextResponse.json({ error: "Connexion requise." }, { status: 401 });
  if (!canContactUsers(sender.role)) return NextResponse.json({ error: "Permission insuffisante." }, { status: 403 });

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Vérifie l’objet (2 à 120 caractères) et le message (5 à 2000 caractères)." }, { status: 400 });

  const { userId } = await params;
  const recipient = await db.user.findFirst({ where: { id: userId, deletedAt: null }, select: { id: true, email: true, profile: { select: { displayName: true } } } });
  if (!recipient) return NextResponse.json({ error: "Utilisateur introuvable." }, { status: 404 });

  const senderName = sender.profile?.displayName ?? "L’équipe Young Speaker";
  const email = partnerContactEmail({ recipientName: recipient.profile?.displayName ?? "membre de la communauté", senderName, subject: parsed.data.subject, message: parsed.data.message });
  await sendEmail({ to: recipient.email, subject: email.subject, html: email.html, text: email.text, replyTo: sender.email });
  await db.partnerMessage.create({ data: { senderId: sender.id, userId: recipient.id, subject: parsed.data.subject, message: parsed.data.message } });

  return NextResponse.json({ data: { sent: true } });
}
