import { getMigrations } from "better-auth/db/migration";
import { createAuthConfig } from "../src/lib/auth-config.ts";

const options = createAuthConfig();
try {
  const { runMigrations } = await getMigrations(options);
  await runMigrations();
  console.log("Tabelas de autenticação atualizadas.");
} finally {
  await options.database.end();
}
