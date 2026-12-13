import { useMemo } from "react";
import { notices as demoStudentNotices } from "../data/student.js";
import { useSession, getSession } from "./session.js";
import { useDb, act } from "./db.js";
import { useDemoNotices, markDemoRead, markDemoNoticeRead } from "./family.js";

// Notices for whoever is logged in (student or parent, demo or real).
// -> [{ id, title, body, unread, date | iso, vars? }]   Show them with nt() and nd() below.
export function useNotices() {
  const user = useSession();
  const db = useDb();
  const demoParent = useDemoNotices();
  return useMemo(() => {
    if (!user) return [];
    if (user.demo) return user.role === "parent" ? demoParent : demoStudentNotices;
    return db.notices.filter((n) => n.userId === user.id).map((n) => ({ ...n, unread: !n.read }));
  }, [user, db, demoParent]);
}

export function markAllRead() {
  const me = getSession();
  if (!me) return;
  if (me.demo) { if (me.role === "parent") markDemoRead(); return; }
  act("/notices/read");
}

// text of a notice in the current language; names inside {placeholders} stay as typed, course titles get translated
export const nt = (t, n, field) => t(n[field], Object.fromEntries(Object.entries(n.vars || {}).map(([k, v]) => [k, t(v)])));
// date of a notice: real ones have an ISO time, the demo ones a ready-made text
export const nd = (t, date, n) => (n.iso ? date(n.iso) : t(n.date));

// mark one notice as read (opening it)
export function markRead(n) {
  const me = getSession();
  if (!me || !n.unread) return;
  if (me.demo) { if (me.role === "parent") markDemoNoticeRead(n.id); return; }
  act("/notices/read", { id: n.id });
}

// where a notice leads when it is opened; anything not listed goes to the Notices page
const GOES_TO = {
  parent: {
    "{name} accepted your request": "/parent/children",
    "{name} declined your request": "/parent/children",
    "{name} unlinked your account": "/parent/children",
    "Weekly progress report is ready": "/parent/children",
    "Nusrat missed 3 study days": "/parent/children",
  },
  student: {
    "New parent request": "/student/family",
    "A parent unlinked from your account": "/student/family",
    "A new course is ready": "/student/courses",
    "Join your course group!": "/student/courses",
    "New lessons added": "/student/courses",
  },
};
GOES_TO.teacher = { "New enrollment": "/teacher/students" };
const toCourse = (n) => (n.vars?.courseId ? `/student/courses/${n.vars.courseId}` : "/student/courses");
Object.assign(GOES_TO.student, { "New class scheduled": toCourse, "New homework": toCourse, "Homework updated": toCourse, "New video lesson": toCourse, "Live class started": toCourse, "New lecture note": toCourse });
export const noticeTarget = (n, role) => {
  const to = GOES_TO[role]?.[n.title];
  return (typeof to === "function" ? to(n) : to) || `/${role}/notices`;
};
