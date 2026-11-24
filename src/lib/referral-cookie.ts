// Isolé dans son propre fichier (pas d'import Prisma) car lu par proxy.ts,
// qui ne doit pas embarquer le client Prisma dans son bundle.
export const REFERRAL_COOKIE = "ys_ref";
