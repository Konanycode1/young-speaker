// Mois calendaire en UTC (l'heure d'Abidjan), écrit « 2026-12 » dans les adresses.
export type Month = { key: string; label: string; start: Date; end: Date; previous: string; next: string | null };

const keyOf = (date: Date) => date.toISOString().slice(0, 7);

// Valeur absente, invalide ou future : le mois en cours.
export function parseMonth(value?: string): Month {
  const current = keyOf(new Date());
  const key = value && /^20\d{2}-(0[1-9]|1[0-2])$/.test(value) && value <= current ? value : current;
  const [year, month] = key.split("-").map(Number);
  const start = new Date(Date.UTC(year, month - 1, 1));
  const end = new Date(Date.UTC(year, month, 1));
  return {
    key,
    label: new Intl.DateTimeFormat("fr-FR", { month: "long", year: "numeric", timeZone: "UTC" }).format(start),
    start,
    end,
    previous: keyOf(new Date(Date.UTC(year, month - 2, 1))),
    next: key === current ? null : keyOf(end),
  };
}
