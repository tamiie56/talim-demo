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
const STREAMS = new Set(["science", "commerce", "arts"]); // Class 9-10 / 11-12 group, kept inside users.prefs (no new column)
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
  id: r.id, role: r.role, name: r.name, ident: r.ident, identType: r.ident_type, hash: r.hash, phone: r.phone || "", subject: r.subject || "",
  classSlug: r.class_slug || undefined, school: r.school || "", code: r.code || undefined, prefs: r.prefs || undefined,
  createdAt: iso(r.created_at), lastActiveAt: iso(r.last_active_at),
});
const linkRow = (r) => ({ id: r.id, parentId: r.parent_id, studentId: r.student_id, iso: iso(r.created_at) });
const cancelRequestRow = (r) => ({ id: r.id, studentId: r.student_id, courseId: r.course_id, date: iso(r.created_at) });
const purchaseRow = (r) => ({ id: r.id, parentId: r.parent_id, studentId: r.student_id, courseId: r.course_id, price: Number(r.price), date: iso(r.created_at) });
const courseRow = (r) => ({ id: r.id, teacherId: r.teacher_id, category: r.category, title: r.title, description: r.description || "", price: Number(r.price), oldPrice: Number(r.old_price), lessons: Number(r.lessons), hours: Number(r.hours), createdAt: iso(r.created_at) });
const sessionRow = (r) => ({ id: r.id, courseId: r.course_id, title: r.title, startsAt: iso(r.starts_at), link: r.link || "", createdAt: iso(r.created_at) });
const homeworkRow = (r) => ({ id: r.id, courseId: r.course_id, title: r.title, details: r.details || "", dueAt: iso(r.due_at), createdAt: iso(r.created_at) });
const noteRowOf = (r) => ({ id: r.id, courseId: r.course_id, title: r.title, body: r.body || "", link: r.link || "", createdAt: iso(r.created_at) });
const attendanceRow = (r) => ({ sessionId: r.session_id, studentId: r.student_id, status: r.status });
const submissionRow = (r) => ({ homeworkId: r.homework_id, studentId: r.student_id, note: r.note || "", submittedAt: iso(r.submitted_at) });
const fileRow = (r) => ({ id: r.id, homeworkId: r.homework_id, studentId: r.student_id || null, name: r.name, mime: r.mime, size: Number(r.size), createdAt: iso(r.created_at) });
const noteFileRow = (r) => ({ id: r.id, noteId: r.note_id, name: r.name, mime: r.mime, size: Number(r.size), createdAt: iso(r.created_at) });
const linkOfRow = (r) => ({ id: r.id, homeworkId: r.homework_id, studentId: r.student_id || null, url: r.url, title: r.title || "", createdAt: iso(r.created_at) });
// Uploaded videos live in Vercel Blob (see /teacher/videos/upload-url); their link always has this host
const isBlobUrl = (u) => { try { return new URL(u).hostname.endsWith(".blob.vercel-storage.com"); } catch (e) { return false; } };
const MAX_VIDEO = 1024 * 1024 * 1024; // 1 GB per uploaded video (Vercel Blob)
// Without Vercel Blob a video is kept in the database, in pieces: smaller limits, because the free database is small
const VIDEO_CHUNK = 3 * 1024 * 1024;
const MAX_DB_VIDEO = 100 * 1024 * 1024; // per video
const MAX_DB_VIDEO_TOTAL = 400 * 1024 * 1024; // all videos of one teacher
const VIDEO_MIME = { mp4: "video/mp4", m4v: "video/mp4", webm: "video/webm", mov: "video/quicktime" };
const videoPath = (id) => `/api/video-files/${id}`;
const isDbVideo = (u) => /^\/api\/video-files\/[\w-]+$/.test(String(u));
const isUploaded = (u) => isBlobUrl(u) || isDbVideo(u); // a video file we keep, not a link to another site
const blobDelete = async (urls) => { // best effort: a leftover file must never break deleting a video
  const list = urls.filter(isBlobUrl);
  if (!list.length || !process.env.BLOB_READ_WRITE_TOKEN) return;
  try {
    const { del } = await import("@vercel/blob");
    await Promise.race([del(list), new Promise((_, no) => setTimeout(() => no(new Error("timed out")), 5000))]); // never keep the teacher waiting for it
  } catch (e) { console.error("[talim] could not delete video file:", e?.message || e); }
};
const videoRow = (r) => ({ id: r.id, courseId: r.course_id, title: r.title, details: r.details || "", url: r.url, createdAt: iso(r.created_at) });
const EMPTY_CONTENT = { sessions: [], attendance: [], homework: [], submissions: [], notes: [], noteFiles: [], files: [], links: [], videos: [] };

