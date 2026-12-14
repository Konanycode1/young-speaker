import Link from "next/link";

export function Pagination({ page, pages, total, href, label = "Pages d’articles" }: { page: number; pages: number; total: number; href: (page: number) => string; label?: string }) {
  if (pages <= 1) return null;
  return <nav className="pagination" aria-label={label}>
    {page > 1 ? <Link className="button small outline" href={href(page - 1)}>← Précédent</Link> : <span />}
    <span>Page {page} sur {pages} · {total} articles</span>
    {page < pages ? <Link className="button small outline" href={href(page + 1)}>Suivant →</Link> : <span />}
  </nav>;
}
