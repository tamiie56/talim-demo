// Production server: `npm run build` then `npm start`. Serves the built site (dist/) and the API from one process.
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createApi } from "./api.js";
import { createNeonQuery } from "./db.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dist = path.join(root, "dist");
const PORT = Number(process.env.PORT) || 3000;
const HOST = process.env.HOST || "0.0.0.0";
const api = createApi({ query: createNeonQuery() }); // needs DATABASE_URL

const TYPES = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json",
  ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp", ".gif": "image/gif",
  ".ico": "image/x-icon", ".woff": "font/woff", ".woff2": "font/woff2", ".mp4": "video/mp4", ".webm": "video/webm", ".txt": "text/plain; charset=utf-8",
};

if (!fs.existsSync(path.join(dist, "index.html"))) {
  console.error("dist/ not found. Run `npm run build` first.");
  process.exit(1);
}

http.createServer(async (req, res) => {
  try {
    if (await api(req, res)) return;
    if (req.method !== "GET" && req.method !== "HEAD") { res.writeHead(405); return res.end(); }
    const pathname = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
    let target = path.join(dist, pathname);
    if (!target.startsWith(dist)) { res.writeHead(403); return res.end(); } // no ../ tricks
    if (!fs.existsSync(target) || fs.statSync(target).isDirectory()) target = path.join(dist, "index.html"); // single-page app: any other URL -> the app
    const ext = path.extname(target).toLowerCase();
    res.writeHead(200, {
      "Content-Type": TYPES[ext] || "application/octet-stream",
      "Cache-Control": pathname.startsWith("/assets/") ? "public, max-age=31536000, immutable" : "no-cache",
    });
    if (req.method === "HEAD") return res.end();
    fs.createReadStream(target).pipe(res);
  } catch (e) {
    console.error("[talim]", e);
    res.writeHead(500); res.end("Server error");
  }
}).listen(PORT, HOST, () => console.log(`Talim running on http://localhost:${PORT}  (database: Neon)`));
