// Crée des exemples (thèmes, articles, challenges, prestations) pour voir le
// site rempli. Base locale uniquement, relançable sans doublon.
// Usage : pnpm examples:seed
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { PrismaClient, type ChallengeFormat, type DebateStance } from "@prisma/client";
import { articles, authors, themes } from "./demo/themes";

const db = new PrismaClient();
const DAY = 24 * 60 * 60 * 1000;

type Example = {
  slug: string; odd: number; image?: string; startsIn: number; endsIn: number; isWeekly?: boolean; format?: ChallengeFormat;
  difficulty: string; points: number; reward: string | null; title: string; description: string; objective: string; instructions: string;
  performances?: Array<{ text: string; stance?: DebateStance; videoUrl?: string }>;
};

const challenges: Example[] = [
  {
    slug: "exemple-60-secondes", odd: 4, image: "prise-de-parole.jpg", startsIn: -1, endsIn: 6, isWeekly: true, format: "VIDEO", difficulty: "Intermédiaire", points: 100, reward: "Badge Challenge Master",
    title: "60 secondes pour convaincre",
    description: "Une minute, une idée, ta voix. Défends un sujet qui te tient à cœur et montre que tu sais capter l’attention.",
    objective: "Structurer une idée et la défendre à l’oral",
    instructions: "Choisis un sujet qui te touche\nÉcris ton idée principale en une phrase\nTrouve deux arguments et un exemple concret\nEntraîne-toi à voix haute avec un chronomètre\nFilme-toi pendant 60 secondes maximum, puis envoie le lien",
    performances: [
      { text: "Exemple de prestation vidéo : pourquoi chaque lycée devrait avoir un club de débat.", videoUrl: "https://www.youtube.com/watch?v=aqz-KE-bpKQ" },
    ],
  },
  {
    slug: "exemple-quartier-propre", odd: 13, startsIn: -2, endsIn: 14, format: "SOLUTION", difficulty: "Facile", points: 60, reward: null,
    title: "Mon quartier respire",
    description: "Un petit geste pour la planète, tout près de chez toi. Repère un problème dans ton quartier et propose une solution.",
    objective: "Passer du constat à une solution réaliste",
    instructions: "Observe ton quartier pendant une journée\nNote un problème lié aux déchets, à l’eau ou à la chaleur\nPropose une solution que des jeunes peuvent réaliser",
  },
  {
    slug: "exemple-cliches", odd: 5, startsIn: -1, endsIn: 10, difficulty: "Facile", points: 50, reward: null,
    title: "Casse un cliché",
    description: "« Les filles ne savent pas… », « un garçon, ça ne pleure pas… » : choisis un cliché et démonte-le.",
    objective: "Reconnaître un stéréotype et y répondre calmement",
    instructions: "Choisis un cliché que tu entends souvent\nExplique pourquoi il est faux\nTrouve une phrase simple pour y répondre\nPartage-la autour de toi",
  },
  {
    slug: "exemple-debat", odd: 16, startsIn: -8, endsIn: -1, isWeekly: true, format: "DEBATE", difficulty: "Avancé", points: 120, reward: null,
    title: "Pour ou contre : le téléphone à l’école",
    description: "Prépare les deux côtés du débat, puis choisis ton camp. Comprendre l’autre, c’est déjà mieux argumenter.",
    objective: "Défendre un point de vue en respectant l’avis contraire",
    instructions: "Liste trois arguments pour\nListe trois arguments contre\nChoisis ta position et explique-la",
    performances: [
      { stance: "FOR", text: "Le téléphone peut être un outil pour apprendre : chercher une définition, traduire, filmer une expérience. Il faut des règles claires, pas une interdiction totale." },
      { stance: "AGAINST", text: "En classe, une seule notification suffit à perdre le fil. Sans téléphone, on se parle davantage à la récréation et on se concentre mieux pendant les cours." },
    ],
  },
  {
    slug: "exemple-lettre", odd: 10, startsIn: -1, endsIn: 12, format: "TEXT", difficulty: "Intermédiaire", points: 80, reward: null,
    title: "Lettre à celui ou celle que j’étais",
    description: "Écris à la personne que tu étais il y a cinq ans. Qu’est-ce que tu aurais aimé entendre ?",
    objective: "Prendre du recul et défendre une idée à partir de son vécu",
    instructions: "Pense à un moment important de tes cinq dernières années\nÉcris une lettre avec un conseil et un exemple vécu\nTermine par une phrase que tu aurais aimé entendre",
    performances: [
      { text: "Chère moi de douze ans,\n\nTu passes tes récréations à faire semblant de chercher quelque chose dans ton sac. Je voulais te dire que d’autres font exactement pareil, trois bancs plus loin.\n\nL’an prochain, tu demanderas son livre préféré à une fille qui lit seule. Elle deviendra ta meilleure amie. Tu n’as pas besoin de parler à tout le monde. Une seule question suffit pour commencer.\n\nTu n’es pas bizarre. Tu es juste en avance d’une conversation." },
      { text: "Salut petit,\n\nTu crois qu’un garçon ne doit pas dire quand ça ne va pas. Alors tu réponds « ça va » à tout le monde, même à ton grand-père, qui n’y croit pas une seconde.\n\nUn jour, tu lui diras la vérité. Il ne trouvera pas de solution, il restera simplement assis à côté de toi. Et ça suffira pour ce soir-là.\n\nParle plus tôt. Les gens qui t’aiment préfèrent une vérité difficile à un « ça va » trop rapide." },
    ],
  },
  {
    slug: "exemple-eau", odd: 13, startsIn: -15, endsIn: -8, isWeekly: true, format: "SOLUTION", difficulty: "Facile", points: 70, reward: null,
    title: "Une idée pour économiser l’eau",
    description: "À l’école ou à la maison, l’eau se perd souvent sans qu’on le remarque. Propose une solution simple.",
    objective: "Transformer une observation en action concrète",
    instructions: "Repère un endroit où l’eau est gaspillée\nImagine une solution peu coûteuse\nExplique la toute première étape",
    performances: [
      { text: "Dans mon école, un robinet de la cour goutte toute la journée. Je propose une « patrouille de l’eau » : deux élèves par semaine font le tour des robinets et notent les fuites dans un cahier remis au gardien. Première étape : un cahier et deux volontaires." },
      { text: "À la maison, nous gardons l’eau qui a servi à laver les légumes pour arroser les plantes. Il suffit d’une bassine dans l’évier. Première étape : essayer pendant une semaine et compter le nombre de bassines réutilisées." },
    ],
  },
  {
    slug: "exemple-prochain-defi", odd: 5, startsIn: 7, endsIn: 14, isWeekly: true, format: "TEXT", difficulty: "Intermédiaire", points: 100, reward: null,
    title: "Le modèle dont on parle trop peu",
    description: "Une voisine, un professeur, une cousine : présente une personne qui t’inspire et que personne ne connaît.",
    objective: "Convaincre avec un portrait précis et sincère",
    instructions: "Choisis une personne de ton entourage et demande-lui son accord\nRaconte une action précise, pas une liste de qualités\nExplique ce qu’elle t’a appris",
  },
];

