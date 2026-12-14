// Numéro de page lu dans l'adresse, ramené entre 1 et la dernière page.
export function paginate(param: string | undefined, total: number, size: number) {
  const pages = Math.max(1, Math.ceil(total / size));
  const page = Math.min(pages, Math.max(1, Number.parseInt(param ?? "1", 10) || 1));
  return { page, pages, skip: (page - 1) * size, take: size };
}
