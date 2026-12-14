import type { Prisma } from "@prisma/client";
import { countReactions } from "@/lib/challenge-format";
import { db } from "@/lib/db";

// Prestations (ou témoignages) que tout le monde peut voir : approuvées par la
// modération, et dont l'auteur n'est ni bloqué ni supprimé.
export const visiblePerformance = {
  experienceStatus: "APPROVED",
  experiencePublic: true,
  experience: { not: null },
  user: { deletedAt: null, blockedAt: null },
} satisfies Prisma.ChallengeParticipationWhereInput;

const include = {
  user: { include: { profile: true } },
  reactions: { select: { type: true, userId: true } },
  _count: { select: { comments: { where: { deletedAt: null, isHidden: false } } } },
} satisfies Prisma.ChallengeParticipationInclude;

export type Performance = ReturnType<typeof toPerformance>;

function toPerformance(participation: Prisma.ChallengeParticipationGetPayload<{ include: typeof include }>, viewerId?: string) {
  return {
    id: participation.id,
    author: participation.user.profile?.displayName ?? "Membre Young Speaker",
    isOwn: participation.userId === viewerId,
    text: participation.experience ?? "",
    videoUrl: participation.videoUrl,
    stance: participation.stance,
    completedAt: participation.completedAt,
    comments: participation._count.comments,
    reactionCounts: countReactions(participation.reactions),
    reactionTotal: participation.reactions.length,
    myReaction: participation.reactions.find((reaction) => reaction.userId === viewerId)?.type ?? null,
  };
}

// Les plus soutenues d'abord, sauf sur un sujet sensible : jamais de popularité, la plus récente d'abord.
export async function listPerformances(challenge: { id: string; sensitive: boolean }, viewerId: string | undefined, take: number) {
  const participations = await db.challengeParticipation.findMany({
    where: { AND: [visiblePerformance], challengeId: challenge.id },
    include,
    orderBy: challenge.sensitive ? { completedAt: "desc" } : [{ reactions: { _count: "desc" } }, { completedAt: "desc" }],
    take,
  });
  return participations.map((participation) => toPerformance(participation, viewerId));
}

// Mise en avant par l'équipe dans « La voix des jeunes ». Un sujet sensible n'y figure jamais.
export const featurablePerformance = { AND: [visiblePerformance], challenge: { sensitive: false } } satisfies Prisma.ChallengeParticipationWhereInput;

export async function listFeaturedPerformances(viewerId: string | undefined, take: number) {
  const participations = await db.challengeParticipation.findMany({
    where: { ...featurablePerformance, featuredAt: { not: null } },
    include: { ...include, challenge: true },
    orderBy: { featuredAt: "desc" },
    take,
  });
  return participations.map((participation) => ({ ...toPerformance(participation, viewerId), challenge: participation.challenge }));
}

export async function getPerformance(id: string, viewerId?: string) {
  const participation = await db.challengeParticipation.findFirst({ where: { AND: [visiblePerformance], id }, include: { ...include, challenge: true } });
  return participation ? { ...toPerformance(participation, viewerId), challenge: participation.challenge } : null;
}
