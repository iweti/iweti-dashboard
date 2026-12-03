import type { Metadata } from "next";
import Link from "next/link";
import { requireDashboardSession } from "@/lib/dashboard-session";
import { ArticleEditor } from "../article-editor";

export const metadata: Metadata = { title: "Novo artigo" };

export default async function NewArticlePage() {
  await requireDashboardSession();
  const date = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
    dateStyle: "short",
  }).format(new Date());

  return (
    <>
      <Link className="editor-back" href="/dashboard/blog">
        Voltar ao blog
      </Link>
      <h1>Novo artigo</h1>
      <ArticleEditor
        initial={{
          title: "",
          description: "",
          author: "IWETI",
          category: "Guia",
          date,
          body: "",
        }}
      />
    </>
  );
}
