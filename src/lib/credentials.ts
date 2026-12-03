import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";

const hashPattern = /^[0-9a-f]{32}:[0-9a-f]{128}$/;
const unknownUserHash = `${"0".repeat(32)}:${"0".repeat(128)}`;

export function normalizeEmail(value: unknown) {
  if (typeof value !== "string") return null;
  const email = value.trim().toLowerCase();
  return email.length <= 254 && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)
    ? email
    : null;
}

export function validPassword(value: unknown): value is string {
  return typeof value === "string" && value.length >= 8 && value.length <= 128;
}

// Match the Better Auth scrypt format so existing passwords keep working.
function passwordKey(password: string, salt: string) {
  return new Promise<Buffer>((resolve, reject) => {
    scrypt(
      password.normalize("NFKC"),
      salt,
      64,
      { N: 16_384, r: 16, p: 1, maxmem: 64 * 1024 * 1024 },
      (error, key) => (error ? reject(error) : resolve(key)),
    );
  });
}

export async function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const key = await passwordKey(password, salt);
  return `${salt}:${key.toString("hex")}`;
}

export async function verifyPassword(
  password: string,
  hash: string | undefined,
) {
  const validHash = hash && hashPattern.test(hash);
  const [salt, expected] = (validHash ? hash : unknownUserHash).split(":");
  const key = await passwordKey(password, salt);
  const matches = timingSafeEqual(key, Buffer.from(expected, "hex"));
  return Boolean(validHash && matches);
}
