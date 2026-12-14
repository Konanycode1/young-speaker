// Thèmes et articles d'exemple (voir prisma/seed-examples.ts).
export const authors = [
  { username: "exemple-mariam", displayName: "Mariam (exemple)", bio: "J’écris pour mettre des mots sur ce que je n’ose pas toujours dire." },
  { username: "exemple-kevin", displayName: "Kévin (exemple)", bio: "Passionné de débats, de sciences et de bonnes questions." },
  { username: "exemple-salma", displayName: "Salma (exemple)", bio: "Grande sœur, rêveuse et bavarde. J’observe beaucoup." },
];

export const themes = [
  {
    slug: "exemple-theme-echec", odd: 4, startsIn: -2, endsIn: 5,
    title: "Et si l’échec nous apprenait quelque chose ?",
    description: "Une mauvaise note, un projet raté, une porte fermée : raconte ce que tu en as fait.",
  },
  {
    slug: "exemple-theme-ecrans", odd: 3, startsIn: 6, endsIn: 13,
    title: "Peut-on vraiment décrocher de son téléphone ?",
    description: "Une journée sans écran : rêve, défi ou cauchemar ? Partage ton expérience.",
  },
  {
    slug: "exemple-theme-partage", odd: 5, startsIn: -10, endsIn: -3,
    title: "Filles, garçons : qui fait quoi à la maison ?",
    description: "Vaisselle, courses, petits frères et sœurs : comment les tâches sont-elles réparties chez toi ?",
  },
  {
    slug: "exemple-theme-planete", odd: 13, startsIn: -18, endsIn: -11,
    title: "Quel petit geste change vraiment les choses ?",
    description: "Loin des grands discours, parle-nous d’un geste concret pour la planète, près de chez toi.",
  },
];

