"use server";

import { revalidatePath } from "next/cache";
import { requireDashboardSession } from "@/lib/dashboard-session";
import { editorialApi, editorialErrorMessage } from "@/lib/editorial-api";
import { formText, uuidPattern, type FormFeedback } from "@/lib/inputs";

export async function markContact(
  id: string,
  _: FormFeedback,
  form: FormData,
): Promise<FormFeedback> {
  await requireDashboardSession();
  const intent = formText(form, "intent");
  if (!uuidPattern.test(id) || !["read", "unread"].includes(intent))
    return { error: "Ação inválida." };

  try {
    await editorialApi(`contatos/${id}`, "PATCH", { lida: intent === "read" });
  } catch (error) {
    return { error: editorialErrorMessage(error) };
  }
  revalidatePath("/dashboard/contato");
  return {
    message:
      intent === "read" ? "Marcada como lida." : "Marcada como não lida.",
  };
}
