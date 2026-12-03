"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { projects } from "./projects";

const editorial = [
  { href: "/dashboard/blog", name: "Blog" },
  { href: "/dashboard/newsletter", name: "Newsletter" },
  { href: "/dashboard/contato", name: "Mensagens de contato" },
];

export function DashboardNavigation() {
  const pathname = usePathname();
  const project = useSearchParams().get("projeto");
  const currentProject =
    pathname === "/dashboard" && projects.some(({ slug }) => slug === project);

  return (
    <nav className="dashboard-sidebar" aria-label="Navegação do painel">
      <Link
        className="dashboard-nav-link"
        href="/dashboard"
        aria-current={
          pathname === "/dashboard" && !currentProject ? "page" : undefined
        }
      >
        Visão geral
      </Link>
      <h2 className="dashboard-nav-heading" id="dashboard-editorial-heading">
        Comunicação
      </h2>
      <ul
        className="dashboard-project-list"
        aria-labelledby="dashboard-editorial-heading"
      >
        {editorial.map(({ href, name }) => (
          <li key={href}>
            <Link
              className="dashboard-nav-link"
              href={href}
              aria-current={
                pathname === href || pathname.startsWith(href + "/")
                  ? "page"
                  : undefined
              }
            >
              {name}
            </Link>
          </li>
        ))}
      </ul>
      <h2 className="dashboard-nav-heading" id="dashboard-projects-heading">
        Projetos
      </h2>
      <ul
        className="dashboard-project-list"
        aria-labelledby="dashboard-projects-heading"
      >
        {projects.map(({ slug, name }) => (
          <li key={slug}>
            <Link
              className="dashboard-nav-link"
              href={{ pathname: "/dashboard", query: { projeto: slug } }}
              aria-current={
                currentProject && project === slug ? "page" : undefined
              }
            >
              {name}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
