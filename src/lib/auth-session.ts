import {
  createHash,
  createHmac,
  randomBytes,
  timingSafeEqual,
} from "node:crypto";
import { normalizeEmail, validPassword } from "./credentials.ts";

const sessionLifetimeMs = 8 * 60 * 60 * 1000;
const sessionTokenPattern = /^(\d{1,16})\.([\da-f]{32})\.([\w-]{43})$/;

function credentialsDigest(email: string, password: string) {
  return createHash("sha256")
    .update(JSON.stringify([email, password]))
    .digest();
}

export function createDashboardAuth(
  configuredEmail: string | undefined,
  password: string | undefined,
  secret: string | undefined,
  origin: string,
) {
  const email = normalizeEmail(configuredEmail);
  if (!email || !validPassword(password) || !secret || secret.length < 32) {
    return null;
  }

  const credentials = credentialsDigest(email, password);
  const sessionKey = createHmac("sha256", secret)
    .update(
      JSON.stringify(["iweti-dashboard-session-v1", origin, email, password]),
    )
    .digest();
  const sign = (payload: string) =>
    createHmac("sha256", sessionKey).update(payload).digest("base64url");

  return {
    startSession(submittedEmail: string, submittedPassword: string) {
      const submitted = credentialsDigest(submittedEmail, submittedPassword);
      if (!timingSafeEqual(credentials, submitted)) return null;

      const expiresAt = Date.now() + sessionLifetimeMs;
      const nonce = randomBytes(16).toString("hex");
      const payload = `${expiresAt}.${nonce}`;
      return `${payload}.${sign(payload)}`;
    },
    sessionEmail(token: string) {
      const match = sessionTokenPattern.exec(token);
      if (!match) return null;

      const [, expiry, nonce, signature] = match;
      const expiresAt = Number(expiry);
      if (!Number.isSafeInteger(expiresAt) || expiresAt <= Date.now())
        return null;

      const expected = sign(`${expiry}.${nonce}`);
      return timingSafeEqual(Buffer.from(signature), Buffer.from(expected))
        ? email
        : null;
    },
  };
}
