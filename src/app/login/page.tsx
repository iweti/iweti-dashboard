import type { Metadata } from "next";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Entrar" };

export default function LoginPage() {
  return (
    <main className="login">
      <section className="login-card" aria-labelledby="login-title">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">
            i
          </span>
          <span>IWETI</span>
        </div>
        <h1 id="login-title">Entrar no painel</h1>
        <p className="description">Use sua conta da equipe IWETI.</p>
        <LoginForm />
      </section>
    </main>
  );
}
