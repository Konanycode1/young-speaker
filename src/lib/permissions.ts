import type { Role } from "@prisma/client";

const RANK: Record<Role, number> = { VISITOR: 0, YOUNG_SPEAKER: 0, PARTNER: 0, MODERATOR: 1, ADMIN: 2, SUPER_ADMIN: 3 };

export const roleLabels: Record<Role, string> = {
  VISITOR: "Visiteur",
  YOUNG_SPEAKER: "Young Speaker",
  PARTNER: "Partenaire",
  MODERATOR: "Modérateur",
  ADMIN: "Administrateur",
  SUPER_ADMIN: "Super administrateur",
};

export const partnerTypeLabels = {
  ECOUTANT: "Écoutant",
  AFFAIRE: "Partenaire affaire",
  ONG: "ONG",
} as const;

// Modérateurs, admins et super admins ont les mêmes accès à l'administration.
export const isStaff = (role?: Role | null) => Boolean(role) && RANK[role as Role] >= 1;

// Un partenaire a un tableau de bord en lecture seule, jamais de pouvoir de
// modération : il ne fait pas partie du staff.
export const isPartner = (role?: Role | null) => role === "PARTNER";

// Qui peut contacter un utilisateur par email depuis la plateforme : le staff
// et les partenaires (le tableau de bord partenaire restreint déjà ce qu'ils
// voient avant d'en arriver là).
export const canContactUsers = (role?: Role | null) => isStaff(role) || isPartner(role);

// Seul le super administrateur ajoute ou retire des modérateurs.
export const canManageModerators = (role?: Role | null) => role === "SUPER_ADMIN";

// Les réglages globaux (ex. publication automatique) restent réservés aux administrateurs.
export const canManageSettings = (role?: Role | null) => role === "SUPER_ADMIN" || role === "ADMIN";

// On ne peut bloquer qu'un compte de rang strictement inférieur : un modérateur bloque
// les speakers et visiteurs, un admin aussi les modérateurs, le super admin n'est jamais bloqué.
export const canBlock = (actor: Role, target: Role) => isStaff(actor) && RANK[actor] > RANK[target];
