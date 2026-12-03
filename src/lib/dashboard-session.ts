import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { sessionEmail } from "./auth";

export const requireDashboardSession = cache(async () => {
  const email = await sessionEmail();
  if (!email) redirect("/login");
  return email;
});
