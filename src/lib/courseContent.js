import { useEffect, useState } from "react";
import { useDb, act, refresh } from "./db.js";
import { api } from "./api.js";

// Classes, attendance, homework and lecture notes of the courses teachers make (see contentFor() in server/api.js).
// The server only sends each person what they may see: a teacher everything of their courses,
// a student their own marks and hand-ins, a parent their children's.
export const useContent = () => useDb().content;

const time = (x) => new Date(x).getTime();
// a class counts as "upcoming" until two hours after it started
export const isUpcoming = (s) => time(s.startsAt) >= Date.now() - 2 * 36e5;
// ...and as "live" from 10 minutes before it starts until then
export const isLive = (s) => { const d = Date.now() - time(s.startsAt); return d >= -10 * 6e4 && d <= 2 * 36e5; };
// re-renders the page every `ms` so "Live now" appears and disappears by itself without a refresh
export function useTick(ms = 30000) {
  const [, set] = useState(0);
  useEffect(() => { const id = setInterval(() => set((n) => n + 1), ms); return () => clearInterval(id); }, [ms]);
}
// a free video-call room nobody can guess (Jitsi Meet needs no account to join); the teacher may paste a Google Meet or Zoom link instead
export function newRoomLink() {
  const a = new Uint8Array(8);
  crypto.getRandomValues(a);
  return `https://meet.jit.si/Talim-${[...a].map((n) => "abcdefghijkmnpqrstuvwxyz23456789"[n % 32]).join("")}`;
}
export const upcoming = (sessions) => sessions.filter(isUpcoming).sort((a, b) => time(a.startsAt) - time(b.startsAt));
export const past = (sessions) => sessions.filter((s) => !isUpcoming(s)).sort((a, b) => time(b.startsAt) - time(a.startsAt));

// { total, present, late, absent, pct } from the marks of one student (late counts as attended)
export function attendanceStats(marks) {
  const present = marks.filter((m) => m.status === "present").length;
  const late = marks.filter((m) => m.status === "late").length;
  const absent = marks.filter((m) => m.status === "absent").length;
  const total = present + late + absent;
  return { total, present, late, absent, pct: total ? Math.round(((present + late) / total) * 100) : 0 };
}

// "done" | "late" (handed in after the last date) | "overdue" | "pending"
export function homeworkState(hw, submission) {
  if (submission) return time(submission.submittedAt) > time(hw.dueAt) ? "late" : "done";
  return time(hw.dueAt) < Date.now() ? "overdue" : "pending";
}

// every action returns the server's answer ({ ok } or { error }); the data reloads by itself
export const addSession = (b) => act("/teacher/sessions", b);
export const deleteSession = (id) => act("/teacher/sessions/delete", { id });
export const saveAttendance = (sessionId, marks) => act("/teacher/attendance", { sessionId, marks });
export const addHomework = (b) => act("/teacher/homework", b);
export const updateHomework = (b) => act("/teacher/homework/update", b); // { id, title, details, dueAt }
export const deleteHomework = (id) => act("/teacher/homework/delete", { id });
export const addNote = (b) => act("/teacher/notes", b);
export const deleteNote = (id) => act("/teacher/notes/delete", { id });
export const addVideo = (b) => act("/teacher/videos", b); // { courseId, title, details, url }
export const updateSession = (b) => act("/teacher/sessions/update", b); // { id, title, startsAt, link }
export const updateVideo = (b) => act("/teacher/videos/update", b); // { id, title, details, url }
export const deleteVideo = (id) => act("/teacher/videos/delete", { id });
export const submitHomework = (homeworkId, note) => act("/student/homework/submit", { homeworkId, note });

// <input type="datetime-local"> gives local time without a zone; the server wants an ISO time
export const toIso = (local) => { const d = new Date(local); return Number.isNaN(d.getTime()) ? "" : d.toISOString(); };
// ...and the other way round: an ISO time from the server into the value of that input (to edit a saved date)
export const toLocalInput = (iso) => {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
};

/* ---------- files and links on homework (files are stored by the server, see /api/files in server/api.js) ---------- */
// Any kind of file can be uploaded (documents, sheets, slides, zip, audio, video, photos, PDF ...) except types a browser or computer could run.
// Same list as BLOCKED_EXT in server/api.js. A bigger file than 4 MB goes in as a link instead.
export const MAX_FILE = 4 * 1024 * 1024;
export const MAX_FILES = 5;
export const MAX_LINKS = 10;
export const MAX_NOTE_FILES = 10; // per lecture note
export const BLOCKED_EXT = /\.(html?|xhtml|svgz?|xml|m?js|jsx|exe|msi|bat|cmd|com|scr|dll|sh|php|jar|apk|vbs|ps1|app|dmg|iso|swf|hta|lnk)$/i;
export const fileUrl = (f) => `/api/files/${f.id}`;
export const isImage = (f) => /^image\/(jpeg|png|webp|gif)$/.test(String(f.mime));
export const isPdf = (f) => f.mime === "application/pdf";
export const extOf = (name) => ((String(name).match(/\.([a-z0-9]+)$/i) || [])[1] || "").toUpperCase();
export const filesOf = (files, homeworkId, studentId) => files.filter((f) => f.homeworkId === homeworkId && (f.studentId || null) === (studentId || null));
export const noteFilesOf = (files, noteId) => (files || []).filter((f) => f.noteId === noteId);
export const linksOf = (links, homeworkId, studentId) => (links || []).filter((l) => l.homeworkId === homeworkId && (l.studentId || null) === (studentId || null));
export const sizeText = (n) => (n >= 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);

