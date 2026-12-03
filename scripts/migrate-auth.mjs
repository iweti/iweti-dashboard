import { readFile } from "node:fs/promises";
import { Client } from "pg";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error("Configure DATABASE_URL.");

const sql = await readFile(
  new URL("./auth-schema.sql", import.meta.url),
  "utf8",
);
const database = new Client({
  connectionString,
  connectionTimeoutMillis: 5_000,
});
try {
  await database.connect();
  await database.query(sql);
  console.log("Tabelas de autenticação atualizadas.");
} finally {
  await database.end();
}
