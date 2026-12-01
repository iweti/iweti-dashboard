import "server-only";
import { betterAuth } from "better-auth";
import { createAuthConfig } from "./auth-config";

type Auth = ReturnType<typeof betterAuth<ReturnType<typeof createAuthConfig>>>;

let auth: Auth | undefined;

export function getAuth() {
  return (auth ??= betterAuth(createAuthConfig()));
}
