import "server-only";
import { micromark } from "micromark";
import { database } from "./database";
import { httpUrl } from "./inputs";

export const categories = ["Guia", "Atualidade"] as const;

export type Article = {
  title: string;
  description: string;
  author: string;
  category: (typeof categories)[number];
  date: string;
  body: string;
};

export type BlogPost = {
  slug: string;
  draft: Article;
  version: string;
  published: Article | null;
  revision: string | null;
  publicationAt: Date | null;
};

export function isBlogSchemaMissing(error: unknown) {
  return error instanceof Error && "code" in error && error.code === "42P01";
}

export async function listBlogPosts() {
  const result = await database().query<{
    slug: string;
    title: string;
    updatedAt: Date;
    published: boolean;
    changed: boolean;
  }>(
    `SELECT slug, draft->>'title' AS title, updated_at AS "updatedAt",
       published IS NOT NULL AS published, draft IS DISTINCT FROM published AS changed
     FROM public.dashboard_blog_posts ORDER BY updated_at DESC, slug`,
  );
  return result.rows;
}

export async function getBlogPost(slug: string) {
  const result = await database().query<BlogPost>(
    `SELECT slug, draft, version, published, published_version AS revision, publication_at AS "publicationAt" FROM public.dashboard_blog_posts WHERE slug = $1`,
    [slug],
  );
  return result.rows[0];
}

export async function getPublicBlog() {
  const result = await database().query<{
    slug: string;
    published: Article;
    revision: string;
  }>(
    `SELECT slug, published, published_version AS revision
     FROM public.dashboard_blog_posts WHERE published IS NOT NULL
     ORDER BY published->>'date' DESC, slug`,
  );
  return result.rows.map(
    ({ slug, published: { body, ...data }, revision }) => ({
      slug,
      ...data,
      html: micromark(body),
      revision,
    }),
  );
}

export function publicArticleUrl(slug: string) {
  const site = httpUrl(process.env.BLOG_SITE_URL || "https://iweti.com");
  return site && new URL(`/blog/${slug}`, site).href;
}

export async function publicationStatus(slug: string, revision: string | null) {
  const site = httpUrl(process.env.BLOG_SITE_URL || "https://iweti.com");
  if (!site) return "unknown";
  const url = new URL("/blog/publicacao.json", site);
  try {
    const response = await fetch(url, {
      cache: "no-store",
      signal: AbortSignal.timeout(4000),
      redirect: "error",
    });
    if (!response.ok) return "unknown";
    const versions: unknown = await response.json();
    if (!versions || typeof versions !== "object" || Array.isArray(versions))
      return "unknown";
    const actual = Object.hasOwn(versions, slug)
      ? (versions as Record<string, unknown>)[slug]
      : null;
    return actual === revision ? "current" : "pending";
  } catch {
    return "unknown";
  }
}

export async function requestBlogBuild() {
  const hook = httpUrl(process.env.BLOG_DEPLOY_HOOK_URL);
  if (!hook) return false;
  try {
    const response = await fetch(hook, {
      method: "POST",
      redirect: "error",
      signal: AbortSignal.timeout(5000),
    });
    return response.ok;
  } catch {
    return false;
  }
}
