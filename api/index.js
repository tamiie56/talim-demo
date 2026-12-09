// Vercel serverless entry: vercel.json rewrites every /api/* request here (the original URL is kept),
// and server/api.js answers it.
import { createApi } from "../server/api.js";
import { createNeonQuery } from "../server/db.js";

const api = createApi({ query: createNeonQuery() });

export default async function handler(req, res) {
  const handled = await api(req, res);
  if (!handled) { res.statusCode = 404; res.end(); }
}
