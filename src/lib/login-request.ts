import { normalizeEmail, validPassword } from "./credentials.ts";

const maxBodyBytes = 4096;

type LoginRequestError =
  | {
      status: 400;
      code: "INVALID_REQUEST" | "INVALID_EMAIL" | "INVALID_PASSWORD_LENGTH";
    }
  | { status: 413; code: "REQUEST_TOO_LARGE" }
  | { status: 415; code: "UNSUPPORTED_CONTENT_TYPE" };

export async function readLoginRequest(
  request: Request,
): Promise<{ email: string; password: string } | LoginRequestError> {
  const mediaType = request.headers
    .get("Content-Type")
    ?.split(";", 1)[0]
    .trim()
    .toLowerCase();
  if (mediaType !== "application/json")
    return { status: 415, code: "UNSUPPORTED_CONTENT_TYPE" };

  const reader = request.body?.getReader();
  if (!reader) return { status: 400, code: "INVALID_REQUEST" };

  let size = 0;
  const chunks: Uint8Array[] = [];
  let fields: { email?: unknown; password?: unknown } | null;
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > maxBodyBytes) {
        reader.cancel().catch(() => undefined);
        return { status: 413, code: "REQUEST_TOO_LARGE" };
      }
      chunks.push(value);
    }
    fields = JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch {
    return { status: 400, code: "INVALID_REQUEST" };
  } finally {
    reader.releaseLock();
  }

  if (!fields || typeof fields !== "object" || Array.isArray(fields))
    return { status: 400, code: "INVALID_REQUEST" };

  const email = normalizeEmail(fields.email);
  if (!email) return { status: 400, code: "INVALID_EMAIL" };
  const password = fields.password;
  if (!validPassword(password))
    return { status: 400, code: "INVALID_PASSWORD_LENGTH" };
  return { email, password };
}
