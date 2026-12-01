import type { BetterAuthOptions } from "better-auth";
import { Pool } from "pg";

export const authCookiePrefix = "iweti-dashboard";

export function createAuthConfig() {
  const { DATABASE_URL, BETTER_AUTH_SECRET, BETTER_AUTH_URL, VERCEL } =
    process.env;
  if (!DATABASE_URL || !BETTER_AUTH_SECRET || !BETTER_AUTH_URL) {
    throw new Error(
      "Configure DATABASE_URL, BETTER_AUTH_SECRET e BETTER_AUTH_URL.",
    );
  }
  if (BETTER_AUTH_SECRET.length < 32) {
    throw new Error("BETTER_AUTH_SECRET precisa ter pelo menos 32 caracteres.");
  }

  const url = new URL(BETTER_AUTH_URL);
  const local = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  const secure = url.protocol === "https:";
  if (
    url.origin !== BETTER_AUTH_URL.replace(/\/$/, "") ||
    (!secure && (url.protocol !== "http:" || !local || VERCEL === "1"))
  ) {
    throw new Error("BETTER_AUTH_URL precisa ser a origem HTTPS do dashboard.");
  }

  return {
    appName: "IWETI Dashboard",
    baseURL: url.origin,
    secret: BETTER_AUTH_SECRET,
    database: new Pool({
      connectionString: DATABASE_URL,
      connectionTimeoutMillis: 5_000,
      max: 5,
    }),
    emailAndPassword: { enabled: true, disableSignUp: true },
    session: {
      expiresIn: 8 * 60 * 60,
      disableSessionRefresh: true,
    },
    rateLimit: {
      enabled: true,
      storage: "database",
      customRules: { "/sign-in/email": { window: 60, max: 10 } },
    },
    advanced: {
      cookiePrefix: authCookiePrefix,
      useSecureCookies: secure,
      ipAddress: {
        ipAddressHeaders: [
          VERCEL === "1" ? "x-vercel-forwarded-for" : "x-forwarded-for",
        ],
      },
    },
  } satisfies BetterAuthOptions;
}
