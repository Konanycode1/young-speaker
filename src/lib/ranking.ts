import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import type { Month } from "@/lib/month";
import { visiblePerformance } from "@/lib/performances";
import { MAX_RATING, RATING_CRITERIA, type Rating } from "@/lib/rating-criteria";
import { avatarColor, initials } from "@/lib/utils";

export const JURY_WEIGHT = 70;
export const COMMUNITY_WEIGHT = 30;

// L'équipe et les partenaires ne concourent pas.
const competitor = { deletedAt: null, blockedAt: null, role: { in: ["VISITOR", "YOUNG_SPEAKER"] } } satisfies Prisma.UserWhereInput;

const visibleInMonth = ({ start, end }: Month) => ({
  AND: [visiblePerformance, { user: competitor }],
  completedAt: { gte: start, lt: end },
}) satisfies Prisma.ChallengeParticipationWhereInput;

// Ce que le jury peut noter : les prestations d'un défi, jamais un témoignage libre ni un sujet sensible.
export const rateablePerformance = (month: Month) => ({
  ...visibleInMonth(month),
  challenge: { sensitive: false, format: { not: "FREE" } },
}) satisfies Prisma.ChallengeParticipationWhereInput;

// Moyenne des jurés, sur 1 (toutes les notes au maximum).
export function juryAverage(ratings: Rating[]) {
  const total = ratings.reduce((sum, rating) => sum + RATING_CRITERIA.reduce((subtotal, { key }) => subtotal + rating[key], 0), 0);
  return total / (ratings.length * RATING_CRITERIA.length * MAX_RATING);
}

const person = (user: { id: string; profile: { displayName: string; username: string } | null }) => {
  const name = user.profile?.displayName ?? "Membre Young Speaker";
  return { name, initials: initials(name), color: avatarColor(user.profile?.username ?? user.id) };
};

// Chaque participant figure une seule fois, avec sa meilleure prestation du mois.
// Les réactions comptent jusqu'à la fin du mois et sont rapportées à la prestation la plus soutenue.
export async function bestPerformances(month: Month, take: number) {
  const participations = await db.challengeParticipation.findMany({
    where: { ...rateablePerformance(month), ratings: { some: {} } },
    include: {
      user: { include: { profile: true } },
      challenge: { select: { title: true } },
      ratings: true,
      _count: { select: { reactions: { where: { createdAt: { lt: month.end } } } } },
    },
  });
  const mostReactions = Math.max(1, ...participations.map(({ _count }) => _count.reactions));
  const ranked = participations.map((participation) => ({
    id: participation.id,
    userId: participation.userId,
    ...person(participation.user),
    challenge: participation.challenge.title,
    reactions: participation._count.reactions,
    completedAt: participation.completedAt!,
    score: juryAverage(participation.ratings) * JURY_WEIGHT + (participation._count.reactions / mostReactions) * COMMUNITY_WEIGHT,
  })).sort((first, second) => second.score - first.score || second.reactions - first.reactions || first.completedAt.getTime() - second.completedAt.getTime());

  const seen = new Set<string>();
  return ranked.filter(({ userId }) => !seen.has(userId) && seen.add(userId)).slice(0, take);
}

// Seul ce qui a été publié compte : un envoi refusé ou un brouillon ne rapporte rien.
export async function mostActive(month: Month, take: number) {
  const [articles, challenges] = await Promise.all([
    db.article.groupBy({ by: ["authorId"], where: { status: "APPROVED", deletedAt: null, publishedAt: { gte: month.start, lt: month.end }, author: competitor }, _count: { id: true } }),
    db.challengeParticipation.groupBy({ by: ["userId"], where: { ...visibleInMonth(month), challenge: { sensitive: false } }, _count: { id: true } }),
  ]);
  const activity = new Map<string, { articles: number; challenges: number }>();
  for (const row of articles) activity.set(row.authorId, { articles: row._count.id, challenges: 0 });
  for (const row of challenges) activity.set(row.userId, { articles: activity.get(row.userId)?.articles ?? 0, challenges: row._count.id });

  const ranked = [...activity].map(([userId, counts]) => ({ userId, ...counts, total: counts.articles + counts.challenges }))
    .sort((first, second) => second.total - first.total || second.challenges - first.challenges || first.userId.localeCompare(second.userId)).slice(0, take);
  const users = await db.user.findMany({ where: { id: { in: ranked.map(({ userId }) => userId) } }, include: { profile: true } });
  return ranked.map((row) => {
    const user = users.find(({ id }) => id === row.userId)!;
    return { ...row, ...person(user), href: user.role === "YOUNG_SPEAKER" && user.profile ? `/speakers/${user.profile.username}` : null };
  });
}
