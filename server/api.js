// Talim API: accounts, login sessions, parent <-> student links, purchases, goals and notices.
// Data lives in Neon Postgres (see schema.js). `query(text, params)` is passed in by the caller
// (server/db.js on Vercel / locally), so this file works on any host and can be tested with any Postgres.
import crypto from "node:crypto";
import { promisify } from "node:util";
import { courses } from "../src/data/courses.js";
import { categories } from "../src/data/categories.js";
import { SCHEMA, LAST_TABLE } from "./schema.js";

const scrypt = promisify(crypto.scrypt);
const COOKIE = "talim_sid";
const SESSION_DAYS = 30;
const CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no 0/O/1/I
const CLASS_SLUGS = new Set(categories.map((c) => c.slug));
const UNIQUE_VIOLATION = "23505";

class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
const fail = (status, message) => { throw new HttpError(status, message); };

// ---------- small helpers ----------
const newId = (p) => `${p}_${crypto.randomBytes(9).toString("hex")}`;
const nowIso = () => new Date().toISOString();
const iso = (v) => (v == null ? v : new Date(v).toISOString());
const sha = (s) => crypto.createHash("sha256").update(s).digest("hex");
const BN_DIGITS = "০১২৩৪৫৬৭৮৯";
const latin = (s) => String(s ?? "").replace(/[০-৯]/g, (d) => BN_DIGITS.indexOf(d));

function parseIdent(raw) {
  const v = latin(raw).trim();
  if (v.length > 120) return null;
  if (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) return { type: "email", value: v.toLowerCase() };
  const m = v.replace(/[\s-]/g, "").match(/^(?:\+?88)?(01[3-9]\d{8})$/);
  if (m) return { type: "phone", value: m[1] };
  return null;
}
function normCode(raw) {
  const s = String(raw ?? "").toUpperCase().replace(/[^A-Z0-9]/g, "");
  const body = s.length === 8 && s.startsWith("TL") ? s.slice(2) : s;
  return body ? `TL-${body}` : "";
}
const cleanName = (v) => String(v ?? "").trim().replace(/\s+/g, " ");

async function hashPw(password, saltHex) {
  const salt = saltHex || crypto.randomBytes(16).toString("hex");
  const key = await scrypt(password, Buffer.from(salt, "hex"), 64);
  return `s1:${salt}:${key.toString("hex")}`;
}
async function checkPw(password, stored) {
  const [v, salt, hash] = String(stored).split(":");
  if (v !== "s1" || !salt || !hash) return false;
  const key = await scrypt(password, Buffer.from(salt, "hex"), 64);
  const want = Buffer.from(hash, "hex");
  return key.length === want.length && crypto.timingSafeEqual(key, want);
}
let dummyHash = null; // so "no such account" takes as long as "wrong password"
const getDummy = () => (dummyHash ??= hashPw("not-a-real-password"));

// ---------- row -> object (same shapes the pages already use) ----------
const userRow = (r) => ({
  id: r.id, role: r.role, name: r.name, ident: r.ident, identType: r.ident_type, hash: r.hash, phone: r.phone || "",
  classSlug: r.class_slug || undefined, school: r.school || "", code: r.code || undefined, prefs: r.prefs || undefined,
  createdAt: iso(r.created_at), lastActiveAt: iso(r.last_active_at),
});
const linkRow = (r) => ({ id: r.id, parentId: r.parent_id, studentId: r.student_id, iso: iso(r.created_at) });
const purchaseRow = (r) => ({ id: r.id, parentId: r.parent_id, studentId: r.student_id, courseId: r.course_id, price: Number(r.price), date: iso(r.created_at) });
const noticeRow = (r) => ({ id: r.id, userId: r.user_id, iso: iso(r.created_at), read: r.read, title: r.title, body: r.body, vars: r.vars || undefined });

