import "server-only";
import { createAuthConfig } from "./auth-config";
import { createAuth } from "./auth-session";

type Auth = ReturnType<typeof createAuth>;

let auth: Auth | undefined;

export function getAuth() {
  return (auth ??= createAuth(createAuthConfig()));
}
