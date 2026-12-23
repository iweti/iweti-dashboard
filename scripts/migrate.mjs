import { readFile } from "node:fs/promises";
import { Client } from "pg";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error("Configure DATABASE_URL.");

const database = new Client({
  connectionString,
  connectionTimeoutMillis: 5_000,
});
try {
  await database.connect();
  const sql = await readFile(
    new URL("blog-schema.sql", import.meta.url),
    "utf8",
  );
  await database.query(sql);
  console.log("Tabelas do blog atualizadas.");
} finally {
  await database.end();
}
