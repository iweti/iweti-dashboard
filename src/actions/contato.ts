import { editorialApi, editorialErrorMessage } from "@/lib/editorial-api";
import { formText, uuidPattern, type FormFeedback } from "@/lib/inputs";

export async function markContact(
  form: FormData,
): Promise<FormFeedback & { read?: boolean }> {
  const id = formText(form, "id");
  const intent = formText(form, "intent");
  if (!uuidPattern.test(id) || !["read", "unread"].includes(intent))
    return { error: "Ação inválida." };

  try {
    await editorialApi(`contatos/${id}`, "PATCH", { lida: intent === "read" });
  } catch (error) {
    return { error: editorialErrorMessage(error) };
  }
  return {
    read: intent === "read",
    message:
      intent === "read" ? "Marcada como lida." : "Marcada como não lida.",
  };
}
