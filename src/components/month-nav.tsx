import Link from "next/link";
import type { Month } from "@/lib/month";

export function MonthNav({ path, month }: { path: string; month: Month }) {
  return <nav className="month-nav" aria-label="Choisir le mois">
    <Link className="button small outline" href={`${path}?mois=${month.previous}`}>← Mois précédent</Link>
    <b>{month.label}</b>
    {month.next && <Link className="button small outline" href={`${path}?mois=${month.next}`}>Mois suivant →</Link>}
  </nav>;
}