// links: people often paste "drive.google.com/..." without https://, so add it. Returns "" when it is not a link at all.
export function cleanUrl(raw) {
  let x = String(raw || "").trim();
  if (!x) return "";
  if (!/^[a-z][a-z0-9+.-]*:/i.test(x)) x = `https://${x}`;
  return /^https?:\/\/[^\s]+\.[^\s]+$/i.test(x) ? x : "";
}
// A video link that can play inside the page: { src, thumb } for YouTube, Vimeo and Google Drive; null for any other website
// (those open in a new tab). Only these hosts are ever put in an iframe.
// an uploaded video file (kept in Vercel Blob or in our database) plays in the browser's own player
export const isUploadedVideo = (url) => {
  if (/^\/api\/video-files\/[\w-]+$/.test(String(url))) return true;
  try { return new URL(url).hostname.endsWith(".blob.vercel-storage.com"); } catch (e) { return false; }
};
export const VIDEO_TYPES = "video/mp4,video/webm,video/quicktime,.mp4,.webm,.mov,.m4v";
export const sizeLimitText = (bytes) => (bytes >= 1024 ** 3 ? `${Math.round(bytes / 1024 ** 3)} GB` : `${Math.round(bytes / 1048576)} MB`);
// how videos can be uploaded on this site: { mode: "blob" (Vercel Blob, up to 1 GB) | "db" (our database, smaller limit), maxBytes, chunkSize }
export async function videoUploadStatus() {
  const r = await api("/teacher/videos/upload-status", { method: "GET" });
  return r.error ? null : r;
}

