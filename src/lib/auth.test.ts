import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { createAuth } from "./auth-session.ts";
import { createAuthConfig } from "./auth-config.ts";

const origin = "https://dashboard.example.com";
const email = "admin@example.com";
const password = "test-password-with-spaces ";

beforeEach(() => {
  process.env.DASHBOARD_EMAIL = email;
  process.env.DASHBOARD_PASSWORD = password;
  process.env.AUTH_SECRET = "test-secret-with-at-least-32-characters";
  process.env.AUTH_URL = origin;
  delete process.env.DATABASE_URL;
  delete process.env.VERCEL;
});

function login(body: unknown = { email, password }, headers = {}) {
  return new Request(`${origin}/api/auth/sign-in/email`, {
    method: "POST",
    headers: { Origin: origin, "Content-Type": "application/json", ...headers },
    body: JSON.stringify(body),
  });
}

test("logs in with env credentials without a database and protects its session", async () => {
  const auth = createAuth(createAuthConfig());
  const response = await auth.handler(
    login({ email: " ADMIN@example.com ", password }),
  );
  assert.equal(response.status, 200);
  assert.equal(await response.text(), "");
  assert.equal(response.headers.get("Cache-Control"), "no-store");
  const cookie = response.headers.get("Set-Cookie")!;
  assert.match(cookie, /^__Host-iweti-dashboard\.session=/);
  assert.match(cookie, /; HttpOnly/);
  assert.match(cookie, /; Secure/);
  assert.match(cookie, /; SameSite=Lax/);
  assert.match(cookie, /; Path=\//);
  assert.ok(!cookie.includes(password));
  const token = cookie.split(";")[0].split("=")[1];
  assert.deepEqual(auth.getSession(token), { user: { email } });
  assert.equal(auth.getSession(undefined), null);
  assert.equal(auth.getSession("fake"), null);
  assert.equal(auth.getSession(`${token.slice(0, -1)}!`), null);
  const forgedSignature =
    token.slice(0, -1) + (token.endsWith("a") ? "b" : "a");
  assert.equal(auth.getSession(forgedSignature), null);
  const parts = token.split(".");
  parts[0] = String(Number(parts[0]) + 1);
  assert.equal(auth.getSession(parts.join(".")), null);
  process.env.AUTH_SECRET = "another-secret-with-at-least-32-characters";
  assert.equal(createAuth(createAuthConfig()).getSession(token), null);
  process.env.AUTH_SECRET = "test-secret-with-at-least-32-characters";
  process.env.DASHBOARD_PASSWORD = "another-dashboard-password";
  assert.equal(createAuth(createAuthConfig()).getSession(token), null);
  process.env.DASHBOARD_PASSWORD = password;
  process.env.DASHBOARD_EMAIL = "other@example.com";
  assert.equal(createAuth(createAuthConfig()).getSession(token), null);
});

test("rejects wrong credentials, malformed inputs and oversized bodies", async () => {
  const auth = createAuth(createAuthConfig());
  for (const body of [
    { email, password: "wrong" },
    { email: "other@example.com", password },
    { email, password: password.trim() },
    { email, password: 123 },
    { email: [], password },
    null,
  ]) {
    const response = await auth.handler(login(body));
    assert.equal(response.status, 401);
    assert.equal(response.headers.get("Set-Cookie"), null);
  }
  const invalid = login();
  const malformed = new Request(invalid, { body: "{" });
  assert.equal((await auth.handler(malformed)).status, 400);
  assert.equal(
    (await auth.handler(login({ email, password: "x".repeat(5000) }))).status,
    413,
  );
  assert.equal(
    (await auth.handler(login({}, { "Content-Type": "text/plain" }))).status,
    415,
  );
});

test("blocks cross-origin and missing-origin mutations and unknown auth routes", async () => {
  const auth = createAuth(createAuthConfig());
  assert.equal(
    (await auth.handler(login(undefined, { Origin: "https://evil.example" })))
      .status,
    403,
  );
  const missingOrigin = login();
  missingOrigin.headers.delete("Origin");
  assert.equal((await auth.handler(missingOrigin)).status, 403);
  assert.equal(
    (
      await auth.handler(
        new Request(`${origin}/api/auth/sign-up/email`, { method: "POST" }),
      )
    ).status,
    404,
  );
  assert.equal(
    (await auth.handler(new Request(`${origin}/api/auth/sign-in/email`)))
      .status,
    405,
  );
});

test("rate limits login attempts and accepts requests after the window", async (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: 1_800_000_000_000 });
  const auth = createAuth(createAuthConfig());
  for (let i = 0; i < 10; i++) {
    assert.equal(
      (await auth.handler(login({ email, password: "wrong" }))).status,
      401,
    );
  }
  const blocked = await auth.handler(login());
  assert.equal(blocked.status, 429);
  assert.equal(blocked.headers.get("Retry-After"), "60");
  t.mock.timers.tick(60_000);
  assert.equal((await auth.handler(login())).status, 200);
});

