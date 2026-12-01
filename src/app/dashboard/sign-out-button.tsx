"use client";

import { useState } from "react";

export function SignOutButton() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function signOut() {
    setError("");
    setBusy(true);
    try {
      const response = await fetch("/api/auth/sign-out", { method: "POST" });
      if (response.ok) {
        window.location.replace("/login");
        return;
      }
    } catch {
      // Preserve the current page when the logout request fails.
    }
    setError("Não foi possível sair. Tente novamente.");
    setBusy(false);
  }

  return (
    <div className="sign-out">
      <button
        type="button"
        className="secondary"
        disabled={busy}
        onClick={signOut}
      >
        {busy ? "Saindo…" : "Sair"}
      </button>
      {error ? (
        <p className="form-error" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
