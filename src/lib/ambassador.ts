import { db } from "@/lib/db";

export { REFERRAL_COOKIE } from "@/lib/referral-cookie";

// VoiceUpN01, VoiceUpN02, … — même logique de retry que uniqueUsername pour
// éviter toute collision si deux attributions arrivent en même temps.
export async function generateAmbassadorCode() {
  const count = await db.ambassador.count();
  for (let attempt = 0; attempt < 5; attempt++) {
    const code = `VoiceUpN${String(count + 1 + attempt).padStart(2, "0")}`;
    if (!(await db.ambassador.findUnique({ where: { code }, select: { id: true } }))) return code;
  }
  return `VoiceUpN${Date.now().toString(36)}`;
}

export async function getAmbassadorInfo(userId: string) {
  const ambassador = await db.ambassador.findUnique({ where: { userId }, include: { _count: { select: { referrals: true } } } });
  if (!ambassador) return null;
  return {
    code: ambassador.code,
    referralCount: ambassador._count.referrals,
    shareUrl: `${process.env.NEXT_PUBLIC_APP_URL ?? "https://youngspeaker.org"}/register?ref=${ambassador.code}`,
  };
}
