"use client";

import { useActionState, useDeferredValue, useState } from "react";
import { micromark } from "micromark";
import type { Article } from "@/lib/blog";
import { saveArticle } from "./actions";

type Props = {
  initial: Article;
  slug?: string;
  version?: string;
  published?: boolean;
  showRebuild?: boolean;
};

export function ArticleEditor({
  initial,
  slug,
  version,
  published,
  showRebuild,
}: Props) {
  const [state, action, pending] = useActionState(saveArticle, {});
  const [article, setArticle] = useState(initial);
  const [preview, setPreview] = useState(false);
  const [address, setAddress] = useState(slug ?? "");
  const previewBody = useDeferredValue(article.body);

  function update(field: keyof Article, value: string) {
    setArticle((previous) => ({ ...previous, [field]: value }));
  }

  return (
    <form action={action} className="editor-form">
      {version && <input type="hidden" name="version" value={version} />}
      <label className="field">
        Título
        <input
          name="title"
          maxLength={180}
          required
          value={article.title}
          onChange={(event) => update("title", event.target.value)}
        />
      </label>
      <label className="field">
        Endereço do artigo
        <input
          name="slug"
          maxLength={100}
          pattern="[a-z0-9]+(-[a-z0-9]+)*"
          placeholder="meu-artigo"
          value={address}
          onChange={(event) => setAddress(event.target.value)}
          readOnly={Boolean(slug)}
          required
        />
      </label>
      <label className="field">
        Resumo
        <textarea
          name="description"
          rows={2}
          maxLength={400}
          value={article.description}
          onChange={(event) => update("description", event.target.value)}
        />
      </label>
      <div className="editor-fields">
        <label className="field">
          Autor
          <input
            name="author"
            maxLength={100}
            value={article.author}
            onChange={(event) => update("author", event.target.value)}
          />
        </label>
        <label className="field">
          Categoria
          <select
            name="category"
            value={article.category}
            onChange={(event) => update("category", event.target.value)}
          >
            <option>Guia</option>
            <option>Atualidade</option>
          </select>
        </label>
        <label className="field">
          Data
          <input
            name="date"
            type="date"
            required
            value={article.date}
            onChange={(event) => update("date", event.target.value)}
          />
        </label>
      </div>
      <label className="field">
        Texto em Markdown
        <textarea
          name="body"
          className="markdown-input"
          rows={14}
          maxLength={50_000}
          value={article.body}
          onChange={(event) => update("body", event.target.value)}
        />
      </label>
      <div className="editor-actions">
        <button
          type="button"
          className="secondary"
          aria-expanded={preview}
          onClick={() => setPreview(!preview)}
        >
          {preview ? "Fechar prévia" : "Visualizar prévia"}
        </button>
        <button
          type="submit"
          name="intent"
          value="save"
          className="secondary"
          disabled={pending}
        >
          Salvar rascunho
        </button>
        <button type="submit" name="intent" value="publish" disabled={pending}>
          Publicar no site
        </button>
        {published && (
          <button
            type="submit"
            name="intent"
            value="withdraw"
            formNoValidate
            className="secondary"
            disabled={pending}
          >
            Retirar do ar
          </button>
        )}
        {showRebuild && (
          <button
            type="submit"
            name="intent"
            value="rebuild"
            formNoValidate
            className="secondary"
            disabled={pending}
          >
            Solicitar nova geração
          </button>
        )}
      </div>
      {pending && <p role="status">Salvando…</p>}
      {state.error && (
        <p role="alert" className="form-error">
          {state.error}
        </p>
      )}
      {state.message && <p role="status">{state.message}</p>}
      {preview && (
        <section
          className="editor-card article-preview"
          aria-label="Prévia do artigo"
        >
          <h2>{article.title}</h2>
          <p>{article.description}</p>
          <div dangerouslySetInnerHTML={{ __html: micromark(previewBody) }} />
        </section>
      )}
    </form>
  );
}