export const articles = [
  {
    slug: "exemple-ma-pire-note", theme: "exemple-theme-echec", category: "education", author: 0, daysAgo: 1, votes: 14,
    title: "Ma pire note m’a appris à demander de l’aide",
    excerpt: "J’ai caché une copie pendant deux semaines. Le jour où je l’ai sortie de mon sac, tout est devenu plus simple.",
    content: `J’ai eu 4 sur 20 en mathématiques. Je me souviens du bruit de la feuille quand je l’ai pliée en quatre pour la glisser au fond de mon sac. Je me suis dit que si personne ne la voyait, elle n’existait pas.

Pendant deux semaines, j’ai menti. « Non, on n’a pas encore eu les notes. » Le plus fatigant, ce n’était pas la note. C’était de surveiller chaque phrase pour ne pas me trahir.

Un soir, j’ai posé la copie sur la table sans rien dire. Ma mère l’a lue, puis elle m’a demandé : « Qu’est-ce que tu n’as pas compris ? » Elle n’a pas crié. Elle a juste posé la bonne question, et je n’avais pas la réponse, parce que je ne me l’étais jamais posée.

Le lendemain, je suis allée voir mon professeur. Nous avons repris une seule notion, celle qui bloquait toutes les autres. Au contrôle suivant, j’ai eu 11. Ce n’est pas une histoire de génie, c’est une histoire de question posée à temps.

Si tu as une copie au fond de ton sac, sors-la. Elle pèse beaucoup plus lourd cachée que sur la table.`,
  },
  {
    slug: "exemple-equipe", theme: "exemple-theme-echec", category: "developpement-personnel", author: 1, daysAgo: 2, votes: 9,
    title: "Je n’ai pas été pris dans l’équipe, et après ?",
    excerpt: "J’avais tout misé sur une sélection. Mon nom n’était pas sur la liste. Voici ce que j’ai fait du temps libre.",
    content: `La liste était affichée sur la porte du gymnase. Je l’ai lue trois fois, de haut en bas puis de bas en haut. Mon nom n’y était pas.

J’ai d’abord cherché des coupables : l’entraîneur, le terrain, mes chaussures. Puis un ami m’a demandé ce que j’aimais dans ce sport. J’ai répondu : « Expliquer le jeu aux plus petits. » Je ne m’étais jamais entendu le dire.

Depuis, j’aide à encadrer les débutants le samedi matin. Je joue toujours, pour le plaisir, et je connais mieux le jeu qu’avant.

Je ne dirai pas que cet échec était une chance : sur le moment, il m’a fait mal. Mais il m’a obligé à me demander ce que je voulais vraiment, et ça, une réussite ne me l’avait jamais demandé.`,
  },
  {
    slug: "exemple-tableau-taches", theme: "exemple-theme-partage", category: "societe", author: 2, daysAgo: 5, votes: 17,
    title: "Le tableau sur le frigo qui a tout changé",
    excerpt: "Chez nous, « tout le monde aide » voulait surtout dire moi. Alors j’ai compté, et j’ai affiché le résultat.",
    content: `Quand je disais que je faisais plus que mes frères à la maison, on me répondait : « Mais non, tout le monde aide. » Alors, pendant une semaine, j’ai compté. La vaisselle, le balai, les courses, les devoirs du petit. Un trait à chaque tâche.

Le dimanche, j’avais vingt-trois traits. Mes deux frères en avaient cinq à eux deux. Je n’ai fait aucun discours : j’ai accroché la feuille sur le frigo.

Il y a eu un silence, puis des excuses un peu maladroites, puis une vraie discussion. Mon grand frère a avoué qu’il ne voyait même pas ce que je faisais. Je crois qu’il disait la vérité.

Maintenant, nous avons un tableau avec trois prénoms. Ce n’est pas parfait, et il faut parfois le rappeler. Mais plus personne ne dit « je t’aide » : on dit « c’est mon tour ».`,
  },
  {
    slug: "exemple-cuisine", theme: "exemple-theme-partage", category: "relations", author: 1, daysAgo: 6, votes: 11,
    title: "J’ai appris à cuisiner à 15 ans",
    excerpt: "Mon premier riz était brûlé. Mais ce soir-là, j’ai surtout découvert tout le travail que je ne voyais pas.",
    content: `Ma mère est rentrée malade un mardi soir. Par réflexe, j’ai demandé : « On mange quoi ? » Elle m’a regardé, et j’ai entendu ma propre question.

Alors je suis allé dans la cuisine. Le riz a brûlé, la sauce était trop salée, et j’ai utilisé toutes les casseroles de la maison. Il m’a fallu deux heures pour un repas qu’elle prépare en quarante minutes, après sa journée de travail.

Depuis, je cuisine deux soirs par semaine. Certains amis se sont moqués au début. Puis l’un d’eux m’a demandé la recette.

Savoir se nourrir, ce n’est pas une affaire de fille ou de garçon. C’est une affaire de faim.`,
  },
  {
    slug: "exemple-gourde", theme: "exemple-theme-planete", category: "societe", author: 0, daysAgo: 13, votes: 8,
    title: "Une gourde, une classe, et beaucoup moins de plastique",
    excerpt: "On était trente à acheter une bouteille par jour. Nous avons fait le calcul, puis nous avons changé une seule habitude.",
    content: `Tout est parti de la poubelle de la classe. Le vendredi, elle débordait de bouteilles vides. Quelqu’un a fait le calcul au tableau : trente élèves, une bouteille par jour, cinq jours. Cent cinquante bouteilles par semaine, pour une seule classe.

Nous n’avons pas fait de grande campagne. Nous avons simplement décidé d’apporter chacun une gourde pendant un mois, pour voir.

La première semaine, la moitié d’entre nous l’a oubliée. Ceux qui y pensaient prévenaient les autres la veille. Au bout d’un mois, la poubelle était presque vide, et la classe d’à côté nous a demandé comment on avait fait.

Je ne crois pas que ma gourde sauve la planète. Mais je sais maintenant qu’une habitude se change plus facilement à trente que seule.`,
  },
  {
    slug: "exemple-voix-tremble", theme: null, category: "developpement-personnel", author: 2, daysAgo: 3, votes: 12,
    title: "Ma voix tremble, et je parle quand même",
    excerpt: "J’ai longtemps attendu de ne plus avoir peur pour prendre la parole. J’attendais la mauvaise chose.",
    content: `Je connais toujours la réponse dix secondes trop tard. Enfin, c’est ce que je disais. La vérité, c’est que je la connaissais à temps, mais que j’avais peur du silence qui vient juste avant de parler.

Un jour, j’ai dû présenter un exposé. Ma feuille tremblait tellement que tout le monde l’entendait. J’ai dit : « Je suis stressée, je vais commencer doucement. » Personne n’a ri. Une fille au premier rang a hoché la tête.

Ce jour-là, j’ai compris que le courage n’arrive pas avant la parole. Il arrive pendant.

Ma voix tremble encore. Mais elle va maintenant jusqu’au bout de la phrase.`,
  },
];
