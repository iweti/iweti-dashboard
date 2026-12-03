import assert from "node:assert/strict";
import { test } from "node:test";
import { hashPassword, verifyPassword } from "./credentials.ts";
import { readLoginRequest } from "./login-request.ts";

const email = "admin@example.com";
const password = "test-password-with-spaces ";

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

test("rejects invalid credentials, malformed JSON and oversized bodies", async () => {
  for (const body of [
    { email: [], password },
    { email, password: 123 },
    { email, password: "short" },
    { email, password: "x".repeat(129) },
    null,
  ]) {
    assert.deepEqual(await readLoginRequest(login(JSON.stringify(body))), {
      status: 400,
    });
  }

  assert.deepEqual(await readLoginRequest(login("{")), { status: 400 });
  assert.deepEqual(
    await readLoginRequest(
      login(JSON.stringify({ email, password: "é".repeat(2500) })),
    ),
    { status: 413 },
  );
  assert.deepEqual(await readLoginRequest(login("{}", "text/plain")), {
    status: 415,
  });
});

test("verifies the stored hash and rejects wrong or missing credentials", async () => {
  const hash = await hashPassword(password);
  assert.equal(await verifyPassword(password, hash), true);
  assert.equal(await verifyPassword(password.trim(), hash), false);
  assert.equal(await verifyPassword(password, undefined), false);
});
