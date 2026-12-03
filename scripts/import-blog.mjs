import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { Client } from "pg";
import { parse } from "yaml";

const directory = process.argv[2] ?? "../iweti-portfolio/src/content/blog";
const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error("Configure DATABASE_URL.");

const files = (await readdir(directory))
  .filter((file) => file.endsWith(".md"))
  .sort();
if (files.length === 0) throw new Error("Nenhum artigo Markdown encontrado.");
const posts = await Promise.all(
  files.map(async (file) => {
    const source = await readFile(join(directory, file), "utf8");
    const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/.exec(source);
    if (!match) throw new Error(`Metadados ausentes em ${file}.`);
    const { title, description, date, author, category } = parse(match[1]);
    const slug = file.slice(0, -3);
    const body = match[2].trim();
    const parsedDate = new Date(date + "T00:00:00Z");
    const fields = [title, description, author, body];
    const limits = [180, 400, 100, 50_000];
    if (
      !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) ||
      slug.length > 100 ||
      slug === "novo" ||
      fields.some(
        (field, index) =>
          typeof field !== "string" ||
          !field.trim() ||
          field.length > limits[index],
      ) ||
      !["Guia", "Atualidade"].includes(category) ||
      !Number.isFinite(parsedDate.valueOf()) ||
      parsedDate.toISOString().slice(0, 10) !== date
    ) {
      throw new Error(`Dados inválidos em ${file}.`);
    }
    return {
      slug,
      article: { title, description, date, author, category, body },
    };
  }),
);

const database = new Client({
  connectionString,
  connectionTimeoutMillis: 5000,
});
try {
  await database.connect();
  await database.query("BEGIN");
  let inserted = 0;
  for (const { slug, article } of posts) {
    const result = await database.query(
      `INSERT INTO public.dashboard_blog_posts (slug, draft, published, published_version, publication_at)
       VALUES ($1, $2, $2, gen_random_uuid(), now()) ON CONFLICT (slug) DO NOTHING`,
      [slug, article],
    );
    inserted += result.rowCount;
  }
  await database.query("COMMIT");
  console.log(
    `${inserted} artigo(s) importado(s). ${posts.length - inserted} já cadastrado(s).`,
  );
} finally {
  await database.end();
}
