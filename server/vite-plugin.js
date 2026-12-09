import path from "node:path";
import { createApi } from "./api.js";

// Runs the API inside `npm run dev` and `npm run preview`, so one command starts everything.
export default function talimApi() {
  const file = path.resolve(process.cwd(), process.env.TALIM_DATA || "server/data/db.json");
  const api = createApi({ file });
  const middleware = (req, res, next) => {
    if (!req.url.startsWith("/api/")) return next();
    api(req, res).catch(next);
  };
  return {
    name: "talim-api",
    configureServer(server) { server.middlewares.use(middleware); },
    configurePreviewServer(server) { server.middlewares.use(middleware); },
  };
}
