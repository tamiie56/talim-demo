// Talim API: accounts, login sessions, parent <-> student links, purchases, goals and notices.
// Plain Node (no extra packages). Data is kept in one JSON file; swap `load`/`save` for a real database later.
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { promisify } from "node:util";
import { courses } from "../src/data/courses.js";
import { categories } from "../src/data/categories.js";

const scrypt = promisify(crypto.scrypt);
const COOKIE = "talim_sid";
const SESSION_DAYS = 30;
const CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no 0/O/1/I
const CLASS_SLUGS = new Set(categories.map((c) => c.slug));

class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
const fail = (status, message) => { throw new HttpError(status, message); };

// ---------- storage ----------
const emptyDb = () => ({ users: [], sessions: [], links: [], requests: [], purchases: [], goals: {}, notices: [] });

function load(file) {
  if (!fs.existsSync(file)) return emptyDb();
  try {
    return { ...emptyDb(), ...JSON.parse(fs.readFileSync(file, "utf8")) };
  } catch (e) {
    const backup = `${file}.corrupt-${Date.now()}`; // never overwrite a damaged file: keep it for a human to look at
    fs.renameSync(file, backup);
    console.error(`[talim] ${file} could not be read, moved to ${backup}. Starting with an empty database.`);
    return emptyDb();
  }
}
function save(file, db) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = `${file}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(db)); // write then rename, so a crash never leaves half a file
  fs.renameSync(tmp, file);
}

// ---------- small helpers ----------
const newId = (p) => `${p}_${crypto.randomBytes(9).toString("hex")}`;
const nowIso = () => new Date().toISOString();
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

const hits = new Map();
function allow(key, max, windowMs) {
  const t = Date.now();
  if (hits.size > 5000) for (const [k, h] of hits) if (h.reset < t) hits.delete(k);
  const h = hits.get(key);
  if (!h || h.reset < t) { hits.set(key, { n: 1, reset: t + windowMs }); return true; }
  h.n += 1;
  return h.n <= max;
}

// what other people may see of a user
const selfUser = (u) => ({ id: u.id, role: u.role, name: u.name, ident: u.ident, identType: u.identType, phone: u.phone || "", classSlug: u.classSlug, school: u.school || "", code: u.code, prefs: u.prefs, createdAt: u.createdAt, lastActiveAt: u.lastActiveAt });
const publicUser = (u) => (u.role === "student"
  ? { id: u.id, role: u.role, name: u.name, classSlug: u.classSlug, school: u.school || "", code: u.code, lastActiveAt: u.lastActiveAt }
  : { id: u.id, role: u.role, name: u.name });

function notify(db, userId, n) {
  db.notices.unshift({ id: newId("n"), userId, iso: nowIso(), read: false, ...n });
  let mine = 0;
  db.notices = db.notices.filter((x) => x.userId !== userId || ++mine <= 200); // keep the newest 200 per user
}

// everything one user is allowed to know, in the shape the client store expects
function stateFor(db, me) {
  const links = db.links.filter((l) => l.parentId === me.id || l.studentId === me.id);
  const requests = db.requests.filter((r) => r.parentId === me.id || r.studentId === me.id);
  const otherIds = new Set([...links, ...requests].flatMap((x) => [x.parentId, x.studentId]));
  otherIds.delete(me.id);
  const kids = me.role === "parent" ? [...otherIds].filter((id) => links.some((l) => l.studentId === id)) : [];
  return {
    me: selfUser(me),
    users: [selfUser(me), ...db.users.filter((u) => otherIds.has(u.id)).map(publicUser)],
    links,
    requests,
    purchases: db.purchases.filter((p) => (me.role === "parent" ? p.parentId === me.id || kids.includes(p.studentId) : p.studentId === me.id)),
    goals: Object.fromEntries(Object.entries(db.goals).filter(([id]) => id === me.id || kids.includes(id))),
    notices: db.notices.filter((n) => n.userId === me.id),
  };
}

// ---------- routes ----------
export function createApi({ file }) {
  const db = load(file);
  const routes = new Map();
  const route = (method, p, opts, fn) => routes.set(`${method} ${p}`, { fn: fn || opts, auth: fn ? opts.auth !== false : true, role: fn ? opts.role : undefined });
  const commit = () => save(file, db);

  const ipOf = (req) => (process.env.TRUST_PROXY === "1" && req.headers["x-forwarded-for"]
    ? String(req.headers["x-forwarded-for"]).split(",")[0].trim()
    : req.socket.remoteAddress || "?");

  const startSession = (res, req, userId) => {
    const t = Date.now();
    db.sessions = db.sessions.filter((s) => s.expiresAt > t);
    const mine = db.sessions.filter((s) => s.userId === userId);
    if (mine.length >= 10) { const drop = new Set(mine.slice(0, mine.length - 9).map((s) => s.id)); db.sessions = db.sessions.filter((s) => !drop.has(s.id)); }
    const token = crypto.randomBytes(32).toString("base64url");
    db.sessions.push({ id: sha(token), userId, createdAt: nowIso(), expiresAt: t + SESSION_DAYS * 864e5 });
    const secure = req.socket.encrypted || req.headers["x-forwarded-proto"] === "https";
    res.setHeader("Set-Cookie", `${COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${SESSION_DAYS * 86400}${secure ? "; Secure" : ""}`);
  };
  const cookieOf = (req) => {
    for (const part of String(req.headers.cookie || "").split(";")) {
      const i = part.indexOf("=");
      if (i > 0 && part.slice(0, i).trim() === COOKIE) return decodeURIComponent(part.slice(i + 1).trim());
    }
    return "";
  };
  const userOf = (req) => {
    const token = cookieOf(req);
    if (!token) return null;
    const s = db.sessions.find((x) => x.id === sha(token));
    if (!s || s.expiresAt < Date.now()) return null;
    return db.users.find((u) => u.id === s.userId) || null;
  };

  // ----- accounts -----
  route("POST", "/signup", { auth: false }, async ({ body, req, res }) => {
    if (!allow(`signup|${ipOf(req)}`, 20, 3600e3)) fail(429, "Too many attempts. Please wait a few minutes and try again.");
    const role = body.role;
    if (role !== "student" && role !== "parent") fail(400, "Choose student or parent.");
    const name = cleanName(body.name);
    if (name.length < 2 || name.length > 60) fail(400, "Enter your full name.");
    const id = parseIdent(body.ident);
    if (!id) fail(400, "Enter a valid email or Bangladeshi mobile number.");
    const password = typeof body.password === "string" ? body.password : "";
    if (password.length < 6 || password.length > 128) fail(400, "Password must be at least 6 characters.");
    const taken = "An account with this email or phone already exists. Try logging in.";
    if (db.users.some((u) => u.ident === id.value)) fail(409, taken);
    const hash = await hashPw(password);
    if (db.users.some((u) => u.ident === id.value)) fail(409, taken); // taken while hashing
    const user = {
      id: newId("u"), role, name, ident: id.value, identType: id.type, hash, phone: id.type === "phone" ? id.value : "",
      createdAt: nowIso(), lastActiveAt: nowIso(),
    };
    if (role === "student") {
      user.classSlug = CLASS_SLUGS.has(body.classSlug) ? body.classSlug : "ssc";
      user.school = cleanName(body.school).slice(0, 80);
      do { user.code = `TL-${Array.from({ length: 6 }, () => CODE_CHARS[crypto.randomInt(CODE_CHARS.length)]).join("")}`; } while (db.users.some((u) => u.code === user.code));
    }
    db.users.push(user);
    startSession(res, req, user.id);
    commit();
    return { user: selfUser(user) };
  });

  route("POST", "/login", { auth: false }, async ({ body, req, res }) => {
    const wrong = "Wrong email/phone or password.";
    const id = parseIdent(body.ident);
    const password = typeof body.password === "string" ? body.password : "";
    const key = `login|${ipOf(req)}|${id?.value || "-"}`;
    if (!allow(key, 8, 600e3)) fail(429, "Too many attempts. Please wait a few minutes and try again.");
    const user = id && db.users.find((u) => u.ident === id.value);
    const okPw = user ? await checkPw(password, user.hash) : (await checkPw(password, await getDummy()), false);
    if (!user || !okPw) fail(401, wrong);
    if (body.role && body.role !== user.role) {
      fail(403, user.role === "parent" ? "This is a parent account. Choose Parent above and try again." : "This is a student account. Choose Student above and try again.");
    }
    hits.delete(key);
    user.lastActiveAt = nowIso();
    startSession(res, req, user.id);
    commit();
    return { user: selfUser(user) };
  });

  route("POST", "/logout", { auth: false }, ({ req, res }) => {
    const token = cookieOf(req);
    if (token) { db.sessions = db.sessions.filter((s) => s.id !== sha(token)); commit(); }
    res.setHeader("Set-Cookie", `${COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`);
    return { ok: true };
  });

  route("GET", "/state", ({ user }) => stateFor(db, user));

  route("PATCH", "/profile", ({ user, body }) => {
    if (body.name !== undefined) {
      const n = cleanName(body.name);
      if (n.length < 2 || n.length > 60) fail(400, "Enter your full name.");
      user.name = n;
    }
    if (body.phone !== undefined) {
      const p = String(body.phone).trim();
      if (!/^[+\d\s-]{0,20}$/.test(p)) fail(400, "Enter a valid email or Bangladeshi mobile number.");
      user.phone = p;
    }
    if (user.role === "student") {
      if (body.classSlug !== undefined && CLASS_SLUGS.has(body.classSlug)) user.classSlug = body.classSlug;
      if (body.school !== undefined) user.school = cleanName(body.school).slice(0, 80);
    }
    if (body.prefs !== undefined) {
      const p = body.prefs;
      const ok = p && typeof p === "object" && !Array.isArray(p) && Object.keys(p).length <= 20
        && Object.entries(p).every(([k, v]) => k.length <= 40 && typeof v === "boolean");
      if (ok) user.prefs = p;
    }
    commit();
    return { user: selfUser(user) };
  });

  route("POST", "/touch", { role: "student" }, ({ user }) => {
    if (Date.now() - Date.parse(user.lastActiveAt || 0) > 30e3) { user.lastActiveAt = nowIso(); commit(); }
    return { ok: true };
  });

  // ----- parent <-> student link -----
  route("POST", "/links/lookup", { role: "parent" }, ({ user, body }) => {
    if (!allow(`lookup|${user.id}`, 30, 600e3)) fail(429, "Too many attempts. Please wait a few minutes and try again.");
    const code = normCode(body.code);
    const student = code && db.users.find((u) => u.role === "student" && u.code === code);
    if (!student) fail(404, "No student found with this ID. Check the ID and try again.");
    if (db.links.some((l) => l.parentId === user.id && l.studentId === student.id)) fail(409, "This student is already linked to your account.");
    if (db.requests.some((r) => r.parentId === user.id && r.studentId === student.id)) fail(409, "You already sent a request to this student. Waiting for their approval.");
    return { student: publicUser(student) };
  });

  route("POST", "/links/request", { role: "parent" }, ({ user, body }) => {
    const student = db.users.find((u) => u.id === body.studentId && u.role === "student");
    if (!student) fail(404, "No student found with this ID. Check the ID and try again.");
    if (db.links.some((l) => l.parentId === user.id && l.studentId === student.id)) fail(409, "This student is already linked to your account.");
    if (db.requests.some((r) => r.parentId === user.id && r.studentId === student.id)) fail(409, "You already sent a request to this student. Waiting for their approval.");
    db.requests.push({ id: newId("r"), parentId: user.id, studentId: student.id, iso: nowIso() });
    notify(db, student.id, { title: "New parent request", body: "{name} wants to link to your account as your parent. Approve or decline it on the Family page.", vars: { name: user.name } });
    commit();
    return { ok: true };
  });

  route("POST", "/links/cancel", { role: "parent" }, ({ user, body }) => {
    db.requests = db.requests.filter((r) => !(r.id === body.requestId && r.parentId === user.id));
    commit();
    return { ok: true };
  });

  route("POST", "/links/respond", { role: "student" }, ({ user, body }) => {
    const r = db.requests.find((x) => x.id === body.requestId && x.studentId === user.id);
    if (!r) fail(404, "This request is no longer there.");
    db.requests = db.requests.filter((x) => x.id !== r.id);
    const accept = body.accept === true;
    if (accept && !db.links.some((l) => l.parentId === r.parentId && l.studentId === user.id)) {
      db.links.push({ id: newId("l"), parentId: r.parentId, studentId: user.id, iso: nowIso() });
    }
    notify(db, r.parentId, accept
      ? { title: "{name} accepted your request", body: "You can now see {name}'s progress and buy courses for them.", vars: { name: user.name } }
      : { title: "{name} declined your request", body: "{name} did not accept the link request. Check the Student ID with them and try again.", vars: { name: user.name } });
    commit();
    return { ok: true };
  });

  route("POST", "/links/unlink", ({ user, body }) => {
    const parentId = user.role === "parent" ? user.id : body.otherId;
    const studentId = user.role === "student" ? user.id : body.otherId;
    if (!db.links.some((l) => l.parentId === parentId && l.studentId === studentId)) return { ok: true };
    db.links = db.links.filter((l) => !(l.parentId === parentId && l.studentId === studentId));
    const other = db.users.find((u) => u.id === body.otherId);
    if (user.role === "student") {
      notify(db, parentId, { title: "{name} unlinked your account", body: "{name} removed the link, so you can no longer see their progress. You can send a new request any time.", vars: { name: user.name } });
    } else {
      notify(db, studentId, { title: "A parent unlinked from your account", body: "{name} is no longer linked to your account.", vars: { name: user.name || other?.name || "" } });
    }
    commit();
    return { ok: true };
  });

  // ----- parent actions on a linked child -----
  const linkedChild = (user, studentId) => {
    if (!db.links.some((l) => l.parentId === user.id && l.studentId === studentId)) fail(403, "This student is not linked to your account.");
  };

  route("POST", "/purchases", { role: "parent" }, ({ user, body }) => {
    linkedChild(user, body.studentId);
    const course = courses.find((c) => c.id === body.courseId);
    if (!course) fail(404, "This course was not found.");
    if (db.purchases.some((p) => p.studentId === body.studentId && p.courseId === course.id)) fail(409, "This course is already in your child's account.");
    // the price comes from the course list here, never from the browser
    db.purchases.unshift({ id: newId("p"), parentId: user.id, studentId: body.studentId, courseId: course.id, price: course.price, date: nowIso() });
    notify(db, body.studentId, { title: "A new course is ready", body: "{parent} added {course} to your account.", vars: { parent: user.name, course: course.title } });
    commit();
    return { ok: true };
  });

  route("POST", "/goal", { role: "parent" }, ({ user, body }) => {
    linkedChild(user, body.studentId);
    const min = Number(body.min);
    if (!Number.isInteger(min) || min < 5 || min > 300) fail(400, "Pick a goal between 5 and 300 minutes.");
    db.goals[body.studentId] = min;
    commit();
    return { ok: true };
  });

  route("POST", "/notices/read", ({ user }) => {
    for (const n of db.notices) if (n.userId === user.id) n.read = true;
    commit();
    return { ok: true };
  });

  route("GET", "/health", { auth: false }, () => ({ ok: true }));

  // ----- request handling -----
  const readBody = (req) => new Promise((resolve, reject) => {
    let size = 0; const chunks = [];
    req.on("data", (c) => { size += c.length; if (size > 32768) { reject(new HttpError(413, "That request is too large.")); req.destroy(); } else chunks.push(c); });
    req.on("end", () => {
      if (!chunks.length) return resolve({});
      try { const b = JSON.parse(Buffer.concat(chunks).toString("utf8")); resolve(b && typeof b === "object" && !Array.isArray(b) ? b : {}); } catch (e) { reject(new HttpError(400, "Something went wrong. Please try again.")); }
    });
    req.on("error", reject);
  });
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
      const user = userOf(req);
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
