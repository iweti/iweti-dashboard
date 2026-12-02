import "server-only";

export function createAuthConfig() {
  const { DASHBOARD_EMAIL, DASHBOARD_PASSWORD, AUTH_SECRET, AUTH_URL, VERCEL } =
    process.env;
  if (!DASHBOARD_EMAIL || !DASHBOARD_PASSWORD || !AUTH_SECRET || !AUTH_URL) {
    throw new Error(
      "Configure DASHBOARD_EMAIL, DASHBOARD_PASSWORD, AUTH_SECRET e AUTH_URL.",
    );
  }
  const email = DASHBOARD_EMAIL.trim().toLowerCase();
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error("DASHBOARD_EMAIL precisa ser um e-mail válido.");
  }
  if (DASHBOARD_PASSWORD.length < 12 || DASHBOARD_PASSWORD.length > 128) {
    throw new Error(
      "DASHBOARD_PASSWORD precisa ter entre 12 e 128 caracteres.",
    );
  }
  if (AUTH_SECRET.length < 32) {
    throw new Error("AUTH_SECRET precisa ter pelo menos 32 caracteres.");
  }

  const url = new URL(AUTH_URL);
  const local = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  const secure = url.protocol === "https:";
  if (
    url.origin !== AUTH_URL.replace(/\/$/, "") ||
    (!secure && (url.protocol !== "http:" || !local || VERCEL === "1"))
  ) {
    throw new Error("AUTH_URL precisa ser a origem HTTPS do dashboard.");
  }

  return {
    email,
    password: DASHBOARD_PASSWORD,
    secret: AUTH_SECRET,
    origin: url.origin,
    secure,
    cookieName: `${secure ? "__Host-" : ""}iweti-dashboard.session`,
  };
}
