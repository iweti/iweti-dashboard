import type { Metadata } from "next";
import { requireDashboardSession } from "@/lib/dashboard-session";
import { projects } from "./projects";

export const metadata: Metadata = { title: "Painel" };

export default async function DashboardPage({
  searchParams,
}: PageProps<"/dashboard">) {
  const email = await requireDashboardSession();
  const { projeto } = await searchParams;
  const selectedProject = projects.find(({ slug }) => slug === projeto);

  return (
    <>
      <h1>{selectedProject?.name ?? "Visão geral"}</h1>
      <p className="description">
        {selectedProject?.description ?? `Conectado como ${email}`}
      </p>
    </>
  );
}
