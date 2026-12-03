import type { Metadata } from "next";
import { randomUUID } from "node:crypto";
import Link from "next/link";
import { getBlogPost, publicArticleUrl } from "@/lib/blog";
import { requireDashboardSession } from "@/lib/dashboard-session";
import { slugPattern } from "@/lib/inputs";
import { CampaignEditor } from "../campaign-editor";

export const metadata: Metadata = { title: "Nova edição" };

export default async function NewCampaignPage({
  searchParams,
}: PageProps<"/dashboard/newsletter/nova">) {
  const sender = await requireDashboardSession();
  const { artigo } = await searchParams;
  const slug =
    typeof artigo === "string" && slugPattern.test(artigo) ? artigo : null;
  const post = slug ? (await getBlogPost(slug))?.published : null;
  const url = slug && publicArticleUrl(slug);

  return (
    <>
      <Link className="editor-back" href="/dashboard/newsletter">
        Voltar à newsletter
      </Link>
      <h1>Nova edição</h1>
      <CampaignEditor
        id={randomUUID()}
        sender={sender}
        initialSubject={post?.title.slice(0, 150)}
        initialBody={
          post && url
            ? `${post.description}\n\nLeia o artigo completo: ${url}`
            : ""
        }
      />
    </>
  );
}
