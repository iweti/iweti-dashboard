import type { Metadata } from "next";
import Link from "next/link";
import { requireDashboardSession } from "@/lib/dashboard-session";
import {
  editorialApi,
  editorialErrorMessage,
  type ContactSummary,
} from "@/lib/editorial-api";
import { communicationDate, pageNumber, Pagination } from "../editorial-ui";

export const metadata: Metadata = { title: "Mensagens de contato" };

const filters = [
  { value: "", label: "Todas" },
  { value: "nao-lidas", label: "Não lidas" },
  { value: "lidas", label: "Lidas" },
];

export default async function ContactsPage({
  searchParams,
}: PageProps<"/dashboard/contato">) {
  await requireDashboardSession();
  const { estado, pagina } = await searchParams;
  const filter = filters.find(({ value }) => value === estado)?.value ?? "";
  const page = pageNumber(pagina);
  const path = "/dashboard/contato";
  const query = new URLSearchParams({ estado: filter, pagina: String(page) });

  const result = await editorialApi<{
    mensagens: ContactSummary[];
    mais: boolean;
  }>(`contatos?${query}`).catch((error: unknown) => ({
    error: editorialErrorMessage(error),
  }));

  return (
    <>
      <h1>Mensagens de contato</h1>
      <nav aria-label="Filtrar mensagens" className="editor-filters">
        {filters.map(({ value, label }) => (
          <Link
            key={label}
            href={{ pathname: path, query: value ? { estado: value } : {} }}
            aria-current={filter === value ? "page" : undefined}
          >
            {label}
          </Link>
        ))}
      </nav>
      {"error" in result ? (
        <p role="alert" className="form-error">
          {result.error}
        </p>
      ) : (
        <>
          {result.mensagens.length === 0 ? (
            <p className="description">Nenhuma mensagem nesta página.</p>
          ) : (
            <ul className="editor-list">
              {result.mensagens.map(
                ({ id, nome, email, assunto, recebido_em, lido_em }) => (
                  <li key={id}>
                    <Link
                      href={{
                        pathname: `${path}/${id}`,
                        query: { estado: filter, pagina: page },
                      }}
                    >
                      <strong>{assunto}</strong>
                      <span>
                        {nome} · {email}
                      </span>
                      <span>
                        {communicationDate(recebido_em)} ·{" "}
                        {lido_em ? "Lida" : "Não lida"}
                      </span>
                    </Link>
                  </li>
                ),
              )}
            </ul>
          )}
          <Pagination
            path={path}
            page={page}
            hasMore={result.mais}
            query={filter ? { estado: filter } : undefined}
          />
        </>
      )}
    </>
  );
}
