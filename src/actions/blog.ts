import {
  categories,
  getBlogPost,
  isBlogSchemaMissing,
  publicationStatus,
  requestBlogBuild,
  type Article,
} from "@/lib/blog";
import { database } from "@/lib/database";
import {
  formText,
  slugPattern,
  uuidPattern,
  type FormFeedback,
} from "@/lib/inputs";

const limits = { title: 180, description: 400, author: 100, body: 50_000 };
const blogPath = "/dashboard/blog";

export async function saveArticle(form: FormData): Promise<FormFeedback> {
  try {
    return await mutateArticle(form);
  } catch (error) {
    if (!isBlogSchemaMissing(error)) throw error;
    return { error: "A configuração do banco do blog está pendente." };
  }
}

async function mutateArticle(form: FormData): Promise<FormFeedback> {
  const intent = formText(form, "intent");
  const slug = formText(form, "slug");
  const version = formText(form, "version").toLowerCase();
  if (slug.length > 100 || !slugPattern.test(slug) || slug === "novo") {
    return {
      error: "Use um endereço com letras minúsculas, números e hífens.",
    };
  }

  const editing = intent === "save" || intent === "publish";
  if (
    intent !== "archive" &&
    intent !== "restore" &&
    intent !== "withdraw" &&
    intent !== "rebuild" &&
    !editing
  ) {
    return { error: "Ação inválida." };
  }
  if ((!editing || version) && !uuidPattern.test(version)) {
    return { error: "A versão do artigo é inválida. Recarregue a página." };
  }

  const db = database();
  if (intent === "archive" || intent === "restore") {
    const archiving = intent === "archive";
    if (archiving) {
      const post = await getBlogPost(slug);
      if (!post || post.version !== version || post.archivedAt) {
        return {
          error: "O artigo foi alterado. Recarregue antes de arquivar.",
        };
      }
      if (
        post.published ||
        (post.publicationAt &&
          (await publicationStatus(slug, null)) !== "current")
      ) {
        return {
          error:
            "Aguarde a confirmação da retirada do artigo no site antes de arquivar.",
        };
      }
    }
    const result = await db.query(
      `UPDATE public.nexus_blog_posts
       SET archived_at = CASE WHEN $3::boolean THEN now() ELSE NULL END,
           version = gen_random_uuid(), updated_at = now()
       WHERE slug = $1 AND version = $2 AND published IS NULL
         AND (archived_at IS NULL) = $3`,
      [slug, version, archiving],
    );
    if (!result.rowCount)
      return {
        error: "O artigo foi alterado. Recarregue a página antes de continuar.",
      };
    return {
      redirectTo: archiving
        ? `${blogPath}?resultado=arquivado`
        : `${blogPath}/${slug}?resultado=restaurado`,
    };
  }

  if (intent === "rebuild") {
    const post = await getBlogPost(slug);
    if (
      !post ||
      post.version !== version ||
      post.archivedAt ||
      !post.publicationAt
    )
      return {
        error: "Recarregue a página para verificar o estado da publicação.",
      };
    const requested = await requestBlogBuild();
    return requested
      ? { message: "Nova geração solicitada." }
      : {
          error:
            "Não foi possível solicitar a geração. Verifique a integração com o site.",
        };
  }

  if (intent === "withdraw") {
    const result = await db.query(
      `UPDATE public.nexus_blog_posts SET published = NULL, published_version = NULL,
       version = gen_random_uuid(), updated_at = now(), publication_at = now()
       WHERE slug = $1 AND version = $2 AND archived_at IS NULL AND published IS NOT NULL`,
      [slug, version],
    );
    if (!result.rowCount)
      return {
        error: "O artigo foi alterado. Recarregue antes de retirar do ar.",
      };
    const build = await requestBlogBuild();
    return {
      redirectTo: `${blogPath}/${slug}?resultado=${build ? "gerando" : "pendente"}`,
    };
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

  const result = version
    ? await db.query(
        `UPDATE public.nexus_blog_posts SET draft = $3, version = gen_random_uuid(), updated_at = now(),
         published = CASE WHEN $4 THEN $3::jsonb ELSE published END,
         published_version = CASE WHEN $4 THEN gen_random_uuid() ELSE published_version END,
         publication_at = CASE WHEN $4 THEN now() ELSE publication_at END
         WHERE slug = $1 AND version = $2 AND archived_at IS NULL`,
        [slug, version, draft, publish],
      )
    : await db.query(
        `INSERT INTO public.nexus_blog_posts (slug, draft, published, published_version, publication_at)
         VALUES ($1, $2, CASE WHEN $3 THEN $2::jsonb END, CASE WHEN $3 THEN gen_random_uuid() END, CASE WHEN $3 THEN now() END)
         ON CONFLICT (slug) DO NOTHING`,
        [slug, draft, publish],
      );
  if (!result.rowCount) {
    return {
      error: version
        ? "O artigo foi alterado em outra sessão. Recarregue antes de salvar."
        : "Já existe um artigo com esse endereço.",
    };
  }

  const build = publish ? await requestBlogBuild() : null;
  const status = build === null ? "salvo" : build ? "gerando" : "pendente";
  return { redirectTo: `${blogPath}/${slug}?resultado=${status}` };
}
