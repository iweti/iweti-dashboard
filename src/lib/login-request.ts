import { normalizeEmail, validPassword } from "./credentials.ts";

const maxBodyBytes = 4096;

export async function readLoginRequest(
  request: Request,
): Promise<{ email: string; password: string } | { status: 400 | 413 | 415 }> {
  const mediaType = request.headers
    .get("Content-Type")
    ?.split(";", 1)[0]
    .trim()
    .toLowerCase();
  if (mediaType !== "application/json") return { status: 415 };

  const reader = request.body?.getReader();
  if (!reader) return { status: 400 };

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
        return { status: 413 };
      }
      chunks.push(value);
    }
    fields = JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch {
    return { status: 400 };
  } finally {
    reader.releaseLock();
  }

  const email = normalizeEmail(fields?.email);
  const password = fields?.password;
  if (!email || !validPassword(password)) return { status: 400 };
  return { email, password };
}
