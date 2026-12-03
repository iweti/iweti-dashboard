import { readFileSync } from "node:fs";
import { Client } from "pg";
import {
  hashPassword,
  normalizeEmail,
  validPassword,
} from "../src/lib/credentials.ts";

const usage = "Uso: npm run db:create-user -- e-mail";
const args = process.argv.slice(2);

async function createUser() {
  const email = normalizeEmail(args[0]);
  if (!email) throw new Error("Informe um endereço de e-mail válido.");

  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("Configure DATABASE_URL.");

  const password = readFileSync(0, "utf8").replace(/\r?\n$/, "");
  if (!validPassword(password)) {
    throw new Error("Use uma senha entre 8 e 128 caracteres.");
  }
  const passwordHash = await hashPassword(password);
  const database = new Client({
    connectionString,
    connectionTimeoutMillis: 5_000,
  });

  try {
    await database.connect();
    const result = await database.query(
      "INSERT INTO public.dashboard_users (email, password_hash) VALUES ($1, $2) ON CONFLICT (email) DO NOTHING",
      [email, passwordHash],
    );
    if (result.rowCount === 0) {
      throw new Error("Já existe uma conta com esse e-mail.");
    }
  } catch (error) {
    if (error.code) {
      throw new Error(
        "Não foi possível criar a conta. Confira a conexão, as permissões e o esquema do banco.",
      );
    }
    throw error;
  } finally {
    await database.end();
  }

  console.log("Conta criada para " + email + ".");
}

if (args.length === 1 && args[0] === "--help") {
  console.log(usage);
  console.log("Informe a senha pela entrada padrão.");
} else if (args.length !== 1 || process.stdin.isTTY) {
  console.error(usage);
  console.error("Informe a senha pela entrada padrão.");
  process.exitCode = 1;
} else {
  try {
    await createUser();
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
