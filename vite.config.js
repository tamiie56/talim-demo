import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import talimApi from "./server/vite-plugin.js";

export default defineConfig(({ mode }) => {
  // let the dev/preview API read DATABASE_URL from .env (real environment variables win)
  const env = loadEnv(mode, process.cwd(), "");
  for (const k of ["DATABASE_URL", "POSTGRES_URL", "TRUST_PROXY", "BLOB_READ_WRITE_TOKEN"]) if (env[k] && !process.env[k]) process.env[k] = env[k];
  return {
    plugins: [react(), talimApi()], // talimApi() runs the API (accounts, links, ...) inside the dev and preview servers
  };
});
