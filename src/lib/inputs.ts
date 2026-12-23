export const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function formText(form: FormData, name: string) {
  const value = form.get(name);
  return typeof value === "string" ? value.trim() : "";
}

export type FormFeedback = {
  error?: string;
  message?: string;
  redirectTo?: string;
};

export function httpUrl(value: string | undefined) {
  const url = value && URL.parse(value);
  if (!url || url.username || url.password) return null;
  if (url.protocol === "https:") return url;
  if (
    process.env.VERCEL !== "1" &&
    url.protocol === "http:" &&
    ["127.0.0.1", "localhost", "[::1]"].includes(url.hostname)
  )
    return url;
  return null;
}