// Réactions et notes d'un jury fictif, pour remplir le classement du mois.
async function seedRatings() {
  const juror = await db.user.upsert({ where: { email: "exemple-jury@demo.invalid" }, update: {}, create: { email: "exemple-jury@demo.invalid", passwordHash: "!", role: "MODERATOR", profile: { create: { username: "exemplejury", displayName: "Jury (exemple)", interests: [] } } } });
  const performances = await db.challengeParticipation.findMany({ where: { experienceStatus: "APPROVED", user: { email: { endsWith: "@demo.invalid" } }, challenge: { slug: { startsWith: "exemple-" }, sensitive: false, format: { not: "FREE" } } }, include: { user: true }, orderBy: { id: "asc" } });
  for (const [index, { id: participationId, userId }] of performances.entries()) {
    const notes = { relevance: 5 - (index % 2), creativity: 3 + (index % 3), eloquence: 4, persuasion: 5 - (index % 3) };
    await db.performanceRating.upsert({ where: { participationId_jurorId: { participationId, jurorId: juror.id } }, update: notes, create: { participationId, jurorId: juror.id, ...notes } });
    const friend = performances.find((other) => other.userId !== userId);
    if (friend && index % 2 === 0) await db.experienceReaction.upsert({ where: { participationId_userId: { participationId, userId: friend.userId } }, update: {}, create: { participationId, userId: friend.userId, type: "CONVINCING" } });
  }
  console.log("Classement /classement");
}

