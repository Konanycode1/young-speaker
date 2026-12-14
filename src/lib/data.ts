export type Article = {
  slug: string; title: string; excerpt: string; category: string; author: string;
  initials: string; color: string; votes: number; views: number; readTime: number;
  date: string; featured?: boolean; sensitive?: string; content: string[];
};
