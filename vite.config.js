import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import talimApi from "./server/vite-plugin.js";

export default defineConfig({
  plugins: [react(), talimApi()], // talimApi() runs the API (accounts, links, ...) inside the dev and preview servers
});