async function seedThemes() {
  const now = Date.now();
  const themeIds = new Map<string, string>();
  for (const { slug, odd: oddNumber, startsIn, endsIn, ...fields } of themes) {
    const data = { ...fields, startsAt: new Date(now + startsIn * DAY), endsAt: new Date(now + endsIn * DAY), announcedAt: new Date(now) };
    const theme = await db.weeklyTheme.upsert({ where: { slug }, update: data, create: { slug, ...data } });
    themeIds.set(slug, theme.id);
    const odd = await db.odd.findUnique({ where: { number: oddNumber } });
    if (odd) {
      await db.themeOdd.deleteMany({ where: { themeId: theme.id } });
      await db.themeOdd.create({ data: { themeId: theme.id, oddId: odd.id, principal: true } });
    }
    console.log(`Thème     /themes/${slug}`);
  }

  const authorIds: string[] = [];
  for (const { username, displayName, bio } of authors) {
    const email = `${username}@demo.invalid`;
    const author = await db.user.upsert({ where: { email }, update: {}, create: { email, passwordHash: "!", role: "YOUNG_SPEAKER", profile: { create: { username, displayName, bio, interests: [] } } } });
    authorIds.push(author.id);
  }

  for (const { slug, theme, category: categorySlug, author, daysAgo, votes, ...fields } of articles) {
    const category = await db.category.findUnique({ where: { slug: categorySlug } });
    if (!category) throw new Error(`Catégorie « ${categorySlug} » absente : lance d'abord pnpm db:init.`);
    const data = { ...fields, authorId: authorIds[author], categoryId: category.id, weeklyThemeId: theme ? themeIds.get(theme)! : null, status: "APPROVED" as const, publishedAt: new Date(now - daysAgo * DAY) };
    const article = await db.article.upsert({ where: { slug }, update: data, create: { slug, ...data } });
    // De vrais votes anonymes, pour que les classements de la semaine soient cohérents.
    await db.vote.createMany({ data: Array.from({ length: votes }, (_, index) => ({ articleId: article.id, sessionHash: `exemple-${index}` })), skipDuplicates: true });
    await db.article.update({ where: { id: article.id }, data: { voteCount: await db.vote.count({ where: { articleId: article.id } }) } });
    console.log(`Article   /articles/${slug}`);
  }
}

async function main() {
  const host = new URL(process.env.DATABASE_URL ?? "").hostname;
  if (!["localhost", "127.0.0.1"].includes(host)) throw new Error("Exemples réservés à la base locale.");

  await seedThemes();

  for (const { slug, odd: oddNumber, image, startsIn, endsIn, performances = [], ...fields } of challenges) {
    const now = Date.now();
    // announcedAt rempli : aucun email d'annonce ne part pour un exemple.
    const data = { ...fields, startsAt: new Date(now + startsIn * DAY), endsAt: new Date(now + endsIn * DAY), status: "ACTIVE" as const, announcedAt: new Date(now) };
    const challenge = await db.challenge.upsert({ where: { slug }, update: data, create: { slug, ...data } });

    const odd = await db.odd.findUnique({ where: { number: oddNumber } });
    if (odd) {
      await db.challengeOdd.deleteMany({ where: { challengeId: challenge.id } });
      await db.challengeOdd.create({ data: { challengeId: challenge.id, oddId: odd.id, principal: true } });
    }
    if (image) {
      const file = { data: new Uint8Array(readFileSync(join(process.cwd(), "prisma/demo", image))), mimeType: "image/jpeg" };
      await db.challengeImage.upsert({ where: { challengeId: challenge.id }, update: file, create: { challengeId: challenge.id, ...file } });
      await db.challenge.update({ where: { id: challenge.id }, data: { imageUrl: `/api/challenges/${challenge.id}/image?v=${now}` } });
    }
    for (const [index, { text, ...performance }] of performances.entries()) {
      // Comptes fictifs sans mot de passe utilisable : personne ne peut s'y connecter.
      const username = `exemple${index + 1}`;
      const user = await db.user.upsert({ where: { email: `${username}@demo.invalid` }, update: {}, create: { email: `${username}@demo.invalid`, passwordHash: "!", role: "VISITOR", profile: { create: { username, displayName: ["Awa (exemple)", "Yann (exemple)"][index], interests: [] } } } });
      const submission = { ...performance, status: "COMPLETED" as const, completedAt: new Date(now + Math.min(endsIn - 1, startsIn + 1, 0) * DAY), experience: text, experiencePublic: true, experienceStatus: "APPROVED" as const, featuredAt: index === 0 ? new Date(now) : null };
      await db.challengeParticipation.upsert({ where: { userId_challengeId: { userId: user.id, challengeId: challenge.id } }, update: submission, create: { userId: user.id, challengeId: challenge.id, ...submission } });
    }
    console.log(`${endsIn < 0 ? "Terminé " : startsIn > 0 ? "À venir " : "En cours"}  /challenges/${slug}`);
  }
  await seedRatings();
}

main().finally(() => db.$disconnect());
