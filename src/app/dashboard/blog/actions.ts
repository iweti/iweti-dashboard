"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  categories,
  isBlogSchemaMissing,
  requestBlogBuild,
  type Article,
} from "@/lib/blog";
import { requireDashboardSession } from "@/lib/dashboard-session";
import { database } from "@/lib/database";
import {
  formText,
  slugPattern,
  uuidPattern,
  type FormFeedback,
} from "@/lib/inputs";

const limits = { title: 180, description: 400, author: 100, body: 50_000 };
const blogPath = "/dashboard/blog";

export async function saveArticle(
  _: FormFeedback,
  form: FormData,
): Promise<FormFeedback> {
  await requireDashboardSession();

  const intent = formText(form, "intent");
  const slug = formText(form, "slug");
  const version = formText(form, "version");
  if (
    slug.length > 100 ||
    !slugPattern.test(slug) ||
    slug === "novo" ||
    (version && !uuidPattern.test(version))
  ) {
    return {
      error: "Use um endereço com letras minúsculas, números e hífens.",
    };
  }

  if (version && intent === "rebuild") {
    const requested = await requestBlogBuild();
    return requested
      ? { message: "Nova geração solicitada." }
      : {
          error:
            "Não foi possível solicitar a geração. Verifique a integração com o site.",
        };
  }

  const db = database();
  if (version && intent === "withdraw") {
    const result = await db.query(
      `UPDATE public.dashboard_blog_posts SET published = NULL, published_version = NULL,
       version = gen_random_uuid(), updated_at = now(), publication_at = now()
       WHERE slug = $1 AND version = $2 AND published IS NOT NULL`,
      [slug, version],
    );
    if (!result.rowCount)
      return {
        error: "O artigo foi alterado. Recarregue antes de retirar do ar.",
      };
    const build = await requestBlogBuild();
    revalidatePath(blogPath);
    redirect(`${blogPath}/${slug}?resultado=${build ? "gerando" : "pendente"}`);
  }

  const category = categories.find((value) => value === form.get("category"));
  const fields = {
    title: formText(form, "title"),
    description: formText(form, "description"),
    author: formText(form, "author"),
    body: formText(form, "body"),
  };
  const date = formText(form, "date");
  const parsedDate = new Date(date + "T00:00:00Z");
  if (
    !category ||
    !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
    !Number.isFinite(parsedDate.valueOf()) ||
    parsedDate.toISOString().slice(0, 10) !== date
  ) {
    return { error: "Informe uma categoria e uma data válidas." };
  }
  for (const name of Object.keys(limits) as (keyof typeof limits)[]) {
    if (
      fields[name].length > limits[name] ||
      (!fields[name] && (intent === "publish" || name === "title"))
    ) {
      return {
        error:
          "Confira os campos. A publicação requer título, resumo, autor e texto.",
      };
    }
  }

  const draft: Article = { ...fields, category, date };
  const publish = intent === "publish";
  if (!publish && intent !== "save") return { error: "Ação inválida." };

  const result = await (
    version
      ? db.query(
          `UPDATE public.dashboard_blog_posts SET draft = $3, version = gen_random_uuid(), updated_at = now(),
         published = CASE WHEN $4 THEN $3::jsonb ELSE published END,
         published_version = CASE WHEN $4 THEN gen_random_uuid() ELSE published_version END,
         publication_at = CASE WHEN $4 THEN now() ELSE publication_at END
         WHERE slug = $1 AND version = $2`,
          [slug, version, draft, publish],
        )
      : db.query(
          `INSERT INTO public.dashboard_blog_posts (slug, draft, published, published_version, publication_at)
         VALUES ($1, $2, CASE WHEN $3 THEN $2::jsonb END, CASE WHEN $3 THEN gen_random_uuid() END, CASE WHEN $3 THEN now() END)
         ON CONFLICT (slug) DO NOTHING`,
          [slug, draft, publish],
        )
  ).catch((error: unknown) => {
    if (!isBlogSchemaMissing(error)) throw error;
    return null;
  });
  if (!result)
    return { error: "A configuração do banco do blog está pendente." };
  if (!result.rowCount) {
    return {
      error: version
        ? "O artigo foi alterado em outra sessão. Recarregue antes de salvar."
        : "Já existe um artigo com esse endereço.",
    };
  }

  const build = publish ? await requestBlogBuild() : null;
  revalidatePath(blogPath);
  const status = build === null ? "salvo" : build ? "gerando" : "pendente";
  redirect(`${blogPath}/${slug}?resultado=${status}`);
}
