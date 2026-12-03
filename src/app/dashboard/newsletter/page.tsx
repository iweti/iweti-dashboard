import type { Metadata } from "next";
import Link from "next/link";
import { requireDashboardSession } from "@/lib/dashboard-session";
import {
  editorialApi,
  editorialErrorMessage,
  type CampaignSummary,
} from "@/lib/editorial-api";
import { communicationDate, pageNumber, Pagination } from "../editorial-ui";

export const metadata: Metadata = { title: "Newsletter" };

export default async function NewsletterPage({
  searchParams,
}: PageProps<"/dashboard/newsletter">) {
  await requireDashboardSession();
  const page = pageNumber((await searchParams).pagina);
  const result = await editorialApi<{
    campanhas: CampaignSummary[];
    mais: boolean;
  }>(`campanhas?pagina=${page}`).catch((error: unknown) => ({
    error: editorialErrorMessage(error),
  }));

  return (
    <>
      <div className="editor-heading">
        <h1>Newsletter</h1>
        <Link className="editor-button" href="/dashboard/newsletter/nova">
          Nova edição
        </Link>
      </div>
      {"error" in result ? (
        <p role="alert" className="form-error">
          {result.error}
        </p>
      ) : (
        <>
          {result.campanhas.length === 0 ? (
            <p className="description">Nenhuma edição cadastrada.</p>
          ) : (
            <ul className="editor-list">
              {result.campanhas.map(
                ({ id, assunto, criada_em, solicitada_em }) => (
                  <li key={id}>
                    <Link href={`/dashboard/newsletter/${id}`}>
                      <strong>{assunto}</strong>
                      <span>
                        {solicitada_em
                          ? `Envio solicitado em ${communicationDate(solicitada_em)}`
                          : `Rascunho · ${communicationDate(criada_em)}`}
                      </span>
                    </Link>
                  </li>
                ),
              )}
            </ul>
          )}
          <Pagination
            path="/dashboard/newsletter"
            page={page}
            hasMore={result.mais}
          />
        </>
      )}
    </>
  );
}
