// Partagé entre le formulaire et le serveur : aucune dépendance serveur ici.
export const RATING_CRITERIA = [
  { key: "relevance", label: "Pertinence des arguments", hint: "Les idées sont claires et répondent au sujet." },
  { key: "creativity", label: "Créativité", hint: "L’approche est originale." },
  { key: "eloquence", label: "Éloquence", hint: "L’expression est fluide et vivante." },
  { key: "persuasion", label: "Capacité à convaincre", hint: "On a envie d’être d’accord." },
] as const;

export const MAX_RATING = 5;
export type Rating = Record<(typeof RATING_CRITERIA)[number]["key"], number>;
