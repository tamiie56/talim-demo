// Vercel serverless entry: every /api/* request lands here and is answered by server/api.js.
import { createApi } from "../server/api.js";
import { createNeonQuery } from "../server/db.js";

const api = createApi({ query: createNeonQuery() });

export default async function handler(req, res) {
  const handled = await api(req, res);
  if (!handled) { res.statusCode = 404; res.end(); }
}
