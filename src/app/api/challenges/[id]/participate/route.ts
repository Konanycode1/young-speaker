import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { CHALLENGE_FORMATS, MAX_PERFORMANCE_LENGTH } from "@/lib/challenge-format";
import { db } from "@/lib/db";
import { LANGUAGE_ERROR, violatesLanguageRules } from "@/lib/moderation";
import { parseVideoUrl } from "@/lib/video";

const schema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("join") }),
  z.object({ action: z.literal("withdraw") }),
  z.object({
    action: z.literal("complete"),
    experience: z.string().trim().max(MAX_PERFORMANCE_LENGTH).optional(),
    experiencePublic: z.boolean().default(false),
    videoUrl: z.string().trim().max(500).optional(),
    stance: z.enum(["FOR", "AGAINST"]).optional(),
  }),
]);

const fail = (error: string, status: number) => NextResponse.json({ error }, { status });

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return fail("Connecte-toi pour participer.", 401);
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return fail("Vérifie les informations envoyées.", 400);
  const { id } = await params;
  const now = new Date();
  const existing = await db.challengeParticipation.findUnique({ where: { userId_challengeId: { userId: user.id, challengeId: id } } });

  // Retirer sa prestation du site reste possible à tout moment, même après la fin du challenge.
  if (parsed.data.action === "withdraw") {
    if (!existing || (existing.experienceStatus !== "APPROVED" && existing.experienceStatus !== "PENDING_REVIEW")) return fail("Aucune prestation à retirer.", 409);
    const withdrawn = await db.challengeParticipation.update({ where: { id: existing.id }, data: { experienceStatus: "PRIVATE", experiencePublic: false, featuredAt: null } });
    return NextResponse.json({ data: withdrawn });
  }

  const challenge = await db.challenge.findFirst({ where: { id, status: "ACTIVE", startsAt: { lte: now }, endsAt: { gte: now } } });
  if (!challenge) return fail("Ce challenge n’est pas ouvert aux participations.", 404);

  if (parsed.data.action === "join") {
    if (existing) return NextResponse.json({ data: existing });
    const participation = await db.challengeParticipation.create({ data: { userId: user.id, challengeId: id } });
    await db.notification.create({ data: { userId: user.id, type: "CHALLENGE_JOINED", title: "Challenge commencé", body: `Tu participes maintenant à « ${challenge.title} ».`, href: `/challenges/${challenge.slug}` } });
    return NextResponse.json({ data: participation }, { status: 201 });
  }

  if (!existing) return fail("Commence d’abord le challenge.", 409);
  const isPerformance = challenge.format !== "FREE";
  // Une prestation refusée ou retirée peut être renvoyée ; les points ne sont donnés qu'une fois.
  const resubmission = existing.status === "COMPLETED";
  if (resubmission && (!isPerformance || (existing.experienceStatus !== "REJECTED" && existing.experienceStatus !== "PRIVATE"))) return fail("Ce challenge est déjà terminé.", 409);

  const { experience = "", experiencePublic, videoUrl, stance } = parsed.data;
  const video = challenge.format === "VIDEO" ? parseVideoUrl(videoUrl ?? "") : null;
  if (isPerformance) {
    const { minLength, textLabel } = CHALLENGE_FORMATS[challenge.format];
    if (challenge.format === "VIDEO" && !video) return fail("Colle le lien d’une vidéo YouTube ou Facebook.", 400);
    if (challenge.format === "DEBATE" && !stance) return fail("Choisis ton camp : pour ou contre.", 400);
    if (experience.length < minLength) return fail(`${textLabel} : ${minLength} caractères minimum.`, 400);
    if (!experiencePublic) return fail("Ton accord est nécessaire pour publier ta prestation.", 400);
  }
  if (violatesLanguageRules(experience)) return fail(LANGUAGE_ERROR, 422);

  const submission = {
    experience: experience || null,
    experiencePublic: Boolean(experience && experiencePublic),
    experienceStatus: experience && experiencePublic ? "PENDING_REVIEW" as const : "PRIVATE" as const,
    experienceRejectionReason: null,
    featuredAt: null,
    videoUrl: video?.url ?? null,
    stance: challenge.format === "DEBATE" ? stance : null,
  };

  if (resubmission) {
    // Nouveau contenu : les réactions, notes et commentaires portaient sur l'ancien.
    const [participation] = await db.$transaction([
      db.challengeParticipation.update({ where: { id: existing.id }, data: submission }),
      db.experienceReaction.deleteMany({ where: { participationId: existing.id } }),
      db.performanceRating.deleteMany({ where: { participationId: existing.id } }),
      db.comment.updateMany({ where: { participationId: existing.id, deletedAt: null }, data: { deletedAt: now } }),
    ]);
    return NextResponse.json({ data: participation });
  }

  const badge = await db.badge.findUnique({ where: { slug: "challenge-master" } });
  const participation = await db.$transaction(async (transaction) => {
    const completed = await transaction.challengeParticipation.update({ where: { id: existing.id }, data: { status: "COMPLETED", completedAt: now, ...submission } });
    await transaction.profile.update({ where: { userId: user.id }, data: { totalPoints: { increment: challenge.points } } });
    if (badge) await transaction.userBadge.upsert({ where: { userId_badgeId: { userId: user.id, badgeId: badge.id } }, update: {}, create: { userId: user.id, badgeId: badge.id } });
    await transaction.notification.create({ data: { userId: user.id, type: "CHALLENGE_COMPLETED", title: "Challenge terminé", body: `Bravo ! Tu gagnes ${challenge.points} points.`, href: "/dashboard/badges" } });
    return completed;
  });
  return NextResponse.json({ data: participation });
}
