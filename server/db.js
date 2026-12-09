// Neon Postgres connection. Reads DATABASE_URL (Vercel's Neon integration sets it for you).
// The connection is created on first use, so importing this file never needs a database (e.g. during `vite build`).
import { neon } from "@neondatabase/serverless";

export function createNeonQuery() {
  let sql = null;
  return async function query(text, params = []) {
    if (!sql) {
      const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;
      if (!url) throw new Error("DATABASE_URL is not set. Add your Neon connection string (see .env.example).");
      sql = neon(url);
    }
    return sql.query(text, params); // -> array of row objects
  };
}
