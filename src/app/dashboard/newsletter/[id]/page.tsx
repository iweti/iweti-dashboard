import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireDashboardSession } from "@/lib/dashboard-session";
import {
  deliveryLabels,
  EditorialApiError,
  editorialApi,
  editorialErrorMessage,
  type Campaign,
} from "@/lib/editorial-api";
import { uuidPattern } from "@/lib/inputs";
import { communicationDate } from "../../editorial-ui";
import { CampaignEditor } from "../campaign-editor";

export const metadata: Metadata = { title: "Edição da newsletter" };

export default async function CampaignPage({
  params,
  searchParams,
}: PageProps<"/dashboard/newsletter/[id]">) {
  const sender = await requireDashboardSession();
  const { id } = await params;
  if (!uuidPattern.test(id)) notFound();
  const result = await editorialApi<Campaign>(`campanhas/${id}`).catch(
    (error: unknown) => {
      if (error instanceof EditorialApiError && error.status === 404)
        notFound();
      return { error: editorialErrorMessage(error) };
    },
  );
  const { resultado } = await searchParams;

  return (
    <>
      <Link className="editor-back" href="/dashboard/newsletter">
        Voltar à newsletter
      </Link>
      <h1>Edição da newsletter</h1>
      {"error" in result ? (
        <p role="alert" className="form-error">
          {result.error}
        </p>
      ) : result.solicitada_em ? (
        <section aria-label="Resultado do disparo" className="editor-card">
          <h2 className="editor-message">{result.assunto}</h2>
          <p className="editor-meta">
            Disparo solicitado em {communicationDate(result.solicitada_em)} por{" "}
            {result.enviada_por}.
          </p>
          <p className="editor-message">{result.corpo}</p>
          <dl className="editor-counts">
            {Object.entries(deliveryLabels).map(([status, label]) => (
              <div key={status}>
                <dt>{label}</dt>
                <dd>
                  {result.entregas[status as keyof typeof deliveryLabels] ?? 0}
                </dd>
              </div>
            ))}
          </dl>
          <a href={`/dashboard/newsletter/${id}`}>Atualizar resultado</a>
        </section>
      ) : (
        <>
          {resultado === "salvo" && <p role="status">Edição salva.</p>}
          <CampaignEditor
            key={result.versao}
            id={id}
            sender={sender}
            version={result.versao}
            initialSubject={result.assunto}
            initialBody={result.corpo}
            subscribers={result.inscritos}
          />
        </>
      )}
    </>
  );
}
