import { db } from "@/lib/db";

const include = { _count: { select: { participations: true } }, odds: { include: { odd: true }, orderBy: { principal: "desc" }, take: 1 } } as const;

export type WeeklyChallenge = NonNullable<Awaited<ReturnType<typeof getWeeklyChallenge>>>;

export async function getWeeklyChallenge() {
  const now = new Date();
  const challenge = await db.challenge.findFirst({ where: { isWeekly: true, status: "ACTIVE", startsAt: { lte: now }, endsAt: { gte: now } }, include, orderBy: { startsAt: "desc" } });
  return challenge && { ...challenge, daysLeft: Math.max(1, Math.ceil((challenge.endsAt.getTime() - now.getTime()) / 86_400_000)) };
}

export function getPastWeeklyChallenges() {
  return db.challenge.findMany({ where: { isWeekly: true, status: "ACTIVE", endsAt: { lt: new Date() } }, include, orderBy: { endsAt: "desc" }, take: 12 });
}
