import "server-only";
import {
  createHash,
  createHmac,
  randomBytes,
  timingSafeEqual,
} from "node:crypto";
import type { createAuthConfig } from "./auth-config.ts";

const sessionLifetime = 8 * 60 * 60 * 1000;

function digest(value: string) {
  return createHash("sha256").update(value).digest();
}

export function createAuth(config: ReturnType<typeof createAuthConfig>) {
  // ponytail: one account, ten attempts/minute per process; use edge rate limits for multiple instances.
  let attempts = 0;
  let windowEnd = 0;
  const key = createHmac("sha256", config.secret)
    .update(JSON.stringify([config.origin, config.email, config.password]))
    .digest();
  const credentials = digest(JSON.stringify([config.email, config.password]));
  const sign = (payload: string) =>
    createHmac("sha256", key).update(payload).digest("base64url");
  const cookie = (value: string) =>
    `${config.cookieName}=${value}; Path=/; HttpOnly; SameSite=Lax${config.secure ? "; Secure" : ""}`;

  return {
    cookieName: config.cookieName,
    getSession(token: string | undefined) {
      if (!token || token.length > 160) return null;
      const match = /^(\d+)\.([a-f0-9]{32})\.([A-Za-z0-9_-]{43})$/.exec(token);
      if (!match) return null;
      const [, expires, nonce, signature] = match;
      if (
        !Number.isSafeInteger(Number(expires)) ||
        Number(expires) <= Date.now()
      )
        return null;
      if (
        !timingSafeEqual(digest(signature), digest(sign(`${expires}.${nonce}`)))
      )
        return null;
      return { user: { email: config.email } };
    },
    async handler(request: Request) {
      const headers = new Headers({ "Cache-Control": "no-store" });
      const respond = (status: number) =>
        new Response(null, { status, headers });
      const path = new URL(request.url).pathname;
      if (path !== "/api/auth/sign-in/email" && path !== "/api/auth/sign-out")
        return respond(404);
      if (request.method !== "POST") {
        headers.set("Allow", "POST");
        return respond(405);
      }
      if (request.headers.get("Origin") !== config.origin) return respond(403);
      if (path === "/api/auth/sign-out") {
        headers.set("Set-Cookie", `${cookie("")}; Max-Age=0`);
        return respond(200);
      }

      const now = Date.now();
      if (now >= windowEnd) {
        attempts = 0;
        windowEnd = now + 60_000;
      }
      if (attempts >= 10) {
        headers.set("Retry-After", String(Math.ceil((windowEnd - now) / 1000)));
        return respond(429);
      }
      attempts++;
      if (
        request.headers
          .get("Content-Type")
          ?.split(";")[0]
          .trim()
          .toLowerCase() !== "application/json"
      )
        return respond(415);

      const reader = request.body?.getReader();
      if (!reader) return respond(400);
      let size = 0;
      const chunks: Buffer[] = [];
      let body: unknown;
      try {
        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          size += value.byteLength;
          if (size > 4096) {
            await reader.cancel();
            return respond(413);
          }
          chunks.push(Buffer.from(value));
        }
        body = JSON.parse(Buffer.concat(chunks).toString("utf8"));
      } catch {
        return respond(400);
      } finally {
        reader.releaseLock();
      }
      if (
        !body ||
        typeof body !== "object" ||
        !("email" in body) ||
        !("password" in body)
      )
        return respond(401);
      const { email, password } = body;
      if (
        typeof email !== "string" ||
        typeof password !== "string" ||
        email.length > 254 ||
        password.length > 128
      )
        return respond(401);
      const supplied = digest(
        JSON.stringify([email.trim().toLowerCase(), password]),
      );
      if (!timingSafeEqual(credentials, supplied)) return respond(401);

      const payload = `${Date.now() + sessionLifetime}.${randomBytes(16).toString("hex")}`;
      headers.set("Set-Cookie", cookie(`${payload}.${sign(payload)}`));
      return respond(200);
    },
  };
}