test("expires sessions after eight hours without refreshing them", async (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: 1_800_000_000_000 });
  const auth = createAuth(createAuthConfig());
  const response = await auth.handler(login());
  const token = response.headers.get("Set-Cookie")!.split(";")[0].split("=")[1];
  t.mock.timers.tick(8 * 60 * 60 * 1000 - 1);
  assert.deepEqual(auth.getSession(token), { user: { email } });
  t.mock.timers.tick(1);
  assert.equal(auth.getSession(token), null);
});

test("logout clears the protected cookie and enforces origin checks", async () => {
  const auth = createAuth(createAuthConfig());
  const response = await auth.handler(
    new Request(`${origin}/api/auth/sign-out`, {
      method: "POST",
      headers: { Origin: origin },
    }),
  );
  assert.equal(response.status, 200);
  assert.match(
    response.headers.get("Set-Cookie")!,
    /^__Host-iweti-dashboard\.session=;/,
  );
  assert.match(response.headers.get("Set-Cookie")!, /; Max-Age=0/);
  assert.equal(response.headers.get("Cache-Control"), "no-store");
  assert.equal(
    (
      await auth.handler(
        new Request(`${origin}/api/auth/sign-out`, {
          method: "POST",
          headers: { Origin: "https://evil.example" },
        }),
      )
    ).status,
    403,
  );
});

test("fails closed for missing credentials, weak secrets and invalid origins", () => {
  for (const key of [
    "DASHBOARD_EMAIL",
    "DASHBOARD_PASSWORD",
    "AUTH_SECRET",
    "AUTH_URL",
  ]) {
    const previous = process.env[key];
    delete process.env[key];
    assert.throws(() => createAuthConfig());
    process.env[key] = previous;
  }
  process.env.AUTH_SECRET = "short";
  assert.throws(() => createAuthConfig());
  process.env.AUTH_SECRET = "test-secret-with-at-least-32-characters";
  process.env.DASHBOARD_EMAIL = "invalid";
  assert.throws(() => createAuthConfig());
  process.env.DASHBOARD_EMAIL = email;
  for (const invalid of ["short", "x".repeat(129)]) {
    process.env.DASHBOARD_PASSWORD = invalid;
    assert.throws(() => createAuthConfig());
  }
  process.env.DASHBOARD_PASSWORD = password;
  for (const url of [
    "http://dashboard.example.com",
    `${origin}/path`,
    `${origin}?x=1`,
    "ftp://localhost",
    "invalid",
  ]) {
    process.env.AUTH_URL = url;
    assert.throws(() => createAuthConfig());
  }
  process.env.AUTH_URL = "http://127.0.0.1:3000";
  assert.equal(createAuthConfig().secure, false);
  process.env.VERCEL = "1";
  assert.throws(() => createAuthConfig());
});
