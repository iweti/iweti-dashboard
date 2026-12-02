import { getAuth } from "@/lib/auth";

export async function POST(request: Request) {
  const path = new URL(request.url).pathname;
  const headers = new Headers({ "Cache-Control": "no-store" });

  if (path !== "/api/auth/sign-in/email" && path !== "/api/auth/sign-out") {
    return new Response(null, { status: 404, headers });
  }

  try {
    return await getAuth().handler(request);
  } catch (error) {
    console.error(
      "Falha no serviço de autenticação",
      error instanceof Error ? error.name : "Error",
    );
    return new Response(null, { status: 503, headers });
  }
}
