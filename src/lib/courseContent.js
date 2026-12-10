import { useDb, act } from "./db.js";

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
