import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { isIP } from "node:net";
import { cookies } from "next/headers";
import { Pool } from "pg";
import { verifyPassword } from "./credentials";

let pool: Pool | undefined;
const sessionSeconds = 8 * 60 * 60;
const loopbackHosts = ["localhost", "127.0.0.1", "[::1]"];
const localCookieName = "iweti-dashboard-session";
const secureCookieName = `__Host-${localCookieName}`;
const sessionTokenPattern = /^[\w-]{43}$/;

function database() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("Configure DATABASE_URL.");
  return (pool ??= new Pool({
    connectionString,
    connectionTimeoutMillis: 5_000,
    max: 5,
  }));
}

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

function digest(value: string) {
  return createHash("sha256").update(value).digest("hex");
}

export async function allowLogin(headers: Headers) {
  const ip =
    process.env.VERCEL === "1" ? headers.get("x-vercel-forwarded-for") : null;
  const address = ip && isIP(ip) ? ip : "127.0.0.1";
  const prefix = isIP(address) === 6 ? 64 : 32;
  const db = database();
  await db.query(
    "DELETE FROM public.dashboard_login_limits WHERE expires_at <= now()",
  );
  const result = await db.query(
    `INSERT INTO public.dashboard_login_limits AS limits (client_key, attempts, expires_at)
     VALUES (
       encode(sha256(network(set_masklen($1::inet, $2))::text::bytea), 'hex'),
       1,
       now() + interval '1 minute'
     )
     ON CONFLICT (client_key) DO UPDATE SET
       attempts = CASE WHEN limits.expires_at <= now() THEN 1 ELSE limits.attempts + 1 END,
       expires_at = CASE WHEN limits.expires_at <= now() THEN EXCLUDED.expires_at ELSE limits.expires_at END
     WHERE limits.expires_at <= now() OR limits.attempts < 10`,
    [address, prefix],
  );
  return result.rowCount === 1;
}

export async function startSession(email: string, password: string) {
  const db = database();
  const { rows } = await db.query<{ password_hash: string }>(
    "SELECT password_hash FROM public.dashboard_users WHERE email = $1",
    [email],
  );
  const hash = rows[0]?.password_hash;
  if (!(await verifyPassword(password, hash))) return null;

  const token = randomBytes(32).toString("base64url");
  await db.query(
    "DELETE FROM public.dashboard_sessions WHERE expires_at <= now()",
  );
  const result = await db.query(
    `INSERT INTO public.dashboard_sessions (token_hash, email, expires_at)
     SELECT $1, email, now() + make_interval(secs => $4)
     FROM public.dashboard_users WHERE email = $2 AND password_hash = $3`,
    [digest(token), email, hash, sessionSeconds],
  );
  return result.rowCount === 1 ? token : null;
}

export async function sessionEmail() {
  const cookieStore = await cookies();
  if (!cookieStore.has(secureCookieName) && !cookieStore.has(localCookieName)) {
    return null;
  }
  const token = cookieStore.get(sessionCookie().name)?.value;
  if (!token || !sessionTokenPattern.test(token)) return null;
  const { rows } = await database().query<{ email: string }>(
    "SELECT email FROM public.dashboard_sessions WHERE token_hash = $1 AND expires_at > now()",
    [digest(token)],
  );
  return rows[0]?.email ?? null;
}

export async function endSession(token: string | undefined) {
  if (token && sessionTokenPattern.test(token)) {
    await database().query(
      "DELETE FROM public.dashboard_sessions WHERE token_hash = $1",
      [digest(token)],
    );
  }
}
