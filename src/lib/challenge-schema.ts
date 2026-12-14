import { z } from "zod";
import { db } from "@/lib/db";

const fields = {
  title: z.string().trim().min(5).max(140),
  description: z.string().trim().min(20).max(1000),
  objective: z.string().trim().min(10).max(240),
  instructions: z.string().trim().min(10).max(3000),
  difficulty: z.enum(["Facile", "Intermédiaire", "Avancé"]),
  reward: z.string().trim().max(120).optional(),
  points: z.coerce.number().int().min(0).max(1000),
  sensitive: z.coerce.boolean().default(false),
  isWeekly: z.coerce.boolean().default(false),
  format: z.enum(["FREE", "VIDEO", "TEXT", "DEBATE", "SOLUTION"]).default("FREE"),
  startsAt: z.coerce.date(),
  endsAt: z.coerce.date(),
};
const datesInOrder = (data: { startsAt: Date; endsAt: Date }) => data.endsAt > data.startsAt;
const datesError = { message: "La date de fin doit suivre la date de début." };

export const challengeCreateSchema = z.object({ ...fields, status: z.enum(["DRAFT", "ACTIVE"]) }).refine(datesInOrder, datesError);
export const challengeUpdateSchema = z.object({ ...fields, status: z.enum(["DRAFT", "ACTIVE", "ARCHIVED"]) }).refine(datesInOrder, datesError);

// Un seul « Défi de la semaine » publié à la fois. Renvoie le message d'erreur, ou null.
export async function weeklyConflict(data: { isWeekly: boolean; status: string; startsAt: Date; endsAt: Date }, exceptId?: string) {
  if (!data.isWeekly || data.status !== "ACTIVE") return null;
  const overlapping = await db.challenge.findFirst({
    where: { id: { not: exceptId }, isWeekly: true, status: "ACTIVE", startsAt: { lt: data.endsAt }, endsAt: { gt: data.startsAt } },
    select: { title: true },
  });
  return overlapping ? `« ${overlapping.title} » est déjà le défi de la semaine sur une période qui chevauche celle-ci.` : null;
}
