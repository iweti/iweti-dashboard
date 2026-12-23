import { getSecret } from "astro:env/server";
import { micromark } from "micromark";
import { database } from "./database";
import { httpUrl, slugPattern, uuidPattern } from "./inputs";

export const categories = ["Guia", "Atualidade"] as const;

export const blogFilters = [
  { value: "ativos", label: "Ativos" },
  { value: "rascunhos", label: "Rascunhos" },
  { value: "publicados", label: "Publicados" },
  { value: "arquivados", label: "Arquivados" },
] as const;

type BlogFilter = (typeof blogFilters)[number]["value"];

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
  archivedAt: Date | null;
};

type BlogOverview = {
  drafts: number;
  published: number;
  archived: number;
  monthly: Array<{ month: string; count: number }>;
};

export function isBlogSchemaMissing(error: unknown) {
  return error instanceof Error && "code" in error && error.code === "42P01";
}

export async function listBlogPosts(
  filter: BlogFilter,
  search: string,
  page: number,
) {
  const pageSize = 20;
  const result = await database().query<{
    slug: string;
    title: string;
    category: Article["category"];
    updatedAt: Date;
    archived: boolean;
    published: boolean;
    changed: boolean;
  }>(
    `SELECT slug, draft->>'title' AS title, draft->>'category' AS category,
       updated_at AS "updatedAt", archived_at IS NOT NULL AS archived,
       published IS NOT NULL AS published, draft IS DISTINCT FROM published AS changed
     FROM public.nexus_blog_posts
     WHERE CASE $1::text
       WHEN 'arquivados' THEN archived_at IS NOT NULL
       WHEN 'rascunhos' THEN archived_at IS NULL AND published IS NULL
       WHEN 'publicados' THEN archived_at IS NULL AND published IS NOT NULL
       ELSE archived_at IS NULL
     END
     AND ($2 = '' OR strpos(lower(draft->>'title'), lower($2)) > 0
       OR strpos(slug, lower($2)) > 0)
     ORDER BY updated_at DESC, slug
     LIMIT $3 OFFSET $4`,
    [filter, search, pageSize + 1, (page - 1) * pageSize],
  );
  return {
    posts: result.rows.slice(0, pageSize),
    hasMore: result.rows.length > pageSize,
  };
}

export async function getBlogPost(slug: string) {
  const result = await database().query<BlogPost>(
    `SELECT slug, draft, version, published, published_version AS revision,
       publication_at AS "publicationAt", archived_at AS "archivedAt"
     FROM public.nexus_blog_posts WHERE slug = $1`,
    [slug],
  );
  return result.rows[0];
}

export async function getBlogOverview() {
  const result = await database().query<BlogOverview>(
    `WITH calendar AS (
       SELECT to_char(month, 'YYYY-MM') AS month
       FROM generate_series(
         date_trunc('month', now() AT TIME ZONE 'America/Sao_Paulo') - interval '5 months',
         date_trunc('month', now() AT TIME ZONE 'America/Sao_Paulo'),
         interval '1 month'
       ) AS month
     ), monthly_totals AS (
       SELECT left(published->>'date', 7) AS month, count(*)::int AS count
       FROM public.nexus_blog_posts
       WHERE archived_at IS NULL AND published IS NOT NULL
       GROUP BY 1
     )
     SELECT count(*) FILTER (WHERE archived_at IS NULL AND published IS NULL)::int AS drafts,
       count(*) FILTER (WHERE archived_at IS NULL AND published IS NOT NULL)::int AS published,
       count(*) FILTER (WHERE archived_at IS NOT NULL)::int AS archived,
       (SELECT json_agg(
          json_build_object('month', calendar.month, 'count', coalesce(monthly_totals.count, 0))
          ORDER BY calendar.month
        )
        FROM calendar LEFT JOIN monthly_totals USING (month)) AS monthly
     FROM public.nexus_blog_posts`,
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
     FROM public.nexus_blog_posts WHERE archived_at IS NULL AND published IS NOT NULL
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
  const site = httpUrl(getSecret("BLOG_SITE_URL") || "https://iweti.com");
  return site && new URL(`/blog/${slug}`, site).href;
}

export async function publicationStatus(slug: string, revision: string | null) {
  const site = httpUrl(getSecret("BLOG_SITE_URL") || "https://iweti.com");
  if (!site) return "unknown";
  const url = new URL("/blog/publicacao.json", site);
  const automationSecret = getSecret("BLOG_SITE_AUTOMATION_SECRET");
  try {
    const response = await fetch(url, {
      cache: "no-store",
      signal: AbortSignal.timeout(4000),
      redirect: "error",
      headers: automationSecret
        ? { "x-vercel-protection-bypass": automationSecret }
        : undefined,
    });
    if (!response.ok) return "unknown";
    const versions: unknown = await response.json();
    if (!versions || typeof versions !== "object" || Array.isArray(versions))
      return "unknown";
    if (
      Object.entries(versions).some(
        ([key, value]) =>
          !slugPattern.test(key) ||
          typeof value !== "string" ||
          (value !== "arquivo" && !uuidPattern.test(value)),
      )
    )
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
  const hook = httpUrl(getSecret("BLOG_DEPLOY_HOOK_URL"));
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
