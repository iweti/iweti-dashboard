"use client";

import { useState, type FormEvent } from "react";

const unavailable = "Não foi possível entrar agora. Tente novamente.";

export function LoginForm() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const email = String(fields.get("email") ?? "").trim();
    const password = String(fields.get("password") ?? "");

    setError("");
    setBusy(true);
    try {
      const response = await fetch("/api/auth/sign-in/email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, rememberMe: false }),
      });

      if (response.ok) {
        window.location.replace("/dashboard");
        return;
      }

      if (response.status === 400 || response.status === 401) {
        setError("E-mail ou senha inválidos.");
      } else if (response.status === 429) {
        setError("Muitas tentativas. Aguarde um minuto e tente novamente.");
      } else {
        setError(unavailable);
      }
    } catch {
      setError(unavailable);
    }
    setBusy(false);
  }

  return (
    <form
      className="login-form"
      method="post"
      onSubmit={signIn}
      aria-busy={busy}
    >
      <div className="field">
        <label htmlFor="email">E-mail</label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="username"
          autoCapitalize="none"
          maxLength={254}
          required
        />
      </div>
      <div className="field">
        <label htmlFor="password">Senha</label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          maxLength={128}
          required
        />
      </div>
      {error ? (
        <p className="form-error" role="alert">
          {error}
        </p>
      ) : null}
      <button type="submit" disabled={busy}>
        {busy ? "Entrando…" : "Entrar"}
      </button>
    </form>
  );
}
