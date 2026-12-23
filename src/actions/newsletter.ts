import {
  editorialApi,
  editorialErrorMessage,
  type Campaign,
} from "@/lib/editorial-api";
import { formText, uuidPattern, type FormFeedback } from "@/lib/inputs";

const base = "/dashboard/newsletter";

export async function editCampaign(form: FormData): Promise<FormFeedback> {
  const id = formText(form, "id");
  const version = formText(form, "version");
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

  return { redirectTo: `${base}/${id}?resultado=salvo` };
}

export async function dispatchCampaign(
  form: FormData,
  email: string,
): Promise<FormFeedback> {
  const id = formText(form, "id");
  const version = formText(form, "version");
  const subscribers = Number(formText(form, "subscribers"));
  if (
    !uuidPattern.test(id) ||
    !uuidPattern.test(version) ||
    formText(form, "confirm") !== "yes" ||
    !Number.isSafeInteger(subscribers) ||
    subscribers <= 0
  ) {
    return { error: "Confirme o envio para os inscritos." };
  }

  try {
    const campaign = await editorialApi<Campaign>(`campanhas/${id}`);
    if (
      campaign.versao !== version ||
      campaign.inscritos !== subscribers ||
      campaign.solicitada_em
    ) {
      return {
        error:
          "A edição ou o número de inscritos mudou. Recarregue antes de enviar.",
      };
    }

    await editorialApi(`campanhas/${id}/enviar`, "POST", {
      versao: version,
      inscritos: campaign.inscritos,
      operador: email,
    });
  } catch (error) {
    return { error: editorialErrorMessage(error) };
  }
  return { redirectTo: `${base}/${id}` };
}
