import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { sendVerificationEmail } from "@/lib/email-verification";

export async function POST() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Connexion requise." }, { status: 401 });
  if (user.emailVerifiedAt) return NextResponse.json({ error: "Cet email est déjà confirmé." }, { status: 409 });
  await sendVerificationEmail({ userId: user.id, email: user.email, displayName: user.profile?.displayName ?? "Young Speaker" });
  return NextResponse.json({ data: { sent: true } });
}
