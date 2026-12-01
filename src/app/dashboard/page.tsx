import { getSessionCookie } from "better-auth/cookies";
import type { Metadata } from "next";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getAuth } from "@/lib/auth";
import { authCookiePrefix } from "@/lib/auth-config";
import { SignOutButton } from "./sign-out-button";

export const metadata: Metadata = { title: "Painel" };

export default async function DashboardPage() {
  const requestHeaders = await headers();
  const session = getSessionCookie(requestHeaders, {
    cookiePrefix: authCookiePrefix,
  })
    ? await getAuth().api.getSession({ headers: requestHeaders })
    : null;
  if (!session) redirect("/login");

  return (
    <main className="dashboard">
      <header className="dashboard-header">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">
            i
          </span>
          <span>IWETI</span>
        </div>
        <SignOutButton />
      </header>
      <section className="dashboard-body" aria-labelledby="dashboard-title">
        <h1 id="dashboard-title">Painel IWETI</h1>
        <p className="description">Conectado como {session.user.email}</p>
      </section>
    </main>
  );
}
