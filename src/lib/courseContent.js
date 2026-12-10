import { useDb, act, refresh } from "./db.js";

// Classes, attendance, homework and lecture notes of the courses teachers make (see contentFor() in server/api.js).
// The server only sends each person what they may see: a teacher everything of their courses,
// a student their own marks and hand-ins, a parent their children's.
export const useContent = () => useDb().content;

const time = (x) => new Date(x).getTime();
// a class counts as "upcoming" until an hour after it started
export const isUpcoming = (s) => time(s.startsAt) >= Date.now() - 36e5;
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
export const deleteHomework = (id) => act("/teacher/homework/delete", { id });
export const addNote = (b) => act("/teacher/notes", b);
export const deleteNote = (id) => act("/teacher/notes/delete", { id });
export const submitHomework = (homeworkId, note) => act("/student/homework/submit", { homeworkId, note });

// <input type="datetime-local"> gives local time without a zone; the server wants an ISO time
export const toIso = (local) => { const d = new Date(local); return Number.isNaN(d.getTime()) ? "" : d.toISOString(); };

/* ---------- photos and PDFs on homework (stored by the server, see /api/files in server/api.js) ---------- */
export const MAX_FILE = 4 * 1024 * 1024;
export const MAX_FILES = 5;
export const ACCEPT = "image/jpeg,image/png,image/webp,application/pdf";
export const fileUrl = (f) => `/api/files/${f.id}`;
export const isImage = (f) => String(f.mime).startsWith("image/");
export const filesOf = (files, homeworkId, studentId) => files.filter((f) => f.homeworkId === homeworkId && (f.studentId || null) === (studentId || null));
export const sizeText = (n) => (n >= 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);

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

async function uploadOne(homeworkId, original) {
  const file = await shrink(original);
  if (file.size > MAX_FILE) return { error: "File must be 4 MB or smaller." };
  let res;
  try {
    res = await fetch(`/api/files/upload?homeworkId=${encodeURIComponent(homeworkId)}`, {
      method: "POST", credentials: "same-origin",
      headers: { "Content-Type": "application/octet-stream", "X-File-Name": encodeURIComponent(file.name) },
      body: file,
    });
  } catch (e) { return { error: "Cannot reach the server. Check your connection and try again." }; }
  let data = {};
  try { data = await res.json(); } catch (e) { /* not JSON, e.g. a size limit page */ }
  if (!res.ok) return { error: data.error || (res.status === 413 ? "File must be 4 MB or smaller." : "Something went wrong. Please try again.") };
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