const MAX_FILE = 4 * 1024 * 1024; // Vercel allows request bodies up to 4.5 MB. Bigger files go in as a link (Google Drive etc.)
const MAX_FILES_EACH = 5; // per homework: the teacher's, and each student's
const MAX_NOTE_FILES = 10; // per lecture note
const MAX_LINKS_EACH = 10;
// Any kind of file may be uploaded (documents, sheets, slides, zip, audio, video, photos, PDF ...) except types a browser or a computer could run.
// Same list as BLOCKED_EXT in src/lib/courseContent.js.
const BLOCKED_EXT = /\.(html?|xhtml|svgz?|xml|m?js|jsx|exe|msi|bat|cmd|com|scr|dll|sh|php|jar|apk|vbs|ps1|app|dmg|iso|swf|hta|lnk)$/i;
// only these are shown inside the browser; everything else is downloaded
const INLINE = new Set(["application/pdf", "image/jpeg", "image/png", "image/webp", "image/gif"]);
const MIME_BY_EXT = {
  doc: "application/msword", docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  xls: "application/vnd.ms-excel", xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  ppt: "application/vnd.ms-powerpoint", pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  odt: "application/vnd.oasis.opendocument.text", ods: "application/vnd.oasis.opendocument.spreadsheet", odp: "application/vnd.oasis.opendocument.presentation",
  rtf: "application/rtf", txt: "text/plain", csv: "text/csv", md: "text/plain", json: "application/json",
  zip: "application/zip", rar: "application/vnd.rar", "7z": "application/x-7z-compressed",
  mp3: "audio/mpeg", wav: "audio/wav", m4a: "audio/mp4", ogg: "audio/ogg",
  mp4: "video/mp4", mov: "video/quicktime", webm: "video/webm", mkv: "video/x-matroska", avi: "video/x-msvideo",
};
// what the file really is for photos and PDF (never trust the name or the browser)
function sniff(b) {
  const at = (i, s) => b.length >= i + s.length && b.subarray(i, i + s.length).toString("latin1") === s;
  if (at(0, "%PDF-")) return "application/pdf";
  if (b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b.length > 8 && b[0] === 0x89 && at(1, "PNG\r\n\x1a\n")) return "image/png";
  if (at(0, "RIFF") && at(8, "WEBP")) return "image/webp";
  if (at(0, "GIF8")) return "image/gif";
  return null;
}
const startsWith = (b, s) => b.length >= s.length && b.subarray(0, s.length).toString("latin1") === s;
const isProgram = (b) => startsWith(b, "MZ") || startsWith(b, "\x7fELF"); // Windows or Linux programs, whatever they are called
// the type to store and serve, or null when this kind of file is not allowed
function fileMime(b, name) {
  if (BLOCKED_EXT.test(name) || isProgram(b)) return null;
  const real = sniff(b);
  if (real) return real;
  const mime = MIME_BY_EXT[(name.match(/\.([a-z0-9]+)$/i) || [])[1]?.toLowerCase()];
  return mime || "application/octet-stream"; // a fake "photo" or "PDF" is kept as a plain download, never shown in the browser
}
const cleanFileName = (raw) => {
  let n = "";
  try { n = decodeURIComponent(String(raw || "")); } catch (e) { n = String(raw || ""); }
  n = n.split(/[\\/]/).pop().replace(/[\u0000-\u001f"<>|:*?]/g, "").trim().slice(0, 100);
  return n || "file";
};
const announcementRow = (r) => ({ id: r.id, courseId: r.course_id, courseTitle: r.course_title, teacherId: r.teacher_id, teacherName: r.teacher_name, title: r.title, body: r.body, allowComments: r.allow_comments, iso: iso(r.created_at) });
const commentRow = (r) => ({ id: r.id, announcementId: r.announcement_id, replyTo: r.reply_to || null, userId: r.user_id, name: r.name, role: r.role, body: r.body, iso: iso(r.created_at) });
const noticeRow = (r) => ({ id: r.id, userId: r.user_id, iso: iso(r.created_at), read: r.read, title: r.title, body: r.body, vars: r.vars || undefined });

// what other people may see of a user
const selfUser = (u) => ({ id: u.id, role: u.role, name: u.name, ident: u.ident, identType: u.identType, phone: u.phone || "", subject: u.subject || "", classSlug: u.classSlug, school: u.school || "", code: u.code, prefs: u.prefs, createdAt: u.createdAt, lastActiveAt: u.lastActiveAt });
const publicUser = (u) => (u.role === "student"
  ? { id: u.id, role: u.role, name: u.name, classSlug: u.classSlug, school: u.school || "", code: u.code, lastActiveAt: u.lastActiveAt }
  : { id: u.id, role: u.role, name: u.name });
const studentForTeacher = (u) => ({ id: u.id, role: "student", name: u.name, classSlug: u.classSlug, school: u.school || "", code: u.code, lastActiveAt: u.lastActiveAt }); // Student ID yes (the teacher's own students), contact details no

const ROLE_NAMES = { student: "student", parent: "parent", teacher: "teacher" };

// ---------- routes ----------
export function createApi({ query }) {
  const routes = new Map();
  const route = (method, p, opts, fn) => routes.set(`${method} ${p}`, { fn: fn || opts, auth: fn ? opts.auth !== false : true, role: fn ? opts.role : undefined, raw: fn ? opts.raw === true : false });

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
  // classes, attendance, homework, submissions and notes of some courses.
  // studentIds limits attendance and submissions to those students (null = everybody, for the teacher).
  async function contentFor(courseIds, studentIds, withNotes) {
    if (!courseIds.length) return EMPTY_CONTENT;
    const who = studentIds ? [courseIds, studentIds] : [courseIds];
    const [sessions, homework, notes, attendance, submissions, files, links, videos, noteFiles] = await Promise.all([
      query("SELECT * FROM course_sessions WHERE course_id = ANY($1::text[]) ORDER BY starts_at", [courseIds]),
      query("SELECT * FROM homework WHERE course_id = ANY($1::text[]) ORDER BY due_at", [courseIds]),
      withNotes ? query("SELECT * FROM lecture_notes WHERE course_id = ANY($1::text[]) ORDER BY seq DESC", [courseIds]) : [],
      query(`SELECT a.* FROM attendance a JOIN course_sessions s ON s.id = a.session_id WHERE s.course_id = ANY($1::text[])${studentIds ? " AND a.student_id = ANY($2::text[])" : ""}`, who),
      query(`SELECT x.* FROM homework_submissions x JOIN homework h ON h.id = x.homework_id WHERE h.course_id = ANY($1::text[])${studentIds ? " AND x.student_id = ANY($2::text[])" : ""}`, who),
      query(`SELECT f.id, f.homework_id, f.student_id, f.name, f.mime, f.size, f.created_at FROM homework_files f JOIN homework h ON h.id = f.homework_id WHERE h.course_id = ANY($1::text[])${studentIds ? " AND (f.student_id IS NULL OR f.student_id = ANY($2::text[]))" : ""} ORDER BY f.created_at`, who),
      query(`SELECT l.* FROM homework_links l JOIN homework h ON h.id = l.homework_id WHERE h.course_id = ANY($1::text[])${studentIds ? " AND (l.student_id IS NULL OR l.student_id = ANY($2::text[]))" : ""} ORDER BY l.created_at`, who),
      withNotes ? query("SELECT * FROM course_videos WHERE course_id = ANY($1::text[]) ORDER BY seq", [courseIds]) : [], // like notes: for the teacher and the students, not for parents
      withNotes ? query("SELECT f.id, f.note_id, f.name, f.mime, f.size, f.created_at FROM note_files f JOIN lecture_notes n ON n.id = f.note_id WHERE n.course_id = ANY($1::text[]) ORDER BY f.created_at", [courseIds]) : [],
    ]);
    return { sessions: sessions.map(sessionRow), homework: homework.map(homeworkRow), notes: notes.map(noteRowOf), noteFiles: noteFiles.map(noteFileRow), attendance: attendance.map(attendanceRow), submissions: submissions.map(submissionRow), files: files.map(fileRow), links: links.map(linkOfRow), videos: videos.map(videoRow) };
  }

  // announcements (and their comments) a user may see: the teacher's own, or those of the courses a student joined
  async function announcementsFor(where, param) {
    const rows = await query(`SELECT a.*, c.title AS course_title, t.name AS teacher_name FROM announcements a JOIN teacher_courses c ON c.id = a.course_id JOIN users t ON t.id = a.teacher_id WHERE ${where} ORDER BY a.seq DESC LIMIT 100`, [param]);
    const ids = rows.map((r) => r.id);
    const [comments, ments] = ids.length ? await Promise.all([
      query("SELECT m.*, u.name, u.role FROM announcement_comments m JOIN users u ON u.id = m.user_id WHERE m.announcement_id = ANY($1::text[]) ORDER BY m.seq", [ids]),
      query("SELECT mn.announcement_id, mn.comment_id, u.id AS user_id, u.name FROM announcement_mentions mn JOIN users u ON u.id = mn.user_id WHERE mn.announcement_id = ANY($1::text[])", [ids]),
    ]) : [[], []];
    const mentionsOf = (annId, commentId) => ments.filter((m) => m.announcement_id === annId && (m.comment_id || null) === commentId).map((m) => ({ id: m.user_id, name: m.name }));
    return {
      announcements: rows.map((r) => ({ ...announcementRow(r), mentions: mentionsOf(r.id, null) })),
      comments: comments.map((r) => ({ ...commentRow(r), mentions: mentionsOf(r.announcement_id, r.id) })),
    };
  }

  async function teacherState(me) {
    const courseRows = await query("SELECT * FROM teacher_courses WHERE teacher_id = $1 ORDER BY seq DESC", [me.id]);
    const ids = courseRows.map((c) => c.id);
    const [purchaseRows, notices, remarkRows] = await Promise.all([
      ids.length ? query("SELECT * FROM purchases WHERE course_id = ANY($1::text[]) ORDER BY seq DESC LIMIT 1000", [ids]) : [],
      query("SELECT * FROM notices WHERE user_id = $1 ORDER BY seq DESC LIMIT 200", [me.id]),
      query("SELECT * FROM student_remarks WHERE teacher_id = $1", [me.id]),
    ]);
    const studentIds = [...new Set(purchaseRows.map((p) => p.student_id))];
    const students = studentIds.length ? await query("SELECT * FROM users WHERE id = ANY($1::text[])", [studentIds]) : [];
    return {
      me: selfUser(me),
      users: [selfUser(me), ...students.map(userRow).map(studentForTeacher)],
      links: [], requests: [], goals: {},
      purchases: purchaseRows.map(purchaseRow),
      notices: notices.map(noticeRow),
      myCourses: courseRows.map(courseRow),
      remarks: remarkRows.map((r) => ({ studentId: r.student_id, text: r.body, updatedAt: iso(r.updated_at) })),
      ...(await announcementsFor("a.teacher_id = $1", me.id)),
      content: await contentFor(ids, null, true),
    };
  }

  async function stateFor(me) {
    if (me.role === "teacher") return teacherState(me);
    const [linkRows, requestRows] = await Promise.all([
      query("SELECT * FROM links WHERE parent_id = $1 OR student_id = $1 ORDER BY seq", [me.id]),
      query("SELECT * FROM requests WHERE parent_id = $1 OR student_id = $1 ORDER BY seq", [me.id]),
    ]);
    const links = linkRows.map(linkRow);
    const requests = requestRows.map((r) => ({ ...linkRow(r) }));
    const otherIds = new Set([...links, ...requests].flatMap((x) => [x.parentId, x.studentId]));
    otherIds.delete(me.id);
    const kids = me.role === "parent" ? [...otherIds].filter((id) => links.some((l) => l.studentId === id)) : [];
    const [others, purchases, goals, notices, cancelRows] = await Promise.all([
      otherIds.size ? query("SELECT * FROM users WHERE id = ANY($1::text[])", [[...otherIds]]) : [],
      me.role === "parent"
        ? query("SELECT * FROM purchases WHERE parent_id = $1 OR student_id = ANY($2::text[]) ORDER BY seq DESC", [me.id, kids])
        : query("SELECT * FROM purchases WHERE student_id = $1 ORDER BY seq DESC", [me.id]),
      query("SELECT student_id, minutes FROM goals WHERE student_id = ANY($1::text[])", [[me.id, ...kids]]),
      query("SELECT * FROM notices WHERE user_id = $1 ORDER BY seq DESC LIMIT 200", [me.id]),
      query("SELECT * FROM course_cancel_requests WHERE student_id = ANY($1::text[]) ORDER BY seq DESC", [[me.id, ...kids]]),
    ]);
    // courses made by teachers that these students joined: their classes, attendance and homework (notes are for the students only)
    const tcIds = [...new Set(purchases.map((p) => p.course_id).filter((id) => id.startsWith("tc_")))];
    const content = await contentFor(tcIds, me.role === "parent" ? kids : [me.id], me.role === "student");
    const talk = me.role === "student" && tcIds.length ? await announcementsFor("a.course_id = ANY($1::text[])", tcIds) : { announcements: [], comments: [] };
    return {
      ...talk,
      me: selfUser(me),
      users: [selfUser(me), ...others.map(userRow).map(publicUser)],
      links,
      requests,
      purchases: purchases.map(purchaseRow),
      cancelRequests: cancelRows.map(cancelRequestRow),
      goals: Object.fromEntries(goals.map((g) => [g.student_id, g.minutes])),
      notices: notices.map(noticeRow),
      content,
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
    if (!ROLE_NAMES[role]) fail(400, "Choose student, parent or teacher.");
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
    let classSlug = null, school = "", code = null, subject = "", prefs = null;
    if (role === "teacher") {
      subject = cleanName(body.subject);
      if (subject.length < 2 || subject.length > 60) fail(400, "Enter the subject you teach.");
    }
    if (role === "student") {
      classSlug = CLASS_SLUGS.has(body.classSlug) ? body.classSlug : "ssc";
      school = cleanName(body.school).slice(0, 80);
      if ((classSlug === "ssc" || classSlug === "hsc") && STREAMS.has(body.stream)) prefs = JSON.stringify({ stream: body.stream });
      do { code = `TL-${Array.from({ length: 6 }, () => CODE_CHARS[crypto.randomInt(CODE_CHARS.length)]).join("")}`; }
      while ((await query("SELECT 1 FROM users WHERE code = $1", [code])).length);
    }
    let row;
    try {
      [row] = await query(
        `INSERT INTO users (id, role, name, ident, ident_type, hash, phone, class_slug, school, code, subject, prefs)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12::jsonb) RETURNING *`,
        [userId, role, name, id.value, id.type, hash, id.type === "phone" ? id.value : "", classSlug, school, code, subject, prefs],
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
      fail(403, user.role === "parent" ? "This is a parent account. Choose Parent above and try again."
        : user.role === "teacher" ? "This is a teacher account. Use the Teacher login page."
        : "This is a student account. Choose Student above and try again.");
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
    if (user.role === "teacher" && body.subject !== undefined) {
      const sj = cleanName(body.subject);
      if (sj.length < 2 || sj.length > 60) fail(400, "Enter the subject you teach.");
      set.subject = sj;
    }
    if (body.prefs !== undefined) {
      const p = body.prefs;
      const ok = p && typeof p === "object" && !Array.isArray(p) && Object.keys(p).length <= 20
        && Object.entries(p).every(([k, v]) => k.length <= 40 && (typeof v === "boolean" || (k === "stream" && STREAMS.has(v))));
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

  // a course from the built-in list, or one made by a teacher
  const findCourse = async (id) => {
    const key = String(id ?? "");
    const built = courses.find((c) => c.id === key);
    if (built) return built;
    const r = (await query("SELECT * FROM teacher_courses WHERE id = $1", [key]))[0];
    return r ? { id: r.id, title: r.title, price: Number(r.price), teacherId: r.teacher_id } : null;
  };

  route("POST", "/purchases", { role: "parent" }, async ({ user, body }) => {
    await linkedChild(user, body.studentId);
    const course = await findCourse(body.courseId);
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
    if (course.teacherId) { // a course made by a teacher on Talim: tell the teacher
      const kid = (await query("SELECT name FROM users WHERE id = $1", [body.studentId]))[0];
      await notify(course.teacherId, { title: "New enrollment", body: "{student} joined {course}.", vars: { student: kid?.name || "", course: course.title, studentId: body.studentId } });
    }
    return { ok: true };
  });

  // ----- taking a course out of a student's account (parent cancels, student leaves, teacher removes) -----
  // deletes the purchase (and any open cancel request), tells the teacher when a student leaves a teacher's course. Returns the course, or null when there was nothing to remove
  const dropEnrollment = async (studentId, courseId, { tellTeacher = true } = {}) => {
    const removed = await query("DELETE FROM purchases WHERE student_id = $1 AND course_id = $2 RETURNING id, parent_id", [studentId, courseId]);
    if (!removed.length) return null;
    await query("DELETE FROM course_cancel_requests WHERE student_id = $1 AND course_id = $2", [studentId, courseId]);
    const course = (await findCourse(courseId)) || { id: courseId, title: "", teacherId: null };
    if (tellTeacher && course.teacherId) {
      const kid = (await query("SELECT name FROM users WHERE id = $1", [studentId]))[0];
      await notify(course.teacherId, { title: "Enrollment cancelled", body: "{student} left {course}.", vars: { student: kid?.name || "", course: course.title } });
    }
    return { ...course, buyerId: removed[0].parent_id };
  };
  const parentsOf = async (studentId) => (await query("SELECT parent_id FROM links WHERE student_id = $1", [studentId])).map((r) => r.parent_id);

  // the parent cancels a course for a linked child: it leaves the child's account and the teacher (if any) is told
  route("POST", "/purchases/cancel", { role: "parent" }, async ({ user, body }) => {
    await linkedChild(user, body.studentId);
    const course = await dropEnrollment(body.studentId, String(body.courseId ?? ""));
    if (!course) fail(404, "This course is not in your child's account.");
    await notify(body.studentId, { title: "A course was removed", body: "{parent} cancelled {course} for your account.", vars: { parent: user.name, course: course.title } });
    return { ok: true };
  });

  // a student joins a course on their own (no parent needed; the price comes from the course list, never from the browser)
  route("POST", "/enroll", { role: "student" }, async ({ user, body }) => {
    const course = await findCourse(body.courseId);
    if (!course) fail(404, "This course was not found.");
    const already = "You already joined this course.";
    if ((await query("SELECT 1 FROM purchases WHERE student_id = $1 AND course_id = $2", [user.id, course.id])).length) fail(409, already);
    try {
      await query("INSERT INTO purchases (id, parent_id, student_id, course_id, price) VALUES ($1, $2, $3, $4, $5)", [newId("p"), user.id, user.id, course.id, course.price]); // parent_id is the student's own id: they bought it themselves
    } catch (e) {
      if (e.code === UNIQUE_VIOLATION) fail(409, already);
      throw e;
    }
    if (course.teacherId) await notify(course.teacherId, { title: "New enrollment", body: "{student} joined {course}.", vars: { student: user.name, course: course.title, studentId: user.id } });
    for (const pid of await parentsOf(user.id)) await notify(pid, { title: "Your child joined a course", body: "{student} joined {course}.", vars: { student: user.name, course: course.title } });
    return { ok: true };
  });

  // can the student cancel this course alone? Yes when they bought it themselves, or the parent who bought it is no longer linked
  const buyerStillLinked = async (studentId, buyerId) => buyerId !== studentId && (await pairExists("links", buyerId, studentId));

  route("POST", "/purchases/leave", { role: "student" }, async ({ user, body }) => {
    const courseId = String(body.courseId ?? "");
    const mine = (await query("SELECT parent_id FROM purchases WHERE student_id = $1 AND course_id = $2", [user.id, courseId]))[0];
    if (!mine) fail(404, "You have not joined this course.");
    if (await buyerStillLinked(user.id, mine.parent_id)) fail(403, "Your parent bought this course, so ask your parent to cancel it.");
    const course = await dropEnrollment(user.id, courseId);
    if (course) for (const pid of await parentsOf(user.id)) await notify(pid, { title: "Your child left a course", body: "{student} left {course}.", vars: { student: user.name, course: course.title } });
    return { ok: true };
  });

  // the student asks the parent who bought the course to cancel it
  route("POST", "/cancel-requests", { role: "student" }, async ({ user, body }) => {
    const courseId = String(body.courseId ?? "");
    const mine = (await query("SELECT parent_id FROM purchases WHERE student_id = $1 AND course_id = $2", [user.id, courseId]))[0];
    if (!mine) fail(404, "You have not joined this course.");
    if (!(await buyerStillLinked(user.id, mine.parent_id))) fail(400, "You can cancel this course yourself.");
    const made = await query("INSERT INTO course_cancel_requests (id, student_id, course_id) VALUES ($1, $2, $3) ON CONFLICT (student_id, course_id) DO NOTHING RETURNING id", [newId("r"), user.id, courseId]);
    if (!made.length) fail(409, "You already asked your parent to cancel this course.");
    const course = await findCourse(courseId);
    for (const pid of await parentsOf(user.id)) await notify(pid, { title: "Course cancel request", body: "{student} asked to cancel {course}.", vars: { student: user.name, course: course?.title || "", studentId: user.id } });
    return { ok: true };
  });

  route("POST", "/cancel-requests/withdraw", { role: "student" }, async ({ user, body }) => {
    await query("DELETE FROM course_cancel_requests WHERE student_id = $1 AND course_id = $2", [user.id, String(body.courseId ?? "")]);
    return { ok: true };
  });

  // the parent approves (the course leaves the account) or declines (the course stays)
  route("POST", "/cancel-requests/respond", { role: "parent" }, async ({ user, body }) => {
    const req = (await query("SELECT * FROM course_cancel_requests WHERE id = $1", [String(body.requestId ?? "")]))[0];
    if (!req) return { ok: true }; // answered already (maybe by the other parent)
    await linkedChild(user, req.student_id);
    const course = (await findCourse(req.course_id)) || { title: "" };
    if (body.accept === true) {
      await dropEnrollment(req.student_id, req.course_id);
      await notify(req.student_id, { title: "A course was removed", body: "{parent} cancelled {course} for your account.", vars: { parent: user.name, course: course.title } });
    } else {
      await query("DELETE FROM course_cancel_requests WHERE id = $1", [req.id]);
      await notify(req.student_id, { title: "Cancel request declined", body: "{parent} kept {course} in your account.", vars: { parent: user.name, course: course.title } });
    }
    return { ok: true };
  });

  route("POST", "/goal", { role: "parent" }, async ({ user, body }) => {
    await linkedChild(user, body.studentId);
    const min = Number(body.min);
    if (!Number.isInteger(min) || min < 5 || min > 300) fail(400, "Pick a goal between 5 and 300 minutes.");
    await query("INSERT INTO goals (student_id, minutes) VALUES ($1, $2) ON CONFLICT (student_id) DO UPDATE SET minutes = EXCLUDED.minutes", [body.studentId, min]);
    return { ok: true };
  });


  // ----- the course list shown on the public site: courses teachers made -----
  route("GET", "/courses", { auth: false }, async () => {
    const rows = await query(
      `SELECT c.*, u.name AS teacher_name, (SELECT count(DISTINCT p.student_id) FROM purchases p WHERE p.course_id = c.id) AS students
       FROM teacher_courses c JOIN users u ON u.id = c.teacher_id ORDER BY c.seq DESC LIMIT 500`,
    );
    return { courses: rows.map((r) => ({ ...courseRow(r), teacher: r.teacher_name, students: Number(r.students), rating: 0, custom: true })) };
  });

  // ----- teacher panel -----
  const intIn = (v, min, max, msg) => { const n = Number(v); if (!Number.isInteger(n) || n < min || n > max) fail(400, msg); return n; };
  const courseInput = (body) => {
    const title = cleanName(body.title);
    if (title.length < 3 || title.length > 100) fail(400, "Course title must be 3 to 100 characters.");
    if (!CLASS_SLUGS.has(body.category)) fail(400, "Choose a category.");
    const description = String(body.description ?? "").trim().slice(0, 1000);
    const price = intIn(body.price, 0, 100000, "Enter a price between 0 and 100000.");
    const oldPrice = body.oldPrice === "" || body.oldPrice == null ? 0 : intIn(body.oldPrice, 0, 200000, "Enter a valid old price.");
    if (oldPrice && oldPrice < price) fail(400, "The old price must be higher than the price.");
    const lessons = intIn(body.lessons, 1, 1000, "Enter the number of lessons (1 to 1000).");
    const hours = intIn(body.hours, 1, 2000, "Enter the course length in hours (1 to 2000).");
    return { title, category: body.category, description, price, oldPrice, lessons, hours };
  };

  route("POST", "/teacher/courses", { role: "teacher" }, async ({ user, body }) => {
    const c = courseInput(body);
    if ((await query("SELECT count(*)::int AS n FROM teacher_courses WHERE teacher_id = $1", [user.id]))[0].n >= 30) fail(400, "You can have up to 30 courses.");
    await query(
      "INSERT INTO teacher_courses (id, teacher_id, category, title, description, price, old_price, lessons, hours) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)",
      [newId("tc"), user.id, c.category, c.title, c.description, c.price, c.oldPrice, c.lessons, c.hours],
    );
    return { ok: true };
  });

  route("POST", "/teacher/courses/update", { role: "teacher" }, async ({ user, body }) => {
    const c = courseInput(body);
    const done = await query(
      "UPDATE teacher_courses SET category=$3, title=$4, description=$5, price=$6, old_price=$7, lessons=$8, hours=$9 WHERE id=$1 AND teacher_id=$2 RETURNING id",
      [String(body.id ?? ""), user.id, c.category, c.title, c.description, c.price, c.oldPrice, c.lessons, c.hours],
    );
    if (!done.length) fail(404, "This course was not found.");
    return { ok: true };
  });

  route("POST", "/teacher/courses/delete", { role: "teacher" }, async ({ user, body }) => {
    const id = String(body.id ?? "");
    const own = await query("SELECT 1 FROM teacher_courses WHERE id = $1 AND teacher_id = $2", [id, user.id]);
    if (!own.length) fail(404, "This course was not found.");
    if ((await query("SELECT 1 FROM purchases WHERE course_id = $1 LIMIT 1", [id])).length) fail(409, "Students have already joined this course, so it cannot be deleted.");
    const files = await query("SELECT url FROM course_videos WHERE course_id = $1", [id]);
    await query("DELETE FROM teacher_courses WHERE id = $1", [id]);
    await blobDelete(files.map((x) => x.url));
    return { ok: true };
  });

  // a message to everyone who joined one of the teacher's courses. allowComments: students may write under it (like Google Classroom).
  route("POST", "/teacher/announce", { role: "teacher" }, async ({ user, body }) => {
    if (!(await allow(`announce|${user.id}`, 20, 3600e3))) fail(429, "Too many announcements. Please wait a while and try again.");
    const title = String(body.title ?? "").replace(/[{}]/g, "").trim();
    const text = String(body.body ?? "").replace(/[{}]/g, "").trim();
    if (title.length < 3 || title.length > 80) fail(400, "Title must be 3 to 80 characters.");
    if (text.length < 3 || text.length > 500) fail(400, "Message must be 3 to 500 characters.");
    const course = (await query("SELECT * FROM teacher_courses WHERE id = $1 AND teacher_id = $2", [String(body.courseId ?? ""), user.id]))[0];
    if (!course) fail(404, "This course was not found.");
    const id = newId("an");
    const students = await query("SELECT DISTINCT student_id FROM purchases WHERE course_id = $1", [course.id]);
    const mentioned = [...new Set((Array.isArray(body.mentions) ? body.mentions : []).map(String))].filter((x) => students.some((s) => s.student_id === x)).slice(0, 30); // only students of this course
    await query("INSERT INTO announcements (id, teacher_id, course_id, title, body, allow_comments) VALUES ($1,$2,$3,$4,$5,$6)", [id, user.id, course.id, title, text, body.allowComments !== false]);
    if (mentioned.length) await query("INSERT INTO announcement_mentions (announcement_id, user_id) SELECT $1, unnest($2::text[])", [id, mentioned]);
    for (const s of students) {
      if (mentioned.includes(s.student_id)) await notify(s.student_id, { title: "You were mentioned", body: "{name} mentioned you in {title}.", vars: { name: user.name, title, announcementId: id, kind: "mention" } });
      else await notify(s.student_id, { title, body: `${text} (${course.title}, ${user.name})`.replace(/[{}]/g, ""), vars: { announcementId: id } });
    }
    return { ok: true, sent: students.length, id };
  });

  // turn comments on or off for one announcement
  route("POST", "/teacher/announcements/comments", { role: "teacher" }, async ({ user, body }) => {
    const r = await query("UPDATE announcements SET allow_comments = $3 WHERE id = $1 AND teacher_id = $2 RETURNING id", [String(body.id ?? ""), user.id, body.allow === true]);
    if (!r.length) fail(404, "Not found.");
    return { ok: true };
  });

  // a comment under an announcement: by the teacher (a reply) or by a student of that course
  route("POST", "/announcements/comment", async ({ user, body }) => {
    if (user.role !== "teacher" && user.role !== "student") fail(403, "Not allowed.");
    if (!(await allow(`comment|${user.id}`, 40, 3600e3))) fail(429, "Too many comments. Please wait a while and try again.");
    const a = (await query("SELECT a.*, c.teacher_id AS owner FROM announcements a JOIN teacher_courses c ON c.id = a.course_id WHERE a.id = $1", [String(body.announcementId ?? "")]))[0];
    if (!a) fail(404, "This announcement was not found.");
    if (user.role === "teacher") { if (a.owner !== user.id) fail(404, "This announcement was not found."); }
    else if (!(await query("SELECT 1 FROM purchases WHERE student_id = $1 AND course_id = $2", [user.id, a.course_id])).length) fail(403, "You can only comment on announcements of a course you joined.");
    if (!a.allow_comments) fail(400, "Comments are turned off for this announcement.");
    const text = String(body.body ?? "").replace(/[{}]/g, "").trim();
    if (text.length < 1 || text.length > 1000) fail(400, "Write a comment up to 1000 characters.");
    if ((await query("SELECT count(*)::int AS n FROM announcement_comments WHERE announcement_id = $1", [a.id]))[0].n >= 500) fail(400, "This announcement has reached its comment limit.");
    const replyTo = body.replyTo ? (await query("SELECT id, user_id FROM announcement_comments WHERE id = $1 AND announcement_id = $2", [String(body.replyTo), a.id]))[0] || null : null; // the comment this one answers
    const before = await query("SELECT DISTINCT user_id FROM announcement_comments WHERE announcement_id = $1", [a.id]);
    // who may be mentioned: the teacher can mention any student of the course; a student the teacher and those who already wrote here
    const may = new Set(user.role === "teacher" ? (await query("SELECT DISTINCT student_id AS id FROM purchases WHERE course_id = $1", [a.course_id])).map((r) => r.id) : [a.owner, ...before.map((r) => r.user_id)]);
    may.delete(user.id);
    const mentions = [...new Set((Array.isArray(body.mentions) ? body.mentions : []).map(String))].filter((x) => may.has(x)).slice(0, 10);
    const id = newId("cm");
    await query("INSERT INTO announcement_comments (id, announcement_id, user_id, body, reply_to) VALUES ($1,$2,$3,$4,$5)", [id, a.id, user.id, text, replyTo?.id || null]);
    if (mentions.length) await query("INSERT INTO announcement_mentions (announcement_id, comment_id, user_id) SELECT $1, $2, unnest($3::text[])", [a.id, id, mentions]);
    // who gets a notice, and why (one notice each, the clearest reason first): mentioned > your comment was answered > the teacher hears every student comment;
    // a teacher's comment that answers nobody in particular goes to the students who already wrote here
    const base = { name: user.name, title: a.title, announcementId: a.id };
    const to = new Map();
    for (const m of mentions) to.set(m, { title: "You were mentioned", body: "{name} mentioned you in a comment on {title}.", vars: { ...base, kind: "mention" } });
    if (replyTo && replyTo.user_id !== user.id && !to.has(replyTo.user_id)) to.set(replyTo.user_id, { title: "New reply", body: "{name} replied to your comment on {title}.", vars: { ...base, kind: "reply" } });
    const plain = { title: "New comment", body: "{name} commented on {title}.", vars: { ...base, kind: "comment" } };
    if (user.role === "student") { if (!to.has(a.owner)) to.set(a.owner, plain); }
    else if (!replyTo) for (const r of before) if (r.user_id !== user.id && !to.has(r.user_id)) to.set(r.user_id, plain);
    for (const [uid, n] of to) await notify(uid, n);
    return { ok: true };
  });
  route("POST", "/announcements/comments/delete", async ({ user, body }) => {
    const c = (await query("SELECT m.id, m.user_id, c.teacher_id AS owner FROM announcement_comments m JOIN announcements a ON a.id = m.announcement_id JOIN teacher_courses c ON c.id = a.course_id WHERE m.id = $1", [String(body.id ?? "")]))[0];
    if (!c || (c.user_id !== user.id && c.owner !== user.id)) fail(404, "Not found."); // your own comment, or any comment under your announcement
    await query("DELETE FROM announcement_comments WHERE id = $1", [c.id]);
    return { ok: true };
  });

  // ----- inside a course: classes, attendance, homework, lecture notes -----
  const ownCourse = async (user, id) => {
    const c = (await query("SELECT * FROM teacher_courses WHERE id = $1 AND teacher_id = $2", [String(id ?? ""), user.id]))[0];
    if (!c) fail(404, "This course was not found.");
    return c;
  };
  const textIn = (v, min, max, msg) => { const x = String(v ?? "").trim(); if (x.length < min || x.length > max) fail(400, msg); return x; };
  const linkIn = (v) => {
    const x = String(v ?? "").trim();
    if (!x) return "";
    if (x.length > 500 || !/^https?:\/\/[^\s]+$/i.test(x)) fail(400, "Enter a link that starts with http:// or https://.");
    return x;
  };
  const dateIn = (v, msg) => {
    const d = new Date(String(v ?? ""));
    const t = d.getTime();
    if (Number.isNaN(t) || Math.abs(t - Date.now()) > 3 * 365 * 864e5) fail(400, msg);
    return d.toISOString();
  };
  const notifyBuyers = async (course, n) => {
    const rows = await query("SELECT DISTINCT student_id FROM purchases WHERE course_id = $1", [course.id]);
    for (const r of rows) await notify(r.student_id, { ...n, vars: { ...n.vars, course: course.title, courseId: course.id } });
  };
  const limitOf = async (table, courseId, max) => {
    if ((await query(`SELECT count(*)::int AS n FROM ${table} WHERE course_id = $1`, [courseId]))[0].n >= max) fail(400, "This course has reached its limit. Delete an old item first.");
  };
  const ownedBy = (table) => `SELECT t.id FROM ${table} t JOIN teacher_courses c ON c.id = t.course_id WHERE t.id = $1 AND c.teacher_id = $2`;

  // the teacher takes a student out of their course (for a student whose parent never logs in, or who cannot cancel themselves)
  route("POST", "/teacher/enrollments/remove", { role: "teacher" }, async ({ user, body }) => {
    const course = await ownCourse(user, body.courseId);
    const studentId = String(body.studentId ?? "");
    const kid = (await query("SELECT name FROM users WHERE id = $1", [studentId]))[0];
    if (!(await dropEnrollment(studentId, course.id, { tellTeacher: false }))) fail(404, "This student is not in your course.");
    await notify(studentId, { title: "You were removed from a course", body: "{teacher} removed you from {course}.", vars: { teacher: user.name, course: course.title } });
    for (const pid of await parentsOf(studentId)) await notify(pid, { title: "Your child was removed from a course", body: "{student} was removed from {course} by the teacher.", vars: { student: kid?.name || "", course: course.title } });
    return { ok: true };
  });

  route("POST", "/teacher/sessions", { role: "teacher" }, async ({ user, body }) => {
    const course = await ownCourse(user, body.courseId);
    const title = textIn(body.title, 3, 100, "Class title must be 3 to 100 characters.");
    const startsAt = dateIn(body.startsAt, "Pick the date and time of the class.");
    const link = linkIn(body.link);
    await limitOf("course_sessions", course.id, 300);
    await query("INSERT INTO course_sessions (id, course_id, title, starts_at, link) VALUES ($1,$2,$3,$4,$5)", [newId("cs"), course.id, title, startsAt, link]);
    // a class that starts within 15 minutes is a live class: tell the students to join now
    if (Math.abs(new Date(startsAt).getTime() - Date.now()) <= 15 * 60e3) await notifyBuyers(course, { title: "Live class started", body: "{title} in {course} is live now. Join from the Classes tab.", vars: { title } });
    else await notifyBuyers(course, { title: "New class scheduled", body: "{title} in {course}.", vars: { title } });
    return { ok: true };
  });
  // change the title, time or link of a class that is already scheduled (for example to add the link later)
  route("POST", "/teacher/sessions/update", { role: "teacher" }, async ({ user, body }) => {
    const id = String(body.id ?? "");
    if (!(await query(ownedBy("course_sessions"), [id, user.id])).length) fail(404, "Not found.");
    const title = textIn(body.title, 3, 100, "Class title must be 3 to 100 characters.");
    const startsAt = dateIn(body.startsAt, "Pick the date and time of the class.");
    const link = linkIn(body.link);
    await query("UPDATE course_sessions SET title = $2, starts_at = $3, link = $4 WHERE id = $1", [id, title, startsAt, link]);
    return { ok: true };
  });
  route("POST", "/teacher/sessions/delete", { role: "teacher" }, async ({ user, body }) => {
    const id = String(body.id ?? "");
    if (!(await query(ownedBy("course_sessions"), [id, user.id])).length) fail(404, "Not found.");
    await query("DELETE FROM course_sessions WHERE id = $1", [id]);
    return { ok: true };
  });

  // marks: [{ studentId, status }] with status present | late | absent | none (none clears the mark)
  route("POST", "/teacher/attendance", { role: "teacher" }, async ({ user, body }) => {
    const id = String(body.sessionId ?? "");
    const session = (await query("SELECT s.* FROM course_sessions s JOIN teacher_courses c ON c.id = s.course_id WHERE s.id = $1 AND c.teacher_id = $2", [id, user.id]))[0];
    if (!session) fail(404, "Not found.");
    const marks = Array.isArray(body.marks) ? body.marks.slice(0, 500) : [];
    const buyers = new Set((await query("SELECT DISTINCT student_id FROM purchases WHERE course_id = $1", [session.course_id])).map((r) => r.student_id));
    const set = marks.filter((m) => m && buyers.has(m.studentId) && ["present", "late", "absent"].includes(m.status));
    const clear = marks.filter((m) => m && buyers.has(m.studentId) && m.status === "none");
    if (set.length) {
      await query(
        `INSERT INTO attendance (session_id, student_id, status) SELECT $1, * FROM unnest($2::text[], $3::text[])
         ON CONFLICT (session_id, student_id) DO UPDATE SET status = EXCLUDED.status`,
        [id, set.map((m) => m.studentId), set.map((m) => m.status)],
      );
    }
    if (clear.length) await query("DELETE FROM attendance WHERE session_id = $1 AND student_id = ANY($2::text[])", [id, clear.map((m) => m.studentId)]);
    return { ok: true };
  });

  // the teacher's private note about one student (empty text removes it). Only for students of the teacher's own courses.
  route("POST", "/teacher/remarks", { role: "teacher" }, async ({ user, body }) => {
    const studentId = String(body.studentId ?? "");
    const mine = await query("SELECT 1 FROM purchases p JOIN teacher_courses c ON c.id = p.course_id WHERE p.student_id = $1 AND c.teacher_id = $2 LIMIT 1", [studentId, user.id]);
    if (!mine.length) fail(404, "This student was not found.");
    const text = String(body.text ?? "").trim();
    if (text.length > 1000) fail(400, "The note can be up to 1000 characters.");
    if (!text) await query("DELETE FROM student_remarks WHERE teacher_id = $1 AND student_id = $2", [user.id, studentId]);
    else await query(
      `INSERT INTO student_remarks (teacher_id, student_id, body) VALUES ($1,$2,$3)
       ON CONFLICT (teacher_id, student_id) DO UPDATE SET body = EXCLUDED.body, updated_at = now()`,
      [user.id, studentId, text],
    );
    return { ok: true };
  });

  route("POST", "/teacher/homework", { role: "teacher" }, async ({ user, body }) => {
    const course = await ownCourse(user, body.courseId);
    const title = textIn(body.title, 3, 100, "Homework title must be 3 to 100 characters.");
    const details = String(body.details ?? "").trim().slice(0, 2000);
    const dueAt = dateIn(body.dueAt, "Pick the last date for this homework.");
    await limitOf("homework", course.id, 300);
    const id = newId("hw");
    await query("INSERT INTO homework (id, course_id, title, details, due_at) VALUES ($1,$2,$3,$4,$5)", [id, course.id, title, details, dueAt]);
    await notifyBuyers(course, { title: "New homework", body: "{title} in {course}.", vars: { title } });
    return { ok: true, id };
  });
  // change the title, details or last date of a homework that is already given
  route("POST", "/teacher/homework/update", { role: "teacher" }, async ({ user, body }) => {
    const id = String(body.id ?? "");
    const old = (await query("SELECT h.id, h.title, h.due_at, c.id AS course_id, c.title AS course_title FROM homework h JOIN teacher_courses c ON c.id = h.course_id WHERE h.id = $1 AND c.teacher_id = $2", [id, user.id]))[0];
    if (!old) fail(404, "Not found.");
    const title = textIn(body.title, 3, 100, "Homework title must be 3 to 100 characters.");
    const details = String(body.details ?? "").trim().slice(0, 2000);
    const dueAt = dateIn(body.dueAt, "Pick the last date for this homework.");
    await query("UPDATE homework SET title = $2, details = $3, due_at = $4 WHERE id = $1", [id, title, details, dueAt]);
    // students hear about it only when the name or the last date changed
    if (old.title !== title || new Date(old.due_at).getTime() !== new Date(dueAt).getTime()) {
      await notifyBuyers({ id: old.course_id, title: old.course_title }, { title: "Homework updated", body: "{title} in {course} was changed.", vars: { title } });
    }
    return { ok: true };
  });
  route("POST", "/teacher/homework/delete", { role: "teacher" }, async ({ user, body }) => {
    const id = String(body.id ?? "");
    if (!(await query(ownedBy("homework"), [id, user.id])).length) fail(404, "Not found.");
    await query("DELETE FROM homework WHERE id = $1", [id]);
    return { ok: true };
  });

  route("POST", "/teacher/notes", { role: "teacher" }, async ({ user, body }) => {
    const course = await ownCourse(user, body.courseId);
    const title = textIn(body.title, 3, 100, "Note title must be 3 to 100 characters.");
    const text = String(body.body ?? "").trim().slice(0, 5000);
    const link = linkIn(body.link);
    if (!text && !link && body.withFiles !== true) fail(400, "Write the note, or add a file or a link.");
    await limitOf("lecture_notes", course.id, 300);
    const id = newId("ln");
    await query("INSERT INTO lecture_notes (id, course_id, title, body, link) VALUES ($1,$2,$3,$4,$5)", [id, course.id, title, text, link]);
    await notifyBuyers(course, { title: "New lecture note", body: "{title} in {course}.", vars: { title } });
    return { ok: true, id }; // the files (if any) are uploaded next, one by one, to /note-files/upload
  });
  route("POST", "/teacher/notes/delete", { role: "teacher" }, async ({ user, body }) => {
    const id = String(body.id ?? "");
    if (!(await query(ownedBy("lecture_notes"), [id, user.id])).length) fail(404, "Not found.");
    await query("DELETE FROM lecture_notes WHERE id = $1", [id]);
    return { ok: true };
  });

  // recorded video lessons: a link to a video that is already online (YouTube, Google Drive, Vimeo ...)
  route("POST", "/teacher/videos", { role: "teacher" }, async ({ user, body }) => {
    const course = await ownCourse(user, body.courseId);
    const title = textIn(body.title, 3, 100, "Video title must be 3 to 100 characters.");
    const details = String(body.details ?? "").trim().slice(0, 2000);
    let url = linkIn(body.url);
    if (body.fileId) { // a video that was uploaded to the database (see /teacher/video-files/*)
      const f = (await query("SELECT id FROM video_files WHERE id = $1 AND course_id = $2 AND uploader_id = $3 AND complete = true", [String(body.fileId), course.id, user.id]))[0];
      if (!f) fail(400, "Choose a video file.");
      url = videoPath(f.id);
    }
    if (!url) fail(400, "Paste the link of the video.");
    if (isBlobUrl(url) && !new URL(url).pathname.startsWith(`/videos/${course.id}/`)) fail(400, "Paste the link of the video."); // only files uploaded for this course
    await limitOf("course_videos", course.id, 300);
    await query("INSERT INTO course_videos (id, course_id, title, details, url) VALUES ($1,$2,$3,$4,$5)", [newId("cv"), course.id, title, details, url]);
    await notifyBuyers(course, { title: "New video lesson", body: "{title} in {course}.", vars: { title } });
    return { ok: true };
  });
  route("POST", "/teacher/videos/update", { role: "teacher" }, async ({ user, body }) => {
    const id = String(body.id ?? "");
    const old = (await query("SELECT t.url FROM course_videos t JOIN teacher_courses c ON c.id = t.course_id WHERE t.id = $1 AND c.teacher_id = $2", [id, user.id]))[0];
    if (!old) fail(404, "Not found.");
    const title = textIn(body.title, 3, 100, "Video title must be 3 to 100 characters.");
    const details = String(body.details ?? "").trim().slice(0, 2000);
    let url = old.url;
    if (!isUploaded(old.url)) { // a pasted link can be changed; an uploaded file cannot (upload a new video instead)
      url = linkIn(body.url);
      if (!url) fail(400, "Paste the link of the video.");
      if (isUploaded(url)) fail(400, "Paste the link of the video.");
    }
    await query("UPDATE course_videos SET title = $2, details = $3, url = $4 WHERE id = $1", [id, title, details, url]);
    return { ok: true };
  });
  route("POST", "/teacher/videos/delete", { role: "teacher" }, async ({ user, body }) => {
    const id = String(body.id ?? "");
    const old = (await query("SELECT t.url FROM course_videos t JOIN teacher_courses c ON c.id = t.course_id WHERE t.id = $1 AND c.teacher_id = $2", [id, user.id]))[0];
    if (!old) fail(404, "Not found.");
    await query("DELETE FROM course_videos WHERE id = $1", [id]);
    if (isDbVideo(old.url)) await query("DELETE FROM video_files WHERE id = $1", [old.url.split("/").pop()]); // its pieces go with it
    await blobDelete([old.url]);
    return { ok: true };
  });

  // Uploading a video file. A video is too big for one request on Vercel (4.5 MB), so the browser sends it straight to
  // Vercel Blob. This route only checks who is uploading and hands out a short-lived upload token. It needs the
  // BLOB_READ_WRITE_TOKEN environment variable (Vercel -> Storage -> Create -> Blob, connect it to the project).
  // blob: straight to Vercel Blob (big files). db: in pieces through this server into the database (works with no setup, smaller limit)
  route("GET", "/teacher/videos/upload-status", { role: "teacher" }, async () => {
    const blob = Boolean(process.env.BLOB_READ_WRITE_TOKEN);
    return { mode: blob ? "blob" : "db", maxBytes: blob ? MAX_VIDEO : MAX_DB_VIDEO, chunkSize: VIDEO_CHUNK };
  });

  // upload into the database, one piece at a time: start -> chunk (many times) -> finish -> add the video with its fileId
  route("POST", "/teacher/video-files/start", { role: "teacher" }, async ({ user, body }) => {
    const course = await ownCourse(user, body.courseId);
    const name = cleanFileName(body.name);
    const ext = (name.match(/\.([a-z0-9]+)$/i) || [])[1]?.toLowerCase();
    const mime = VIDEO_MIME[ext];
    const size = Math.floor(Number(body.size));
    if (!mime) fail(400, "Choose an MP4, WebM or MOV video.");
    if (!(size > 0)) fail(400, "Choose a video file.");
    if (size > MAX_DB_VIDEO) fail(413, "Video must be 100 MB or smaller. For a bigger video, add a YouTube or Google Drive link.");
    if (!(await allow(`videoup|${user.id}`, 40, 3600e3))) fail(429, "Too many uploads. Please wait a while and try again.");
    await query("DELETE FROM video_files WHERE uploader_id = $1 AND complete = false AND created_at < now() - interval '1 day'", [user.id]); // abandoned uploads
    const used = Number((await query("SELECT coalesce(sum(size), 0) AS n FROM video_files WHERE uploader_id = $1", [user.id]))[0].n);
    if (used + size > MAX_DB_VIDEO_TOTAL) fail(413, "You have used up the space for uploaded videos. Delete an old video or add a link.");
    const id = newId("vf");
    await query("INSERT INTO video_files (id, course_id, uploader_id, name, mime, size) VALUES ($1,$2,$3,$4,$5,$6)", [id, course.id, user.id, name, mime, size]);
    return { id, chunkSize: VIDEO_CHUNK, chunks: Math.ceil(size / VIDEO_CHUNK) };
  });
  route("POST", "/teacher/video-files/chunk", { role: "teacher", raw: true }, async ({ user, raw, query: q }) => {
    const f = (await query("SELECT id, size FROM video_files WHERE id = $1 AND uploader_id = $2 AND complete = false", [String(q.get("id") ?? ""), user.id]))[0];
    if (!f) fail(404, "Not found.");
    const size = Number(f.size), chunks = Math.ceil(size / VIDEO_CHUNK), idx = Number(q.get("index"));
    if (!Number.isInteger(idx) || idx < 0 || idx >= chunks) fail(400, "The upload was interrupted. Please try again.");
    if (raw.length !== (idx === chunks - 1 ? size - idx * VIDEO_CHUNK : VIDEO_CHUNK)) fail(400, "The upload was interrupted. Please try again.");
    // the start of an MP4 / MOV has "ftyp", the start of a WebM is an EBML header: anything else is not a video
    if (idx === 0 && !(raw.subarray(4, 8).toString("latin1") === "ftyp" || (raw[0] === 0x1a && raw[1] === 0x45 && raw[2] === 0xdf && raw[3] === 0xa3))) fail(400, "This does not look like a video file.");
    await query("INSERT INTO video_file_chunks (file_id, idx, data) VALUES ($1,$2,decode($3,'base64')) ON CONFLICT (file_id, idx) DO UPDATE SET data = EXCLUDED.data", [f.id, idx, raw.toString("base64")]);
    return { ok: true };
  });
  route("POST", "/teacher/video-files/finish", { role: "teacher" }, async ({ user, body }) => {
    const f = (await query("SELECT id, size FROM video_files WHERE id = $1 AND uploader_id = $2 AND complete = false", [String(body.id ?? ""), user.id]))[0];
    if (!f) fail(404, "Not found.");
    const got = (await query("SELECT count(*)::int AS n, coalesce(sum(length(data)), 0) AS bytes FROM video_file_chunks WHERE file_id = $1", [f.id]))[0];
    if (got.n !== Math.ceil(Number(f.size) / VIDEO_CHUNK) || Number(got.bytes) !== Number(f.size)) fail(400, "The upload was interrupted. Please try again.");
    await query("UPDATE video_files SET complete = true WHERE id = $1", [f.id]);
    return { ok: true, fileId: f.id };
  });
  route("POST", "/teacher/videos/upload-url", { role: "teacher" }, async ({ req, user, body }) => {
    if (!process.env.BLOB_READ_WRITE_TOKEN) fail(503, "Video upload is not set up on this site yet. Add the video as a link instead.");
    if (!(await allow(`videoup|${user.id}`, 40, 3600e3))) fail(429, "Too many uploads. Please wait a while and try again.");
    const { handleUpload } = await import("@vercel/blob/client");
    try {
      return await handleUpload({
        request: req, body,
        onBeforeGenerateToken: async (pathname, clientPayload) => {
          let courseId = "";
          try { courseId = String(JSON.parse(clientPayload || "{}").courseId ?? ""); } catch (e) { /* no payload */ }
          const course = await ownCourse(user, courseId);
          if (!pathname.startsWith(`videos/${course.id}/`) || pathname.includes("..")) fail(400, "Not allowed.");
          return { allowedContentTypes: ["video/mp4", "video/webm", "video/quicktime", "video/x-m4v"], maximumSizeInBytes: MAX_VIDEO, addRandomSuffix: true };
        },
      });
    } catch (e) {
      if (e instanceof HttpError) throw e;
      console.error("[talim] video upload token:", e?.message || e);
      fail(400, "Could not start the upload. Please try again.");
    }
  });

  // a student hands in (or updates) a homework of a course they joined
  route("POST", "/student/homework/submit", { role: "student" }, async ({ user, body }) => {
    const hwId = String(body.homeworkId ?? "");
    const ok = await query("SELECT 1 FROM homework h JOIN purchases p ON p.course_id = h.course_id AND p.student_id = $2 WHERE h.id = $1", [hwId, user.id]);
    if (!ok.length) fail(403, "You can only hand in homework of a course you joined.");
    const note = String(body.note ?? "").trim().slice(0, 1000);
    await query(
      `INSERT INTO homework_submissions (homework_id, student_id, note) VALUES ($1,$2,$3)
       ON CONFLICT (homework_id, student_id) DO UPDATE SET note = EXCLUDED.note, submitted_at = now()`,
      [hwId, user.id, note],
    );
    return { ok: true };
  });


  // ----- files and links on homework -----
  // who may add to a homework: its teacher (an attachment) or a student who joined the course (their hand-in)
  async function homeworkAccess(user, homeworkId) {
    if (user.role !== "teacher" && user.role !== "student") fail(403, "Not allowed.");
    if (!(await allow(`upload|${user.id}`, 60, 3600e3))) fail(429, "Too many uploads. Please wait a while and try again.");
    const hw = (await query("SELECT h.id, c.teacher_id, c.id AS course_id FROM homework h JOIN teacher_courses c ON c.id = h.course_id WHERE h.id = $1", [String(homeworkId ?? "")]))[0];
    if (!hw) fail(404, "This homework was not found.");
    let studentId = null;
    if (user.role === "teacher") { if (hw.teacher_id !== user.id) fail(404, "This homework was not found."); }
    else {
      if (!(await query("SELECT 1 FROM purchases WHERE student_id = $1 AND course_id = $2", [user.id, hw.course_id])).length) fail(403, "You can only hand in homework of a course you joined.");
      studentId = user.id;
    }
    return { hw, studentId };
  }
  const countsAsHandIn = (hw, studentId) => studentId && query("INSERT INTO homework_submissions (homework_id, student_id) VALUES ($1,$2) ON CONFLICT (homework_id, student_id) DO NOTHING", [hw.id, studentId]); // a hand-in with only files or links still counts

  // upload: the file itself is the request body; POST /api/files/upload?homeworkId=...  (teacher: an attachment, student: a hand-in)
  route("POST", "/files/upload", { raw: true }, async ({ user, raw, query: q, req }) => {
    const { hw, studentId } = await homeworkAccess(user, q.get("homeworkId"));
    if (!raw || !raw.length) fail(400, "Choose a file.");
    if (raw.length > MAX_FILE) fail(413, "File must be 4 MB or smaller. For a bigger file, add a link instead.");
    const name = cleanFileName(req.headers["x-file-name"]);
    const mime = fileMime(raw, name);
    if (!mime) fail(400, "This type of file cannot be uploaded. Add it as a link instead.");
    const have = (await query("SELECT count(*)::int AS n FROM homework_files WHERE homework_id = $1 AND student_id IS NOT DISTINCT FROM $2", [hw.id, studentId]))[0].n;
    if (have >= MAX_FILES_EACH) fail(400, "You can add up to 5 files. Remove one first.");
    const [row] = await query(
      "INSERT INTO homework_files (id, homework_id, student_id, uploader_id, name, mime, size, data) VALUES ($1,$2,$3,$4,$5,$6,$7,decode($8,'base64')) RETURNING id, homework_id, student_id, name, mime, size, created_at",
      [newId("hf"), hw.id, studentId, user.id, name, mime, raw.length, raw.toString("base64")],
    );
    await countsAsHandIn(hw, studentId);
    return { ok: true, file: fileRow(row) };
  });

  // files on a lecture note: the file itself is the request body; POST /api/note-files/upload?noteId=...  (only the teacher of the course)
  route("POST", "/note-files/upload", { role: "teacher", raw: true }, async ({ user, raw, query: q, req }) => {
    if (!(await allow(`upload|${user.id}`, 60, 3600e3))) fail(429, "Too many uploads. Please wait a while and try again.");
    const note = (await query("SELECT n.id FROM lecture_notes n JOIN teacher_courses c ON c.id = n.course_id WHERE n.id = $1 AND c.teacher_id = $2", [String(q.get("noteId") ?? ""), user.id]))[0];
    if (!note) fail(404, "This note was not found.");
    if (!raw || !raw.length) fail(400, "Choose a file.");
    if (raw.length > MAX_FILE) fail(413, "File must be 4 MB or smaller. For a bigger file, add a link instead.");
    const name = cleanFileName(req.headers["x-file-name"]);
    const mime = fileMime(raw, name);
    if (!mime) fail(400, "This type of file cannot be uploaded. Add it as a link instead.");
    if ((await query("SELECT count(*)::int AS n FROM note_files WHERE note_id = $1", [note.id]))[0].n >= MAX_NOTE_FILES) fail(400, "You can add up to {n} files. Remove one first.".replace("{n}", MAX_NOTE_FILES));
    const [row] = await query(
      "INSERT INTO note_files (id, note_id, uploader_id, name, mime, size, data) VALUES ($1,$2,$3,$4,$5,$6,decode($7,'base64')) RETURNING id, note_id, name, mime, size, created_at",
      [newId("nf"), note.id, user.id, name, mime, raw.length, raw.toString("base64")],
    );
    return { ok: true, file: noteFileRow(row) };
  });
  route("POST", "/note-files/delete", { role: "teacher" }, async ({ user, body }) => {
    const done = await query("DELETE FROM note_files f USING lecture_notes n, teacher_courses c WHERE f.id = $1 AND n.id = f.note_id AND c.id = n.course_id AND c.teacher_id = $2 RETURNING f.id", [String(body.id ?? ""), user.id]);
    if (!done.length) fail(404, "Not found.");
    return { ok: true };
  });

  // a link (Google Drive, YouTube, any website) on a homework, same rules as a file
  route("POST", "/homework-links/add", async ({ user, body }) => {
    const { hw, studentId } = await homeworkAccess(user, body.homeworkId);
    const url = linkIn(body.url);
    if (!url) fail(400, "Enter a link that starts with http:// or https://.");
    const title = String(body.title ?? "").trim().slice(0, 100);
    const have = (await query("SELECT count(*)::int AS n FROM homework_links WHERE homework_id = $1 AND student_id IS NOT DISTINCT FROM $2", [hw.id, studentId]))[0].n;
    if (have >= MAX_LINKS_EACH) fail(400, "You can add up to 10 links. Remove one first.");
    await query("INSERT INTO homework_links (id, homework_id, student_id, uploader_id, url, title) VALUES ($1,$2,$3,$4,$5,$6)", [newId("hl"), hw.id, studentId, user.id, url, title]);
    await countsAsHandIn(hw, studentId);
    return { ok: true };
  });
  route("POST", "/homework-links/delete", async ({ user, body }) => {
    const done = await query("DELETE FROM homework_links WHERE id = $1 AND uploader_id = $2 RETURNING id", [String(body.id ?? ""), user.id]);
    if (!done.length) fail(404, "Not found.");
    return { ok: true };
  });

  route("POST", "/files/delete", async ({ user, body }) => {
    const done = await query("DELETE FROM homework_files WHERE id = $1 AND uploader_id = $2 RETURNING id", [String(body.id ?? ""), user.id]);
    if (!done.length) fail(404, "Not found.");
    return { ok: true };
  });

  async function serveNoteFile(res, user, id) {
    const f = (await query("SELECT f.id, f.name, f.mime, n.course_id, c.teacher_id FROM note_files f JOIN lecture_notes n ON n.id = f.note_id JOIN teacher_courses c ON c.id = n.course_id WHERE f.id = $1", [id]))[0];
    let allowed = false;
    if (f) {
      if (user.role === "teacher") allowed = f.teacher_id === user.id;
      else if (user.role === "student") allowed = (await query("SELECT 1 FROM purchases WHERE student_id = $1 AND course_id = $2", [user.id, f.course_id])).length > 0;
    }
    if (!allowed) fail(404, "Not found.");
    const data = Buffer.from((await query("SELECT encode(data, 'base64') AS b FROM note_files WHERE id = $1", [id]))[0].b, "base64");
    res.writeHead(200, {
      "Content-Type": f.mime, "Content-Length": data.length, "Cache-Control": "private, max-age=3600", "X-Content-Type-Options": "nosniff",
      "Content-Disposition": `${INLINE.has(f.mime) ? "inline" : "attachment"}; filename*=UTF-8''${encodeURIComponent(f.name)}`,
    });
    res.end(data);
  }

  // who may open a file: its teacher; a student who joined the course (the teacher's files, and their own hand-ins); a parent of such a student
  async function serveFile(req, res, user, id) {
    if (id.startsWith("nf_")) return serveNoteFile(res, user, id);
    const f = (await query(
      "SELECT f.id, f.student_id, f.name, f.mime, f.size, h.course_id, c.teacher_id FROM homework_files f JOIN homework h ON h.id = f.homework_id JOIN teacher_courses c ON c.id = h.course_id WHERE f.id = $1", [id],
    ))[0];
    let allowed = false;
    if (f) {
      if (user.role === "teacher") allowed = f.teacher_id === user.id;
      else if (user.role === "student") allowed = (f.student_id === null || f.student_id === user.id) && (await query("SELECT 1 FROM purchases WHERE student_id = $1 AND course_id = $2", [user.id, f.course_id])).length > 0;
      else if (user.role === "parent") allowed = (await query("SELECT 1 FROM links l JOIN purchases p ON p.student_id = l.student_id AND p.course_id = $2 WHERE l.parent_id = $1 AND ($3::text IS NULL OR l.student_id = $3)", [user.id, f.course_id, f.student_id])).length > 0;
    }
    if (!allowed) fail(404, "Not found.");
    const data = Buffer.from((await query("SELECT encode(data, 'base64') AS b FROM homework_files WHERE id = $1", [id]))[0].b, "base64");
    res.writeHead(200, {
      "Content-Type": f.mime, "Content-Length": data.length, "Cache-Control": "private, max-age=3600", "X-Content-Type-Options": "nosniff",
      "Content-Disposition": `${INLINE.has(f.mime) ? "inline" : "attachment"}; filename*=UTF-8''${encodeURIComponent(f.name)}`,
    });
    res.end(data);
  }

  // plays an uploaded video: the teacher of the course and students who joined it. The browser asks for one range at a time;
  // every answer is at most one stored piece (3 MB), so it stays under the 4.5 MB answer limit of Vercel.
  async function serveVideo(req, res, user, id) {
    const f = (await query("SELECT v.id, v.mime, v.size, v.complete, v.course_id, c.teacher_id FROM video_files v JOIN teacher_courses c ON c.id = v.course_id WHERE v.id = $1", [id]))[0];
    let allowed = false;
    if (f && f.complete) {
      if (user.role === "teacher") allowed = f.teacher_id === user.id;
      else if (user.role === "student") allowed = (await query("SELECT 1 FROM purchases WHERE student_id = $1 AND course_id = $2", [user.id, f.course_id])).length > 0;
    }
    if (!allowed) fail(404, "Not found.");
    const size = Number(f.size);
    const m = /^bytes=(\d*)-(\d*)$/.exec(String(req.headers.range || ""));
    let start = 0, end = size - 1;
    if (m && (m[1] || m[2])) {
      if (m[1] === "") start = Math.max(0, size - Number(m[2])); // the last N bytes
      else { start = Number(m[1]); if (m[2]) end = Math.min(end, Number(m[2])); }
    }
    if (start >= size || start > end) { res.writeHead(416, { "Content-Range": `bytes */${size}` }); res.end(); return; }
    const idx = Math.floor(start / VIDEO_CHUNK);
    end = Math.min(end, (idx + 1) * VIDEO_CHUNK - 1);
    const row = (await query("SELECT encode(data, 'base64') AS b FROM video_file_chunks WHERE file_id = $1 AND idx = $2", [f.id, idx]))[0];
    if (!row) fail(404, "Not found.");
    const data = Buffer.from(row.b, "base64").subarray(start - idx * VIDEO_CHUNK, end - idx * VIDEO_CHUNK + 1);
    const whole = start === 0 && end === size - 1;
    res.writeHead(whole ? 200 : 206, {
      "Content-Type": f.mime, "Accept-Ranges": "bytes", "Content-Length": data.length, "Cache-Control": "private, max-age=3600", "X-Content-Type-Options": "nosniff",
      ...(whole ? {} : { "Content-Range": `bytes ${start}-${end}/${size}` }),
    });
    res.end(data);
  }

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
  // a file sent as the raw request body
  const readRaw = async (req) => {
    if (Number(req.headers["content-length"] || 0) > MAX_FILE + 1024) throw new HttpError(413, "File must be 4 MB or smaller. For a bigger file, add a link instead.");
    const b = req.body; // Vercel has already read it
    if (Buffer.isBuffer(b)) return b;
    if (b !== undefined && b !== null) throw new HttpError(400, "Something went wrong. Please try again.");
    return new Promise((resolve, reject) => {
      let size = 0; const chunks = [];
      req.on("data", (c) => { size += c.length; if (size > MAX_FILE + 1024) { reject(new HttpError(413, "File must be 4 MB or smaller. For a bigger file, add a link instead.")); req.destroy(); } else chunks.push(c); });
      req.on("end", () => resolve(Buffer.concat(chunks)));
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
      const fileId = req.method === "GET" && url.pathname.startsWith("/api/files/") ? decodeURIComponent(url.pathname.slice(11)) : "";
      const videoId = req.method === "GET" && url.pathname.startsWith("/api/video-files/") ? decodeURIComponent(url.pathname.slice(17)) : "";
      const r = fileId || videoId ? null : routes.get(`${req.method} ${url.pathname.slice(4)}`);
      if (!r && !fileId && !videoId) fail(404, "Not found.");
      if (req.method !== "GET") { // block other websites from posting to the API with the visitor's cookie
        const origin = req.headers.origin;
        if (origin && new URL(origin).host !== req.headers.host) fail(403, "Not allowed.");
      }
      await ensureSchema();
      const user = await userOf(req);
      if (fileId) {
        if (!user) fail(401, "Please log in again.");
        await serveFile(req, res, user, fileId);
        return true;
      }
      if (videoId) {
        if (!user) fail(401, "Please log in again.");
        await serveVideo(req, res, user, videoId);
        return true;
      }
      if (r.auth && !user) fail(401, "Please log in again.");
      if (r.role && user.role !== r.role) fail(403, "Not allowed.");
      const raw = r.raw ? await readRaw(req) : null;
      const body = r.raw || req.method === "GET" ? {} : await readBody(req);
      send(res, 200, await r.fn({ req, res, user, body, raw, query: url.searchParams }));
    } catch (e) {
      if (e instanceof HttpError) return send(res, e.status, { error: e.message }), true;
      console.error("[talim] error:", e);
      send(res, 500, { error: "Something went wrong on the server. Please try again." });
    }
    return true;
  };
}
