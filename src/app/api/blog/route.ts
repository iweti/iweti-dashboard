import { getPublicBlog, isBlogSchemaMissing } from "@/lib/blog";

export async function GET() {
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
}
