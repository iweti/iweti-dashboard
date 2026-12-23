import { getSecret } from "astro:env/server";
import { httpUrl } from "./inputs";

export type ContactSummary = {
  id: string;
  nome: string;
  email: string;
  assunto: string;
  recebido_em: string;
  lido_em: string | null;
};

export type Contact = ContactSummary & { mensagem: string };

export type CampaignSummary = {
  id: string;
  assunto: string;
  criada_em: string;
  solicitada_em: string | null;
};
export const deliveryLabels = {
  pendente: "Pendentes",
  enviando: "Em envio",
  aceito: "Aceitos pelo serviço de e-mail",
  falhou: "Recusados",
  incerto: "Sem confirmação",
  cancelado: "Descadastrados antes do envio",
};

export type Campaign = CampaignSummary & {
  corpo: string;
  enviada_por: string | null;
  versao: string;
  inscritos: number;
  entregas: Partial<Record<keyof typeof deliveryLabels, number>>;
};

export class EditorialApiError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
  }
}

export async function editorialApi<T>(
  path: string,
  method = "GET",
  body?: object,
): Promise<T> {
  const origin = httpUrl(getSecret("IWETI_API_URL") || "https://api.iweti.com");
  const key = getSecret("IWETI_EDITORIAL_API_KEY");
  if (!origin || !key)
    throw new EditorialApiError(
      "A integração com a API IWETI precisa ser configurada.",
      503,
    );

  try {
    const response = await fetch(new URL(`/admin/${path}`, origin), {
      method,
      headers: { "Content-Type": "application/json", "X-API-Key": key },
      body: body && JSON.stringify(body),
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(25_000),
    });
    const result = await response.json();
    if (!response.ok) {
      const message =
        typeof result?.erro === "string" && response.status !== 401
          ? result.erro
          : "A API IWETI não aceitou a solicitação.";
      throw new EditorialApiError(message, response.status);
    }
    return result as T;
  } catch (error) {
    if (error instanceof EditorialApiError) throw error;
    throw new EditorialApiError(
      "A API IWETI não respondeu. Tente novamente.",
      503,
    );
  }
}

export function editorialErrorMessage(error: unknown) {
  return error instanceof EditorialApiError
    ? error.message
    : "Não foi possível concluir a operação.";
}
