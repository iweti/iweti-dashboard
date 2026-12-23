import { getSecret } from "astro:env/server";
import type { AstroCookies } from "astro";
import { createDashboardAuth } from "./auth-session";
import { normalizeEmail, validPassword } from "./credentials";

const loopbackHosts = ["localhost", "127.0.0.1", "[::1]"];
const localCookieName = "iweti-dashboard-session";
const secureCookieName = `__Host-${localCookieName}`;
const loginWindowMs = 60_000;
const maxLoginAttempts = 10;

let loginWindowEnd = 0;
let loginAttempts = 0;

export class DashboardConfigurationError extends Error {
  constructor(
    readonly variable:
      | "DASHBOARD_ORIGIN"
      | "DASHBOARD_EMAIL"
      | "DASHBOARD_PASSWORD"
      | "AUTH_SECRET",
  ) {
    super(`Configuração inválida de ${variable}.`);
  }
}

function dashboardOrigin() {
  const configured =
    getSecret("DASHBOARD_ORIGIN") || getSecret("BETTER_AUTH_URL");
  const origin = configured && URL.parse(configured);
  if (
    !origin ||
    origin.origin !== configured?.replace(/\/$/, "") ||
    (origin.protocol !== "https:" &&
      (origin.protocol !== "http:" ||
        !loopbackHosts.includes(origin.hostname) ||
        process.env.VERCEL === "1"))
  ) {
    throw new DashboardConfigurationError("DASHBOARD_ORIGIN");
  }
  return origin;
}

export function isDashboardOrigin(value: string | null) {
  const origin = dashboardOrigin();
  if (value === origin.origin) return true;
  if (!import.meta.env.DEV || origin.protocol !== "http:") {
    return false;
  }
  return loopbackHosts.some(
    (host) => value === `http://${host}${origin.port ? `:${origin.port}` : ""}`,
  );
}

export function sessionCookie() {
  const secure = dashboardOrigin().protocol === "https:";
  return {
    name: secure ? secureCookieName : localCookieName,
    path: "/",
    httpOnly: true,
    sameSite: "lax" as const,
    secure,
  };
}

export function allowLogin() {
  const now = Date.now();
  if (now >= loginWindowEnd) {
    loginWindowEnd = now + loginWindowMs;
    loginAttempts = 0;
  }
  if (loginAttempts >= maxLoginAttempts) return false;
  loginAttempts++;
  return true;
}

export function dashboardAuth() {
  const email = getSecret("DASHBOARD_EMAIL");
  const password = getSecret("DASHBOARD_PASSWORD");
  const secret = getSecret("AUTH_SECRET");
  const auth = createDashboardAuth(
    email,
    password,
    secret,
    dashboardOrigin().origin,
  );
  if (auth) return auth;
  if (!normalizeEmail(email))
    throw new DashboardConfigurationError("DASHBOARD_EMAIL");
  if (!validPassword(password))
    throw new DashboardConfigurationError("DASHBOARD_PASSWORD");
  throw new DashboardConfigurationError("AUTH_SECRET");
}

export function sessionEmail(cookieStore: AstroCookies) {
  if (!cookieStore.has(secureCookieName) && !cookieStore.has(localCookieName)) {
    return null;
  }
  try {
    const token = cookieStore.get(sessionCookie().name)?.value;
    return token ? dashboardAuth().sessionEmail(token) : null;
  } catch (error) {
    if (error instanceof DashboardConfigurationError) return null;
    throw error;
  }
}
