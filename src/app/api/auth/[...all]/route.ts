import { getAuth } from "@/lib/auth";

export async function POST(request: Request) {
  const path = new URL(request.url).pathname;
  const headers = new Headers({ "Cache-Control": "no-store" });

  if (path !== "/api/auth/sign-in/email" && path !== "/api/auth/sign-out") {
    return new Response(null, { status: 404, headers });
  }

  try {
    const response = await getAuth().handler(request);
    for (const cookie of response.headers.getSetCookie()) {
      headers.append("Set-Cookie", cookie);
    }
    const retryAfter = response.headers.get("Retry-After");
    if (retryAfter) headers.set("Retry-After", retryAfter);

    // The browser stores the session cookie without receiving a token in JSON.
    return new Response(null, { status: response.status, headers });
  } catch (error) {
    console.error(
      "Falha no serviço de autenticação",
      error instanceof Error ? error.name : "Error",
    );
    return new Response(null, { status: 503, headers });
  }
}
