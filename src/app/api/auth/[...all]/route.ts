import { type NextRequest, NextResponse } from "next/server";
import {
  allowLogin,
  endSession,
  isDashboardOrigin,
  sessionCookie,
  startSession,
} from "@/lib/auth";
import { readLoginRequest } from "@/lib/login-request";

function emptyResponse(status: number) {
  return new NextResponse(null, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

export async function POST(request: NextRequest) {
  const path = request.nextUrl.pathname;
  if (path !== "/api/auth/sign-in/email" && path !== "/api/auth/sign-out") {
    return emptyResponse(404);
  }

  try {
    if (!isDashboardOrigin(request.headers.get("origin"))) {
      return emptyResponse(403);
    }
    const cookie = sessionCookie();
    if (path === "/api/auth/sign-out") {
      await endSession(request.cookies.get(cookie.name)?.value);
      const response = emptyResponse(204);
      response.cookies.set({ ...cookie, value: "", maxAge: 0 });
      return response;
    }

    if (!(await allowLogin(request.headers))) {
      const response = emptyResponse(429);
      response.headers.set("Retry-After", "60");
      return response;
    }

    const login = await readLoginRequest(request);
    if ("status" in login) return emptyResponse(login.status);

    const token = await startSession(login.email, login.password);
    if (!token) return emptyResponse(401);

    const response = emptyResponse(200);
    response.cookies.set({ ...cookie, value: token });
    return response;
  } catch (error) {
    console.error(
      "Falha no serviço de autenticação",
      error instanceof Error ? error.name : "Error",
    );
    return emptyResponse(503);
  }
}
