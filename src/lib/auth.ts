import "server-only";
import { cookies } from "next/headers";
import { createDashboardAuth } from "./auth-session";

const loopbackHosts = ["localhost", "127.0.0.1", "[::1]"];
const localCookieName = "iweti-dashboard-session";
const secureCookieName = `__Host-${localCookieName}`;
const loginWindowMs = 60_000;
const maxLoginAttempts = 10;

let loginWindowEnd = 0;
let loginAttempts = 0;

function dashboardOrigin() {
  const configured =
    process.env.DASHBOARD_ORIGIN || process.env.BETTER_AUTH_URL;
  const origin = configured && URL.parse(configured);
  if (
    !origin ||
    origin.origin !== configured?.replace(/\/$/, "") ||
    (origin.protocol !== "https:" &&
      (origin.protocol !== "http:" ||
        !loopbackHosts.includes(origin.hostname) ||
        process.env.VERCEL === "1"))
  ) {
    throw new Error("Configure DASHBOARD_ORIGIN com a origem do painel.");
  }
  return origin;
}

export function isDashboardOrigin(value: string | null) {
  const origin = dashboardOrigin();
  if (value === origin.origin) return true;
  if (process.env.NODE_ENV !== "development" || origin.protocol !== "http:") {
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
  const { DASHBOARD_EMAIL, DASHBOARD_PASSWORD, AUTH_SECRET } = process.env;
  return createDashboardAuth(
    DASHBOARD_EMAIL,
    DASHBOARD_PASSWORD,
    AUTH_SECRET,
    dashboardOrigin().origin,
  );
}

export async function sessionEmail() {
  const cookieStore = await cookies();
  if (!cookieStore.has(secureCookieName) && !cookieStore.has(localCookieName)) {
    return null;
  }
  const token = cookieStore.get(sessionCookie().name)?.value;
  if (!token) return null;
  return dashboardAuth()?.sessionEmail(token) ?? null;
}
