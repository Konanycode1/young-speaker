// Référentiel ODD (Objectifs de développement durable) utilisés par Young
// Speaker. Couleurs officielles des Nations Unies. Icônes : équivalents
// Lucide le plus proches, en attendant les pictogrammes officiels (soumis à
// licence, à fournir séparément) — voir BADGE_ICONS pour le même principe.
export const ODD_SEED = [
  { number: 3, nameSimple: "Bonne santé et bien-être", color: "#4C9F38", icon: "HeartPulse", description: "Les thèmes sur la santé mentale et la santé sexuelle et reproductive." },
  { number: 4, nameSimple: "Éducation de qualité", color: "#C5192D", icon: "GraduationCap", description: "Les formations en prise de parole, l’argumentation, l’esprit critique et l’expression écrite." },
  { number: 5, nameSimple: "Égalité entre les sexes", color: "#FF3A21", icon: "Scale", description: "Les thèmes sur les violences basées sur le genre (VBG), et la place égale des filles et des garçons dans les espaces d’expression et de leadership." },
  { number: 10, nameSimple: "Inégalités réduites", color: "#DD1367", icon: "Users", description: "Un espace d’expression ouvert à chaque jeune, quelle que soit sa région, son origine ou sa situation. Les ambassadeurs VoiceUp sont présents dans toutes les régions de la Côte d’Ivoire." },
  { number: 13, nameSimple: "Lutte contre les changements climatiques", color: "#3F7E44", icon: "Leaf", description: "Les thèmes et challenges sur l’environnement." },
  { number: 16, nameSimple: "Paix, justice et institutions efficaces", color: "#00689D", icon: "Landmark", description: "La participation citoyenne des jeunes, le dialogue constructif et la transmission de leurs avis aux décideurs, par exemple avec le Baromètre jeunesse." },
  { number: 17, nameSimple: "Partenariats pour la réalisation des objectifs", color: "#19486A", icon: "Handshake", description: "Les partenariats de VoiceUp avec les écoles, les universités, les associations et les institutions." },
] as const;

export const oddNameShort = (number: number) => `ODD ${number}`;
