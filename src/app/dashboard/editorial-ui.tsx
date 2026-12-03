import Link from "next/link";

const date = new Intl.DateTimeFormat("pt-BR", {
  dateStyle: "short",
  timeStyle: "short",
  timeZone: "America/Sao_Paulo",
});

export function communicationDate(value: string) {
  return date.format(new Date(value));
}

export function pageNumber(value: string | string[] | undefined) {
  const number = Number(value);
  return Number.isInteger(number) && number > 0 && number <= 1_000_000
    ? number
    : 1;
}

export function Pagination({
  path,
  page,
  hasMore,
  query,
}: {
  path: string;
  page: number;
  hasMore: boolean;
  query?: Record<string, string>;
}) {
  if (page === 1 && !hasMore) return null;

  return (
    <nav aria-label="Paginação" className="editor-filters">
      {page > 1 && (
        <Link href={{ pathname: path, query: { ...query, pagina: page - 1 } }}>
          Página anterior
        </Link>
      )}
      <span>Página {page}</span>
      {hasMore && (
        <Link href={{ pathname: path, query: { ...query, pagina: page + 1 } }}>
          Próxima página
        </Link>
      )}
    </nav>
  );
}
