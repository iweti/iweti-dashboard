import type { ReactNode } from "react";
import { requireDashboardSession } from "@/lib/dashboard-session";
import { DashboardNavigation } from "./navigation";
import { SignOutButton } from "./sign-out-button";

export default async function DashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  await requireDashboardSession();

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
        <DashboardNavigation />
        <main className="dashboard-body">{children}</main>
      </div>
    </div>
  );
}
