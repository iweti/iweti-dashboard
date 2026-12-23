import { defineConfig } from "astro/config";
import node from "@astrojs/node";
import vercel from "@astrojs/vercel";

const vercelBuild = process.env.IWETI_BUILD_TARGET === "vercel";

export default defineConfig({
  adapter: vercelBuild ? vercel() : node({ mode: "standalone" }),
  outDir: vercelBuild ? "./.vercel/astro-build" : "./dist",
  output: "server",
  server: { host: "127.0.0.1", port: 3000 },
  security: {
    allowedDomains: [
      { protocol: "http", hostname: "127.0.0.1" },
      { protocol: "http", hostname: "localhost" },
    ],
  },
  devToolbar: { enabled: false },
});
