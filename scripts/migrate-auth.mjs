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
  for (const file of ["auth-schema.sql", "blog-schema.sql"]) {
    const sql = await readFile(new URL(file, import.meta.url), "utf8");
    await database.query(sql);
  }
  console.log("Tabelas de autenticação e blog atualizadas.");
} finally {
  await database.end();
}
