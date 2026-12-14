import type { ChallengeFormat, DebateStance, ReactionType } from "@prisma/client";

// Partagé entre le formulaire et le serveur : aucune dépendance serveur ici.
export const MAX_PERFORMANCE_LENGTH = 5000;

export const CHALLENGE_FORMATS: Record<ChallengeFormat, { label: string; hint: string; textLabel: string; placeholder: string; minLength: number }> = {
  FREE: { label: "Libre", hint: "", textLabel: "Ce que tu as appris", placeholder: "Raconte ton expérience avec tes propres mots…", minLength: 0 },
  VIDEO: { label: "Vidéo de 60 secondes", hint: "Publie ta vidéo sur YouTube ou Facebook, puis colle son lien ici.", textLabel: "Présente ta vidéo en quelques mots", placeholder: "Dans cette vidéo, je défends…", minLength: 20 },
  TEXT: { label: "Texte argumentatif", hint: "Défends ton idée avec des arguments et des exemples.", textLabel: "Ton texte", placeholder: "Je pense que… parce que…", minLength: 200 },
  DEBATE: { label: "Débat contradictoire", hint: "Choisis ton camp, puis défends-le avec respect.", textLabel: "Ton argument", placeholder: "Mon argument principal est…", minLength: 50 },
  SOLUTION: { label: "Proposition de solution", hint: "Un problème, une idée concrète, une première étape.", textLabel: "Ta solution", placeholder: "Le problème que je vois… Ma solution…", minLength: 50 },
};

export const STANCES: Record<DebateStance, string> = { FOR: "Pour", AGAINST: "Contre" };

export const REACTIONS: Array<{ type: ReactionType; emoji: string; label: string }> = [
  { type: "SUPPORT", emoji: "💪", label: "Je te soutiens" },
  { type: "INSPIRING", emoji: "✨", label: "Inspirant" },
  { type: "CONVINCING", emoji: "🎯", label: "Convaincant" },
  { type: "CREATIVE", emoji: "🎨", label: "Créatif" },
];

export type ReactionCounts = Partial<Record<ReactionType, number>>;

export function countReactions(reactions: Array<{ type: ReactionType }>) {
  const counts: ReactionCounts = {};
  for (const { type } of reactions) counts[type] = (counts[type] ?? 0) + 1;
  return counts;
}