// what other people may see of a user
const selfUser = (u) => ({ id: u.id, role: u.role, name: u.name, ident: u.ident, identType: u.identType, phone: u.phone || "", classSlug: u.classSlug, school: u.school || "", code: u.code, prefs: u.prefs, createdAt: u.createdAt, lastActiveAt: u.lastActiveAt });
const publicUser = (u) => (u.role === "student"
  ? { id: u.id, role: u.role, name: u.name, classSlug: u.classSlug, school: u.school || "", code: u.code, lastActiveAt: u.lastActiveAt }
  : { id: u.id, role: u.role, name: u.name });

// ---------- routes ----------
export function createApi({ query }) {
  const routes = new Map();
  const route = (method, p, opts, fn) => routes.set(`${method} ${p}`, { fn: fn || opts, auth: fn ? opts.auth !== false : true, role: fn ? opts.role : undefined });

  // create the tables the first time (one cheap check per cold start afterwards)
  let ready = null;
  const ensureSchema = () => (ready ??= (async () => {
    const exists = async () => (await query("SELECT to_regclass($1) AS t", [`public.${LAST_TABLE}`]))[0]?.t;
    if (await exists()) return;
    try { for (const stmt of SCHEMA) await query(stmt); } catch (e) { if (!(await exists())) throw e; } // another instance may be creating them at the same moment
  })().catch((e) => { ready = null; throw e; }));

  // rate limit kept in the database, so it holds across serverless instances
  async function allow(key, max, windowMs) {
    const t = Date.now();
    const rows = await query(
      `INSERT INTO rate_limits (key, n, reset_at) VALUES ($1, 1, $2)
       ON CONFLICT (key) DO UPDATE SET
         n = CASE WHEN rate_limits.reset_at < $3 THEN 1 ELSE rate_limits.n + 1 END,
         reset_at = CASE WHEN rate_limits.reset_at < $3 THEN $2 ELSE rate_limits.reset_at END
       RETURNING n`,
      [key, t + windowMs, t],
    );
    if (Math.random() < 0.02) query("DELETE FROM rate_limits WHERE reset_at < $1", [t]).catch(() => {}); // tidy old rows now and then
    return rows[0].n <= max;
  }

  async function notify(userId, n) {
    await query(
      "INSERT INTO notices (id, user_id, title, body, vars) VALUES ($1, $2, $3, $4, $5::jsonb)",
      [newId("n"), userId, n.title, n.body, JSON.stringify(n.vars || {})],
    );
    await query( // keep the newest 200 per user
      "DELETE FROM notices WHERE user_id = $1 AND seq NOT IN (SELECT seq FROM notices WHERE user_id = $1 ORDER BY seq DESC LIMIT 200)",
      [userId],
    );
  }

  // everything one user is allowed to know, in the shape the client store expects
  async function stateFor(me) {
    const [linkRows, requestRows] = await Promise.all([
      query("SELECT * FROM links WHERE parent_id = $1 OR student_id = $1 ORDER BY seq", [me.id]),
      query("SELECT * FROM requests WHERE parent_id = $1 OR student_id = $1 ORDER BY seq", [me.id]),
    ]);
    const links = linkRows.map(linkRow);
    const requests = requestRows.map((r) => ({ ...linkRow(r) }));
    const otherIds = new Set([...links, ...requests].flatMap((x) => [x.parentId, x.studentId]));
    otherIds.delete(me.id);
    const kids = me.role === "parent" ? [...otherIds].filter((id) => links.some((l) => l.studentId === id)) : [];
    const [others, purchases, goals, notices] = await Promise.all([
      otherIds.size ? query("SELECT * FROM users WHERE id = ANY($1::text[])", [[...otherIds]]) : [],
      me.role === "parent"
        ? query("SELECT * FROM purchases WHERE parent_id = $1 OR student_id = ANY($2::text[]) ORDER BY seq DESC", [me.id, kids])
        : query("SELECT * FROM purchases WHERE student_id = $1 ORDER BY seq DESC", [me.id]),
      query("SELECT student_id, minutes FROM goals WHERE student_id = ANY($1::text[])", [[me.id, ...kids]]),
      query("SELECT * FROM notices WHERE user_id = $1 ORDER BY seq DESC LIMIT 200", [me.id]),
    ]);
    return {
      me: selfUser(me),
      users: [selfUser(me), ...others.map(userRow).map(publicUser)],
      links,
      requests,
      purchases: purchases.map(purchaseRow),
      goals: Object.fromEntries(goals.map((g) => [g.student_id, g.minutes])),
      notices: notices.map(noticeRow),
    };
  }

  const ipOf = (req) => ((process.env.TRUST_PROXY === "1" || process.env.VERCEL) && req.headers["x-forwarded-for"]
    ? String(req.headers["x-forwarded-for"]).split(",")[0].trim()
    : req.socket?.remoteAddress || "?");

  const startSession = async (res, req, userId) => {
    const t = Date.now();
    await query("DELETE FROM sessions WHERE user_id = $1 AND expires_at < $2", [userId, t]);
    await query( // at most 10 live logins per account
      "DELETE FROM sessions WHERE id IN (SELECT id FROM sessions WHERE user_id = $1 ORDER BY created_at DESC OFFSET 9)",
      [userId],
    );
    const token = crypto.randomBytes(32).toString("base64url");
    await query("INSERT INTO sessions (id, user_id, expires_at) VALUES ($1, $2, $3)", [sha(token), userId, t + SESSION_DAYS * 864e5]);
    const secure = req.socket?.encrypted || req.headers["x-forwarded-proto"] === "https";
    res.setHeader("Set-Cookie", `${COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${SESSION_DAYS * 86400}${secure ? "; Secure" : ""}`);
  };
  const cookieOf = (req) => {
    for (const part of String(req.headers.cookie || "").split(";")) {
      const i = part.indexOf("=");
      if (i > 0 && part.slice(0, i).trim() === COOKIE) return decodeURIComponent(part.slice(i + 1).trim());
    }
    return "";
  };
  const userOf = async (req) => {
    const token = cookieOf(req);
    if (!token) return null;
    const rows = await query(
      "SELECT u.* FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.id = $1 AND s.expires_at > $2",
      [sha(token), Date.now()],
    );
    return rows[0] ? userRow(rows[0]) : null;
  };

  // ----- accounts -----
  route("POST", "/signup", { auth: false }, async ({ body, req, res }) => {
    if (!(await allow(`signup|${ipOf(req)}`, 20, 3600e3))) fail(429, "Too many attempts. Please wait a few minutes and try again.");
    const role = body.role;
    if (role !== "student" && role !== "parent") fail(400, "Choose student or parent.");
    const name = cleanName(body.name);
    if (name.length < 2 || name.length > 60) fail(400, "Enter your full name.");
    const id = parseIdent(body.ident);
    if (!id) fail(400, "Enter a valid email or Bangladeshi mobile number.");
    const password = typeof body.password === "string" ? body.password : "";
    if (password.length < 6 || password.length > 128) fail(400, "Password must be at least 6 characters.");
    const taken = "An account with this email or phone already exists. Try logging in.";
    if ((await query("SELECT 1 FROM users WHERE ident = $1", [id.value])).length) fail(409, taken);
    const hash = await hashPw(password);
    const userId = newId("u");
    let classSlug = null, school = "", code = null;
    if (role === "student") {
      classSlug = CLASS_SLUGS.has(body.classSlug) ? body.classSlug : "ssc";
      school = cleanName(body.school).slice(0, 80);
      do { code = `TL-${Array.from({ length: 6 }, () => CODE_CHARS[crypto.randomInt(CODE_CHARS.length)]).join("")}`; }
      while ((await query("SELECT 1 FROM users WHERE code = $1", [code])).length);
    }
    let row;
    try {
      [row] = await query(
        `INSERT INTO users (id, role, name, ident, ident_type, hash, phone, class_slug, school, code)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING *`,
        [userId, role, name, id.value, id.type, hash, id.type === "phone" ? id.value : "", classSlug, school, code],
      );
    } catch (e) {
      if (e.code === UNIQUE_VIOLATION) fail(409, taken); // taken while hashing
      throw e;
    }
    await startSession(res, req, userId);
    return { user: selfUser(userRow(row)) };
  });

  route("POST", "/login", { auth: false }, async ({ body, req, res }) => {
    const wrong = "Wrong email/phone or password.";
    const id = parseIdent(body.ident);
    const password = typeof body.password === "string" ? body.password : "";
    const key = `login|${ipOf(req)}|${id?.value || "-"}`;
    if (!(await allow(key, 8, 600e3))) fail(429, "Too many attempts. Please wait a few minutes and try again.");
    const found = id ? (await query("SELECT * FROM users WHERE ident = $1", [id.value]))[0] : null;
    const user = found ? userRow(found) : null;
    const okPw = user ? await checkPw(password, user.hash) : (await checkPw(password, await getDummy()), false);
    if (!user || !okPw) fail(401, wrong);
    if (body.role && body.role !== user.role) {
      fail(403, user.role === "parent" ? "This is a parent account. Choose Parent above and try again." : "This is a student account. Choose Student above and try again.");
    }
    await query("DELETE FROM rate_limits WHERE key = $1", [key]);
    const [row] = await query("UPDATE users SET last_active_at = now() WHERE id = $1 RETURNING *", [user.id]);
    await startSession(res, req, user.id);
    return { user: selfUser(userRow(row)) };
  });

  route("POST", "/logout", { auth: false }, async ({ req, res }) => {
    const token = cookieOf(req);
    if (token) await query("DELETE FROM sessions WHERE id = $1", [sha(token)]);
    res.setHeader("Set-Cookie", `${COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`);
    return { ok: true };
  });

  route("GET", "/state", ({ user }) => stateFor(user));

  route("PATCH", "/profile", async ({ user, body }) => {
    const set = {}; // column -> value
    if (body.name !== undefined) {
      const n = cleanName(body.name);
      if (n.length < 2 || n.length > 60) fail(400, "Enter your full name.");
      set.name = n;
    }
    if (body.phone !== undefined) {
      const p = String(body.phone).trim();
      if (!/^[+\d\s-]{0,20}$/.test(p)) fail(400, "Enter a valid email or Bangladeshi mobile number.");
      set.phone = p;
    }
    if (user.role === "student") {
      if (body.classSlug !== undefined && CLASS_SLUGS.has(body.classSlug)) set.class_slug = body.classSlug;
      if (body.school !== undefined) set.school = cleanName(body.school).slice(0, 80);
    }
    if (body.prefs !== undefined) {
      const p = body.prefs;
      const ok = p && typeof p === "object" && !Array.isArray(p) && Object.keys(p).length <= 20
        && Object.entries(p).every(([k, v]) => k.length <= 40 && typeof v === "boolean");
      if (ok) set.prefs = JSON.stringify(p);
    }
    const cols = Object.keys(set);
    if (!cols.length) return { user: selfUser(user) };
    const assigns = cols.map((c, i) => `${c} = $${i + 2}${c === "prefs" ? "::jsonb" : ""}`).join(", "); // column names come from the list above, never from the request
    const [row] = await query(`UPDATE users SET ${assigns} WHERE id = $1 RETURNING *`, [user.id, ...cols.map((c) => set[c])]);
    return { user: selfUser(userRow(row)) };
  });

  route("POST", "/touch", { role: "student" }, async ({ user }) => {
    await query("UPDATE users SET last_active_at = now() WHERE id = $1 AND last_active_at < now() - interval '30 seconds'", [user.id]);
    return { ok: true };
  });

  // ----- parent <-> student link -----
  const pairExists = async (table, parentId, studentId) =>
    (await query(`SELECT 1 FROM ${table} WHERE parent_id = $1 AND student_id = $2`, [parentId, studentId])).length > 0;

  route("POST", "/links/lookup", { role: "parent" }, async ({ user, body }) => {
    if (!(await allow(`lookup|${user.id}`, 30, 600e3))) fail(429, "Too many attempts. Please wait a few minutes and try again.");
    const code = normCode(body.code);
    const found = code ? (await query("SELECT * FROM users WHERE role = 'student' AND code = $1", [code]))[0] : null;
    if (!found) fail(404, "No student found with this ID. Check the ID and try again.");
    const student = userRow(found);
    if (await pairExists("links", user.id, student.id)) fail(409, "This student is already linked to your account.");
    if (await pairExists("requests", user.id, student.id)) fail(409, "You already sent a request to this student. Waiting for their approval.");
    return { student: publicUser(student) };
  });

  route("POST", "/links/request", { role: "parent" }, async ({ user, body }) => {
    const student = (await query("SELECT id FROM users WHERE id = $1 AND role = 'student'", [String(body.studentId ?? "")]))[0];
    if (!student) fail(404, "No student found with this ID. Check the ID and try again.");
    if (await pairExists("links", user.id, student.id)) fail(409, "This student is already linked to your account.");
    if (await pairExists("requests", user.id, student.id)) fail(409, "You already sent a request to this student. Waiting for their approval.");
    try {
      await query("INSERT INTO requests (id, parent_id, student_id) VALUES ($1, $2, $3)", [newId("r"), user.id, student.id]);
    } catch (e) {
      if (e.code === UNIQUE_VIOLATION) fail(409, "You already sent a request to this student. Waiting for their approval.");
      throw e;
    }
    await notify(student.id, { title: "New parent request", body: "{name} wants to link to your account as your parent. Approve or decline it on the Family page.", vars: { name: user.name } });
    return { ok: true };
  });

  route("POST", "/links/cancel", { role: "parent" }, async ({ user, body }) => {
    await query("DELETE FROM requests WHERE id = $1 AND parent_id = $2", [String(body.requestId ?? ""), user.id]);
    return { ok: true };
  });

  route("POST", "/links/respond", { role: "student" }, async ({ user, body }) => {
    const [r] = await query("DELETE FROM requests WHERE id = $1 AND student_id = $2 RETURNING *", [String(body.requestId ?? ""), user.id]);
    if (!r) fail(404, "This request is no longer there.");
    const accept = body.accept === true;
    if (accept) await query("INSERT INTO links (id, parent_id, student_id) VALUES ($1, $2, $3) ON CONFLICT (parent_id, student_id) DO NOTHING", [newId("l"), r.parent_id, user.id]);
    await notify(r.parent_id, accept
      ? { title: "{name} accepted your request", body: "You can now see {name}'s progress and buy courses for them.", vars: { name: user.name } }
      : { title: "{name} declined your request", body: "{name} did not accept the link request. Check the Student ID with them and try again.", vars: { name: user.name } });
    return { ok: true };
  });

  route("POST", "/links/unlink", async ({ user, body }) => {
    const otherId = String(body.otherId ?? "");
    const parentId = user.role === "parent" ? user.id : otherId;
    const studentId = user.role === "student" ? user.id : otherId;
    const removed = await query("DELETE FROM links WHERE parent_id = $1 AND student_id = $2 RETURNING id", [parentId, studentId]);
    if (!removed.length) return { ok: true };
    if (user.role === "student") {
      await notify(parentId, { title: "{name} unlinked your account", body: "{name} removed the link, so you can no longer see their progress. You can send a new request any time.", vars: { name: user.name } });
    } else {
      await notify(studentId, { title: "A parent unlinked from your account", body: "{name} is no longer linked to your account.", vars: { name: user.name } });
    }
    return { ok: true };
  });

  // ----- parent actions on a linked child -----
  const linkedChild = async (user, studentId) => {
    if (!(await pairExists("links", user.id, String(studentId ?? "")))) fail(403, "This student is not linked to your account.");
  };

  route("POST", "/purchases", { role: "parent" }, async ({ user, body }) => {
    await linkedChild(user, body.studentId);
    const course = courses.find((c) => c.id === body.courseId);
    if (!course) fail(404, "This course was not found.");
    const already = "This course is already in your child's account.";
    if ((await query("SELECT 1 FROM purchases WHERE student_id = $1 AND course_id = $2", [body.studentId, course.id])).length) fail(409, already);
    try {
      // the price comes from the course list here, never from the browser
      await query("INSERT INTO purchases (id, parent_id, student_id, course_id, price) VALUES ($1, $2, $3, $4, $5)", [newId("p"), user.id, body.studentId, course.id, course.price]);
    } catch (e) {
      if (e.code === UNIQUE_VIOLATION) fail(409, already);
      throw e;
    }
    await notify(body.studentId, { title: "A new course is ready", body: "{parent} added {course} to your account.", vars: { parent: user.name, course: course.title } });
    return { ok: true };
  });

  route("POST", "/goal", { role: "parent" }, async ({ user, body }) => {
    await linkedChild(user, body.studentId);
    const min = Number(body.min);
    if (!Number.isInteger(min) || min < 5 || min > 300) fail(400, "Pick a goal between 5 and 300 minutes.");
    await query("INSERT INTO goals (student_id, minutes) VALUES ($1, $2) ON CONFLICT (student_id) DO UPDATE SET minutes = EXCLUDED.minutes", [body.studentId, min]);
    return { ok: true };
  });

  route("POST", "/notices/read", async ({ user, body }) => {
    if (typeof body.id === "string" && body.id) await query("UPDATE notices SET read = true WHERE user_id = $1 AND id = $2", [user.id, body.id]); // one notice
    else await query("UPDATE notices SET read = true WHERE user_id = $1 AND read = false", [user.id]); // all of them
    return { ok: true };
  });

  route("GET", "/health", { auth: false }, () => ({ ok: true }));

  // ----- request handling -----
  const readBody = async (req) => {
    if (req.body !== undefined && req.body !== null) { // some hosts (Vercel) have already read the body
      let b = req.body;
      if (Buffer.isBuffer(b)) b = b.toString("utf8");
      if (typeof b === "string") { try { b = b ? JSON.parse(b) : {}; } catch (e) { throw new HttpError(400, "Something went wrong. Please try again."); } }
      return b && typeof b === "object" && !Array.isArray(b) ? b : {};
    }
    return new Promise((resolve, reject) => {
      let size = 0; const chunks = [];
      req.on("data", (c) => { size += c.length; if (size > 32768) { reject(new HttpError(413, "That request is too large.")); req.destroy(); } else chunks.push(c); });
      req.on("end", () => {
        if (!chunks.length) return resolve({});
        try { const b = JSON.parse(Buffer.concat(chunks).toString("utf8")); resolve(b && typeof b === "object" && !Array.isArray(b) ? b : {}); } catch (e) { reject(new HttpError(400, "Something went wrong. Please try again.")); }
      });
      req.on("error", reject);
    });
  };
  const send = (res, status, obj) => {
    const data = JSON.stringify(obj);
    res.writeHead(status, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff", "Content-Length": Buffer.byteLength(data) });
    res.end(data);
  };

  // returns true when the request was for /api (and is answered)
  return async function handle(req, res) {
    const url = new URL(req.url, "http://localhost");
    if (!url.pathname.startsWith("/api/")) return false;
    try {
      const r = routes.get(`${req.method} ${url.pathname.slice(4)}`);
      if (!r) fail(404, "Not found.");
      if (req.method !== "GET") { // block other websites from posting to the API with the visitor's cookie
        const origin = req.headers.origin;
        if (origin && new URL(origin).host !== req.headers.host) fail(403, "Not allowed.");
      }
      await ensureSchema();
      const user = await userOf(req);
      if (r.auth && !user) fail(401, "Please log in again.");
      if (r.role && user.role !== r.role) fail(403, "Not allowed.");
      const body = req.method === "GET" ? {} : await readBody(req);
      send(res, 200, await r.fn({ req, res, user, body }));
    } catch (e) {
      if (e instanceof HttpError) return send(res, e.status, { error: e.message }), true;
      console.error("[talim] error:", e);
      send(res, 500, { error: "Something went wrong on the server. Please try again." });
    }
    return true;
  };
}
