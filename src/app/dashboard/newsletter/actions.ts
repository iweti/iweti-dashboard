"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireDashboardSession } from "@/lib/dashboard-session";
import { editorialApi, editorialErrorMessage } from "@/lib/editorial-api";
import { formText, uuidPattern, type FormFeedback } from "@/lib/inputs";

const base = "/dashboard/newsletter";

export async function editCampaign(
  id: string,
  version: string,
  _: FormFeedback,
  form: FormData,
): Promise<FormFeedback> {
  await requireDashboardSession();
  const intent = formText(form, "intent");
  const assunto = formText(form, "subject");
  const corpo = formText(form, "body");
  if (
    !uuidPattern.test(id) ||
    (version && !uuidPattern.test(version)) ||
    !assunto ||
    assunto.length > 150 ||
    corpo.length > 8_000
  ) {
    return { error: "Confira o assunto e o texto da edição." };
  }

  try {
    if (intent === "test") {
      await editorialApi("campanhas/teste", "POST", {
        assunto,
        corpo,
        email: formText(form, "recipient"),
      });
      return { message: "O serviço de e-mail aceitou o envio de teste." };
    }
    if (intent !== "save") return { error: "Ação inválida." };
    await editorialApi(`campanhas/${id}`, "PUT", {
      assunto,
      corpo,
      versao: version,
    });
  } catch (error) {
    return { error: editorialErrorMessage(error) };
  }

  revalidatePath(base);
  redirect(`${base}/${id}?resultado=salvo`);
}

export async function dispatchCampaign(
  id: string,
  version: string,
  subscribers: number,
  _: FormFeedback,
  form: FormData,
): Promise<FormFeedback> {
  const email = await requireDashboardSession();
  if (
    !uuidPattern.test(id) ||
    !uuidPattern.test(version) ||
    formText(form, "confirm") !== "yes" ||
    subscribers <= 0
  ) {
    return { error: "Confirme o envio para os inscritos." };
  }

  try {
    await editorialApi(`campanhas/${id}/enviar`, "POST", {
      versao: version,
      inscritos: subscribers,
      operador: email,
    });
  } catch (error) {
    return { error: editorialErrorMessage(error) };
  }
  revalidatePath(base);
  redirect(`${base}/${id}`);
}
