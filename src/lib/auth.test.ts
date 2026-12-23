import assert from "node:assert/strict";
import { test } from "node:test";
import { createDashboardAuth } from "./auth-session.ts";
import { readLoginRequest } from "./login-request.ts";

const email = "admin@example.com";
const password = "test-password-with-spaces ";
const secret = "test-secret-with-at-least-32-characters";
const origin = "https://dashboard.example.com";

function login(body: string, contentType = "application/json") {
  return new Request("https://dashboard.example.com/api/auth/sign-in/email", {
    method: "POST",
    headers: { "Content-Type": contentType },
    body,
  });
}

test("normalizes the email and preserves password whitespace", async () => {
  const request = login(
    JSON.stringify({ email: " ADMIN@example.com ", password }),
    "application/json; charset=utf-8",
  );
  assert.deepEqual(await readLoginRequest(request), { email, password });
});

test("reports invalid fields, malformed JSON and oversized bodies", async () => {
  assert.deepEqual(
    await readLoginRequest(login(JSON.stringify({ email: [], password }))),
    { status: 400, code: "INVALID_EMAIL" },
  );
  for (const invalidPassword of [123, "short", "x".repeat(129)]) {
    assert.deepEqual(
      await readLoginRequest(
        login(JSON.stringify({ email, password: invalidPassword })),
      ),
      { status: 400, code: "INVALID_PASSWORD_LENGTH" },
    );
  }
  for (const body of ["null", "[]", "{"]) {
    assert.deepEqual(await readLoginRequest(login(body)), {
      status: 400,
      code: "INVALID_REQUEST",
    });
  }

  assert.deepEqual(
    await readLoginRequest(
      login(JSON.stringify({ email, password: "é".repeat(2500) })),
    ),
    { status: 413, code: "REQUEST_TOO_LARGE" },
  );
  assert.deepEqual(await readLoginRequest(login("{}", "text/plain")), {
    status: 415,
    code: "UNSUPPORTED_CONTENT_TYPE",
  });
});

test("opens a session only for the configured credentials", () => {
  const auth = createDashboardAuth(
    " ADMIN@example.com ",
    password,
    secret,
    origin,
  );
  assert.ok(auth);
  assert.equal(auth.startSession(email, password.trim()), null);
  assert.equal(auth.startSession("other@example.com", password), null);

  const token = auth.startSession(email, password);
  assert.ok(token);
  assert.equal(auth.sessionEmail(token), email);

  assert.equal(createDashboardAuth(email, undefined, secret, origin), null);
  assert.equal(createDashboardAuth(email, password, "short", origin), null);
});

test("rejects altered, expired and previous sessions", ({ mock }) => {
  const now = Date.now();
  const clock = mock.method(Date, "now", () => now);
  const auth = createDashboardAuth(email, password, secret, origin);
  assert.ok(auth);
  const token = auth.startSession(email, password);
  assert.ok(token);

  const lastCharacter = token.endsWith("A") ? "B" : "A";
  assert.equal(auth.sessionEmail(token.slice(0, -1) + lastCharacter), null);
  assert.equal(auth.sessionEmail("x".repeat(43)), null);

  const changedPassword = createDashboardAuth(
    email,
    password.trim(),
    secret,
    origin,
  );
  const changedSecret = createDashboardAuth(
    email,
    password,
    secret + "-rotated",
    origin,
  );
  assert.ok(changedPassword);
  assert.ok(changedSecret);
  assert.equal(changedPassword.sessionEmail(token), null);
  assert.equal(changedSecret.sessionEmail(token), null);

  clock.mock.mockImplementation(() => now + 8 * 60 * 60 * 1000);
  assert.equal(auth.sessionEmail(token), null);
});
