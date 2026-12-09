import { createApi } from "./api.js";
import { createNeonQuery } from "./db.js";

// Runs the API inside `npm run dev` and `npm run preview`, so one command starts everything.
// (On Vercel the same API runs from api/[...path].js.) Needs DATABASE_URL, see .env.example.
export default function talimApi() {
  const api = createApi({ query: createNeonQuery() });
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
