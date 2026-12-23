import { getSecret } from "astro:env/server";
import { Pool } from "pg";

let pool: Pool | undefined;

export function database() {
  const connectionString = getSecret("DATABASE_URL");
  if (!connectionString) throw new Error("Configure DATABASE_URL.");
  return (pool ??= new Pool({
    connectionString,
    connectionTimeoutMillis: 5_000,
    max: 5,
  }));
}
