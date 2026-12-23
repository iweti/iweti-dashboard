import type { APIRoute } from "astro";
import { getPublicBlog, isBlogSchemaMissing } from "@/lib/blog";

export const GET: APIRoute = async () => {
  const headers = { "Cache-Control": "no-store" };
  try {
    return Response.json(await getPublicBlog(), { headers });
  } catch (error) {
    if (!isBlogSchemaMissing(error)) throw error;
    return Response.json(
      { error: "Blog indisponível." },
      { headers, status: 503 },
    );
  }
};

export const OPTIONS: APIRoute = () =>
  new Response(null, { status: 204, headers: { Allow: "GET, HEAD, OPTIONS" } });

export const ALL: APIRoute = () => new Response(null, { status: 405 });
