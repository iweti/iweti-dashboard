import type { Metadata } from "next";
import Link from "next/link";
import { isBlogSchemaMissing, listBlogPosts } from "@/lib/blog";
import { requireDashboardSession } from "@/lib/dashboard-session";

export const metadata: Metadata = { title: "Blog" };

export default async function BlogPage() {
  await requireDashboardSession();
  const posts = await listBlogPosts().catch((error: unknown) => {
    if (!isBlogSchemaMissing(error)) throw error;
    return null;
  });
  if (!posts) {
    return (
      <>
        <h1>Blog</h1>
        <p className="description">
          A configuração do banco do blog está pendente.
        </p>
      </>
    );
  }

  return (
    <>
      <div className="editor-heading">
        <h1>Blog</h1>
        <Link className="editor-button" href="/dashboard/blog/novo">
          Novo artigo
        </Link>
      </div>
      {posts.length === 0 ? (
        <p className="description">Nenhum artigo cadastrado.</p>
      ) : (
        <ul className="editor-list">
          {posts.map(({ slug, title, published, changed }) => (
            <li key={slug}>
              <Link href={`/dashboard/blog/${slug}`}>
                <strong>{title}</strong>
                <span>
                  {published
                    ? changed
                      ? "Publicado · alterações no rascunho"
                      : "Publicado"
                    : "Rascunho"}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
