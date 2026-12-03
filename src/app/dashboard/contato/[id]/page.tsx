import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireDashboardSession } from "@/lib/dashboard-session";
import {
  EditorialApiError,
  editorialApi,
  editorialErrorMessage,
  type Contact,
} from "@/lib/editorial-api";
import { uuidPattern } from "@/lib/inputs";
import { communicationDate, pageNumber } from "../../editorial-ui";
import { ReadStatus } from "../read-status";

export const metadata: Metadata = { title: "Mensagem de contato" };

export default async function ContactPage({
  params,
  searchParams,
}: PageProps<"/dashboard/contato/[id]">) {
  await requireDashboardSession();
  const { id } = await params;
  if (!uuidPattern.test(id)) notFound();
  const { estado, pagina } = await searchParams;
  const back = {
    pathname: "/dashboard/contato",
    query: {
      estado: typeof estado === "string" ? estado : "",
      pagina: pageNumber(pagina),
    },
  };
  const result = await editorialApi<Contact>(`contatos/${id}`).catch(
    (error: unknown) => {
      if (error instanceof EditorialApiError && error.status === 404)
        notFound();
      return { error: editorialErrorMessage(error) };
    },
  );

  return (
    <>
      <Link href={back} className="editor-back">
        Voltar às mensagens
      </Link>
      {"error" in result ? (
        <p role="alert" className="form-error">
          {result.error}
        </p>
      ) : (
        <>
          <h1 className="editor-message">{result.assunto}</h1>
          <div className="editor-card">
            <p>
              <strong>{result.nome}</strong> ·{" "}
              <a href={`mailto:${encodeURIComponent(result.email)}`}>
                {result.email}
              </a>
            </p>
            <p className="editor-meta">
              {communicationDate(result.recebido_em)} ·{" "}
              {result.lido_em ? "Lida" : "Não lida"}
            </p>
            <p className="editor-message">{result.mensagem}</p>
          </div>
          <ReadStatus id={id} read={Boolean(result.lido_em)} />
        </>
      )}
    </>
  );
}
