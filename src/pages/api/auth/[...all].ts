import type { APIRoute } from "astro";
import {
  allowLogin,
  dashboardAuth,
  DashboardConfigurationError,
  isDashboardOrigin,
  sessionCookie,
} from "@/lib/auth";
import { readLoginRequest } from "@/lib/login-request";

const errorMessages = {
  ORIGIN_MISMATCH:
    "Este endereço não está autorizado para entrar no Nexus. Abra o endereço oficial do painel.",
  AUTH_CONFIGURATION:
    "O login do Nexus está com a configuração incompleta ou inválida. Avise quem administra o painel.",
  AUTH_UNAVAILABLE: "O serviço de login está indisponível. Tente novamente.",
  INVALID_REQUEST:
    "O formulário de login não foi recebido corretamente. Recarregue a página e tente novamente.",
  INVALID_EMAIL: "Digite um endereço de e-mail válido.",
  INVALID_PASSWORD_LENGTH: "A senha precisa ter de 8 a 128 caracteres.",
  INVALID_CREDENTIALS:
    "E-mail ou senha inválidos. Confira os dados e tente novamente.",
  REQUEST_TOO_LARGE: "Os dados de login excederam o tamanho permitido.",
  UNSUPPORTED_CONTENT_TYPE:
    "O formato dos dados de login é inválido. Recarregue a página e tente novamente.",
  RATE_LIMIT: "Muitas tentativas. Aguarde um minuto e tente novamente.",
};

function authError(status: number, code: keyof typeof errorMessages) {
  return Response.json(
    { code, message: errorMessages[code] },
    {
      status,
      headers: { "Cache-Control": "no-store" },
    },
  );
}

function emptyResponse(status: number) {
  return new Response(null, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

export const POST: APIRoute = async ({ request, cookies, url }) => {
  const path = url.pathname.replace(/\/$/, "");
  if (path !== "/api/auth/sign-in/email" && path !== "/api/auth/sign-out") {
    return emptyResponse(404);
  }

  try {
    if (!isDashboardOrigin(request.headers.get("origin"))) {
      return authError(403, "ORIGIN_MISMATCH");
    }
    const { name, ...cookie } = sessionCookie();
    if (path === "/api/auth/sign-out") {
      cookies.set(name, "", { ...cookie, maxAge: 0 });
      return emptyResponse(204);
    }

    const auth = dashboardAuth();

    if (!allowLogin()) {
      const response = authError(429, "RATE_LIMIT");
      response.headers.set("Retry-After", "60");
      return response;
    }

    const login = await readLoginRequest(request);
    if ("status" in login) return authError(login.status, login.code);

    const token = auth.startSession(login.email, login.password);
    if (!token) return authError(401, "INVALID_CREDENTIALS");

    cookies.set(name, token, cookie);
    return emptyResponse(200);
  } catch (error) {
    if (error instanceof DashboardConfigurationError) {
      console.error("Configuração inválida do login do Nexus", error.variable);
      return authError(503, "AUTH_CONFIGURATION");
    }
    console.error(
      "Falha no serviço de autenticação",
      error instanceof Error ? error.name : "Error",
    );
    return authError(503, "AUTH_UNAVAILABLE");
  }
};

export const OPTIONS: APIRoute = () => {
  const response = emptyResponse(204);
  response.headers.set("Allow", "OPTIONS, POST");
  return response;
};

export const ALL: APIRoute = () => emptyResponse(405);