// send a video file to the server in 3 MB pieces (a request may be 4.5 MB at most); resolves { fileId } or { error }
async function uploadVideoInPieces(courseId, file, onProgress) {
  const start = await api("/teacher/video-files/start", { body: { courseId, name: file.name, size: file.size } });
  if (start.error) return { error: start.error };
  for (let i = 0; i < start.chunks; i++) {
    const piece = file.slice(i * start.chunkSize, (i + 1) * start.chunkSize);
    let ok = false, lastError = "The upload was interrupted. Please try again.";
    for (let tryNo = 0; tryNo < 3 && !ok; tryNo++) { // a weak connection may drop one piece: send that piece again
      try {
        const res = await fetch(`/api/teacher/video-files/chunk?id=${encodeURIComponent(start.id)}&index=${i}`, { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/octet-stream" }, body: piece });
        if (res.ok) ok = true;
        else { const d = await res.json().catch(() => ({})); lastError = d.error || lastError; if (res.status >= 400 && res.status < 500) break; }
      } catch (e) { /* network error: try again */ }
    }
    if (!ok) return { error: lastError };
    onProgress?.(Math.round(((i + 1) / start.chunks) * 100));
  }
  const done = await api("/teacher/video-files/finish", { body: { id: start.id } });
  return done.error ? { error: done.error } : { fileId: done.fileId };
}

// upload a video file; resolves { url } (Vercel Blob) or { fileId } (our database), or { error }
export async function uploadVideoFile(courseId, file, onProgress) {
  if (!/\.(mp4|webm|mov|m4v)$/i.test(file.name)) return { error: "Choose an MP4, WebM or MOV video." };
  const st = await videoUploadStatus();
  if (!st) return { error: "Cannot reach the server. Check your connection and try again." };
  if (file.size > st.maxBytes) return { error: st.mode === "blob" ? "Video must be 1 GB or smaller. Upload it to YouTube or Google Drive and add the link instead." : "Video must be 100 MB or smaller. For a bigger video, add a YouTube or Google Drive link." };
  if (st.mode === "db") return uploadVideoInPieces(courseId, file, onProgress);
  try {
    const { upload } = await import("@vercel/blob/client"); // loaded only when a video is uploaded
    const safe = file.name.replace(/[^\w.-]+/g, "_").slice(-80);
    const blob = await upload(`videos/${courseId}/${safe}`, file, {
      access: "public", handleUploadUrl: "/api/teacher/videos/upload-url", clientPayload: JSON.stringify({ courseId }),
      multipart: file.size > 20 * 1024 * 1024, onUploadProgress: (e) => onProgress?.(Math.round(e.percentage)),
    });
    return { url: blob.url };
  } catch (e) {
    return { error: "The video could not be uploaded. Check your internet and try again." };
  }
}
export function videoEmbed(url) {
  let u;
  try { u = new URL(url); } catch (e) { return null; }
  const host = u.hostname.replace(/^www\.|^m\./, "");
  const clean = (x) => (/^[\w-]{6,20}$/.test(x || "") ? x : "");
  if (host === "youtu.be" || host === "youtube.com" || host === "youtube-nocookie.com") {
    const id = clean(host === "youtu.be" ? u.pathname.split("/")[1] : u.searchParams.get("v") || (u.pathname.match(/^\/(?:embed|shorts|live)\/([\w-]+)/) || [])[1]);
    if (id) return { src: `https://www.youtube-nocookie.com/embed/${id}?rel=0`, thumb: `https://i.ytimg.com/vi/${id}/mqdefault.jpg` };
  }
  if (host === "vimeo.com") {
    const id = (u.pathname.match(/\/(\d{6,12})/) || [])[1];
    if (id) return { src: `https://player.vimeo.com/video/${id}`, thumb: "" };
  }
  if (host === "drive.google.com") {
    const id = clean((u.pathname.match(/\/file\/d\/([\w-]+)/) || [])[1] || u.searchParams.get("id"));
    if (id) return { src: `https://drive.google.com/file/d/${id}/preview`, thumb: "" };
  }
  return null;
}
export const hostOf = (url) => { try { return new URL(url).hostname.replace(/^www\./, ""); } catch (e) { return url; } };

export const addHomeworkLink = (homeworkId, url, title) => act("/homework-links/add", { homeworkId, url, title });
export const deleteHomeworkLink = (id) => act("/homework-links/delete", { id });
// saves several links one after another; resolves { errors: [{ name, error }] } (the data reloads by itself)
export async function addLinks(homeworkId, links) {
  const errors = [];
  for (const l of links) { const r = await addHomeworkLink(homeworkId, l.url, l.title); if (r.error) errors.push({ name: l.title || hostOf(l.url), error: r.error }); }
  return { errors };
}

// phone photos are big: shrink them to at most 1600 px (JPEG) before sending. PDFs are sent as they are.
async function shrink(file) {
  if (!/^image\/(jpeg|png|webp)$/.test(file.type) || (file.size < 700 * 1024 && file.type !== "image/webp")) return file;
  try {
    const bmp = await createImageBitmap(file);
    const k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bmp.width * k); canvas.height = Math.round(bmp.height * k);
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, canvas.width, canvas.height); // a PNG with a clear background would turn black
    ctx.drawImage(bmp, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise((r) => canvas.toBlob(r, "image/jpeg", 0.82));
    if (!blob || blob.size >= file.size) return file;
    return new File([blob], file.name.replace(/\.\w+$/, "") + ".jpg", { type: "image/jpeg" });
  } catch (e) { return file; }
}

async function uploadOne(homeworkId, original, path = "/api/files/upload", key = "homeworkId") {
  const file = await shrink(original);
  if (BLOCKED_EXT.test(file.name)) return { error: "This type of file cannot be uploaded. Add it as a link instead." };
  if (file.size > MAX_FILE) return { error: "File must be 4 MB or smaller. For a bigger file, add a link instead." };
  let res;
  try {
    res = await fetch(`${path}?${key}=${encodeURIComponent(homeworkId)}`, {
      method: "POST", credentials: "same-origin",
      headers: { "Content-Type": "application/octet-stream", "X-File-Name": encodeURIComponent(file.name) },
      body: file,
    });
  } catch (e) { return { error: "Cannot reach the server. Check your connection and try again." }; }
  let data = {};
  try { data = await res.json(); } catch (e) { /* not JSON, e.g. a size limit page */ }
  if (!res.ok) return { error: data.error || (res.status === 413 ? "File must be 4 MB or smaller. For a bigger file, add a link instead." : "Something went wrong. Please try again.") };
  return data;
}

// uploads one after another; resolves { errors: [{ name, error }] } and reloads the data
export async function uploadFiles(homeworkId, files) {
  const errors = [];
  for (const f of files) { const r = await uploadOne(homeworkId, f); if (r.error) errors.push({ name: f.name, error: r.error }); }
  await refresh();
  return { errors };
}
export const deleteFile = (id) => act("/files/delete", { id });

// files on a lecture note: same rules (any kind except programs and web pages, 4 MB each); the teacher adds them, the students open them
export async function uploadNoteFiles(noteId, files) {
  const errors = [];
  for (const f of files) { const r = await uploadOne(noteId, f, "/api/note-files/upload", "noteId"); if (r.error) errors.push({ name: f.name, error: r.error }); }
  await refresh();
  return { errors };
}
export const deleteNoteFile = (id) => act("/note-files/delete", { id });
