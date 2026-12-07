// Crée (ou recrée) un sondage d'exemple, ouvert dès maintenant pour 30 jours.
// Ne touche à aucune autre donnée. Usage : pnpm survey:seed
import { PrismaClient } from "@prisma/client";

const db = new PrismaClient();
const TITLE = "Exemple — Ton avis sur l’éducation au quotidien";

async function main() {
  const odd = await db.odd.findUnique({ where: { number: 4 } }) ?? await db.odd.findFirst({ where: { isActive: true }, orderBy: { number: "asc" } });
  if (!odd) throw new Error("Aucun ODD en base : lance d'abord `pnpm db:init`.");

  await db.survey.deleteMany({ where: { title: TITLE } });

  const now = new Date();
  const endsAt = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
  const questions = [
    { text: "Comment te sens-tu à l’école ou en formation en ce moment ?", type: "SCALE" as const, options: [] },
    { text: "Qu’est-ce qui t’aide le plus à apprendre ?", type: "MULTIPLE_CHOICE" as const, options: ["Les profs", "Les ami·es", "Internet / vidéos", "Ma famille", "Les livres"] },
    { text: "As-tu déjà pensé à abandonner tes études ?", type: "SINGLE_CHOICE" as const, options: ["Oui", "Non", "Je préfère ne pas répondre"] },
    { text: "Quel sujet aimerais-tu voir davantage à l’école ?", type: "SINGLE_CHOICE" as const, options: ["Santé mentale", "Numérique", "Entrepreneuriat", "Environnement", "Droits des jeunes"] },
    { text: "Te sens-tu écouté·e par les adultes sur les questions d’éducation ?", type: "SCALE" as const, options: [] },
  ];

  const survey = await db.survey.create({
    data: {
      oddId: odd.id,
      title: TITLE,
      startsAt: new Date(now.getTime() - 60 * 1000),
      endsAt,
      status: "ACTIVE",
      questions: { create: questions.map((question, order) => ({ ...question, order })) },
    },
  });

  console.log(`Sondage d'exemple créé (ODD ${odd.number}) : /sondages/${survey.id}`);
}

main().finally(() => db.$disconnect());
