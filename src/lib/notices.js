import { useMemo } from "react";
import { notices as demoStudentNotices } from "../data/student.js";
import { useSession, getSession } from "./session.js";
import { useDb, mutate } from "./db.js";
import { useDemoNotices, markDemoRead } from "./family.js";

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
  mutate((db) => ({ ...db, notices: db.notices.map((n) => (n.userId === me.id ? { ...n, read: true } : n)) }));
}

// text of a notice in the current language; names inside {placeholders} stay as typed, course titles get translated
export const nt = (t, n, field) => t(n[field], Object.fromEntries(Object.entries(n.vars || {}).map(([k, v]) => [k, t(v)])));
// date of a notice: real ones have an ISO time, the demo ones a ready-made text
export const nd = (t, date, n) => (n.iso ? date(n.iso) : t(n.date));
