import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { sessionEmail } from "@/lib/auth";
import { projects } from "./projects";
import { SignOutButton } from "./sign-out-button";

export const metadata: Metadata = { title: "Painel" };

export default async function DashboardPage({
  searchParams,
}: PageProps<"/dashboard">) {
  const email = await sessionEmail();
  if (!email) redirect("/login");

  const { projeto } = await searchParams;
  const selectedProject = projects.find(({ slug }) => slug === projeto);

  return (
    <div className="dashboard">
      <header className="dashboard-header">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">
            i
          </span>
          <span>IWETI</span>
        </div>
        <SignOutButton />
      </header>
      <div className="dashboard-layout">
        <nav className="dashboard-sidebar" aria-label="Navegação do painel">
          <Link
            className="dashboard-nav-link"
            href="/dashboard"
            aria-current={selectedProject ? undefined : "page"}
          >
            Visão geral
          </Link>
          <h2 className="dashboard-nav-heading" id="dashboard-projects-heading">
            Projetos
          </h2>
          <ul
            className="dashboard-project-list"
            aria-labelledby="dashboard-projects-heading"
          >
            {projects.map((project) => (
              <li key={project.slug}>
                <Link
                  className="dashboard-nav-link"
                  href={{
                    pathname: "/dashboard",
                    query: { projeto: project.slug },
                  }}
                  aria-current={
                    selectedProject === project ? "page" : undefined
                  }
                >
                  {project.name}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <main className="dashboard-body">
          <h1>{selectedProject?.name ?? "Painel IWETI"}</h1>
          <p className="description">
            {selectedProject?.description ?? `Conectado como ${email}`}
          </p>
        </main>
      </div>
    </div>
  );
}
