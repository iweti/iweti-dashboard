import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  getBlogPost,
  isBlogSchemaMissing,
  publicationStatus,
  publicArticleUrl,
} from "@/lib/blog";
import { requireDashboardSession } from "@/lib/dashboard-session";
import { ArticleEditor } from "../article-editor";

export const metadata: Metadata = { title: "Editar artigo" };

const feedback: Record<string, string> = {
  salvo: "Rascunho salvo.",
  gerando: "Geração do site solicitada.",
  pendente:
    "Alteração salva. A geração do site precisa ser solicitada novamente.",
};

export default async function ArticlePage({
  params,
  searchParams,
}: PageProps<"/dashboard/blog/[slug]">) {
  await requireDashboardSession();
  const { slug } = await params;
  const post = await getBlogPost(slug).catch((error: unknown) => {
    if (!isBlogSchemaMissing(error)) throw error;
    return undefined;
  });
  if (!post) notFound();

  const { resultado } = await searchParams;
  const message =
    typeof resultado === "string" && Object.hasOwn(feedback, resultado)
      ? feedback[resultado]
      : null;
  const site = post.publicationAt
    ? await publicationStatus(slug, post.revision)
    : null;
  const articleUrl = publicArticleUrl(slug);

  return (
    <>
      <Link className="editor-back" href="/dashboard/blog">
        Voltar ao blog
      </Link>
      <h1>Editar artigo</h1>
      {message && <p role="status">{message}</p>}
      {site === "pending" && (
        <p className="description">
          O site ainda não reflete a última alteração.{" "}
          <a href={`/dashboard/blog/${slug}`}>Verificar novamente</a>
        </p>
      )}
      {site === "unknown" && (
        <p className="description">
          A publicação no site ainda não pôde ser verificada.{" "}
          <a href={`/dashboard/blog/${slug}`}>Verificar novamente</a>
        </p>
      )}
      {site === "current" && (
        <p className="description">
          {post.published
            ? "Artigo disponível no site."
            : "Artigo retirado do site."}{" "}
          {post.published && articleUrl && (
            <a href={articleUrl}>Abrir artigo</a>
          )}
        </p>
      )}
      {post.published && site === "current" && (
        <Link
          className="editor-back editor-inline"
          href={`/dashboard/newsletter/nova?artigo=${slug}`}
        >
          Criar edição a partir do artigo
        </Link>
      )}
      <ArticleEditor
        key={post.version}
        initial={post.draft}
        slug={slug}
        version={post.version}
        published={Boolean(post.published)}
        showRebuild={site === "pending" || site === "unknown"}
      />
    </>
  );
}
