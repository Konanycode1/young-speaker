import { createHash, randomBytes } from "node:crypto";
import { db } from "./db";
import { verifyEmailEmail } from "./email-templates";
import { sendEmail } from "./mailer";

const SITE_URL = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3901";
const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

// Envoie (ou renvoie) l'email de confirmation d'adresse. Jamais bloquant :
// un échec d'envoi ne doit pas empêcher l'inscription ou le changement d'email.
export async function sendVerificationEmail({ userId, email, displayName }: { userId: string; email: string; displayName: string }) {
  await db.emailVerificationToken.deleteMany({ where: { userId } });
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + 48 * 60 * 60 * 1000);
  await db.emailVerificationToken.create({ data: { userId, tokenHash: hashToken(token), expiresAt } });
  const verifyUrl = `${SITE_URL}/verify-email?token=${token}`;
  const email_ = verifyEmailEmail({ displayName, verifyUrl });
  void sendEmail({ to: email, subject: email_.subject, html: email_.html, text: email_.text });
}

export type VerifyResult = "ok" | "expired" | "invalid";

export async function consumeVerificationToken(token: string): Promise<VerifyResult> {
  const record = await db.emailVerificationToken.findUnique({ where: { tokenHash: hashToken(token) } });
  if (!record) return "invalid";
  if (record.expiresAt <= new Date()) {
    await db.emailVerificationToken.delete({ where: { id: record.id } });
    return "expired";
  }
  await db.$transaction([
    db.user.update({ where: { id: record.userId }, data: { emailVerifiedAt: new Date() } }),
    db.emailVerificationToken.deleteMany({ where: { userId: record.userId } }),
  ]);
  return "ok";
}
