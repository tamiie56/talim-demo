import { useMemo } from "react";
import { useSession, getSession } from "./session.js";
import { useDb, act } from "./db.js";
import { useDemoNotices, markDemoRead, markDemoNoticeRead, useDemoStudentNotices, markDemoStudentRead, markDemoStudentNoticeRead } from "./family.js";

// Notices for whoever is logged in (student or parent, demo or real).
// -> [{ id, title, body, unread, date | iso, vars? }]   Show them with nt() and nd() below.
export function useNotices() {
  const user = useSession();
  const db = useDb();
  const demoParent = useDemoNotices();
  const demoStudent = useDemoStudentNotices();
  return useMemo(() => {
    if (!user) return [];
    if (user.demo) return user.role === "parent" ? demoParent : demoStudent;
    return db.notices.filter((n) => n.userId === user.id).map((n) => ({ ...n, unread: !n.read }));
  }, [user, db, demoParent, demoStudent]);
}

export function markAllRead() {
  const me = getSession();
  if (!me) return;
  if (me.demo) { if (me.role === "parent") markDemoRead(); else markDemoStudentRead(); return; }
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
  if (me.demo) { if (me.role === "parent") markDemoNoticeRead(n.id); else markDemoStudentNoticeRead(n.id); return; }
  act("/notices/read", { id: n.id });
}

// where a notice leads when it is opened; anything not listed goes to the Notices page
const GOES_TO = {
  parent: {
    "{name} accepted your request": "/parent/children",
    "{name} declined your request": "/parent/children",
    "{name} unlinked your account": "/parent/children",
    "Weekly progress report is ready": "/parent/children",
    "Course cancel request": "/parent/payments",
    "Your child joined a course": "/parent/children",
    "Your child left a course": "/parent/children",
    "Your child was removed from a course": "/parent/children",
    "Nusrat missed 3 study days": "/parent/children",
  },
  student: {
    "New parent request": "/student/family",
    "A parent unlinked from your account": "/student/family",
    "A new course is ready": "/student/courses",
    "A course was removed": "/student/courses",
    "Cancel request declined": "/student/courses",
    "You were removed from a course": "/student/courses",
    "Join your course group!": "/student/courses",
    "New lessons added": "/student/courses",
  },
};
GOES_TO.teacher = { "Enrollment cancelled": "/teacher/students", "New enrollment": (n) => (n.vars?.studentId ? `/teacher/students/${n.vars.studentId}` : "/teacher/students") }; // a new student: straight to their profile
const toCourse = (n) => (n.vars?.courseId ? `/student/courses/${n.vars.courseId}` : "/student/courses");
Object.assign(GOES_TO.student, { "New class scheduled": toCourse, "New homework": toCourse, "Homework updated": toCourse, "New video lesson": toCourse, "Live class started": toCourse, "New lecture note": toCourse });
export const noticeTarget = (n, role) => {
  const to = GOES_TO[role]?.[n.title];
  return (typeof to === "function" ? to(n) : to) || `/${role}/notices`;
};

// the button inside an opened notice: where it leads and what to call it (null when the notice has nowhere to go but the Notices page)
const ACTION_LABELS = [[/^\/student\/courses\/.+/, "Open course"], [/^\/student\/courses/, "My courses"], [/^\/student\/family/, "Family"], [/^\/parent\/children/, "My children"], [/^\/parent\/payments/, "Payments"], [/^\/teacher\/students\/.+/, "Student profile"], [/^\/teacher\/students/, "Students"]];
export function noticeAction(n, role) {
  const to = noticeTarget(n, role);
  if (to === `/${role}/notices`) return null;
  return { to, label: ACTION_LABELS.find(([re]) => re.test(to))?.[1] || "Open" };
}
