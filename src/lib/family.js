import { useMemo, useSyncExternalStore } from "react";
import { baseChildren, parentNotices } from "../data/parent.js";
import { notices as studentNotices } from "../data/student.js";
import { getCourses, useCourses } from "./catalog.js";
import { useSession, getSession } from "./session.js";
import { useDb, act } from "./db.js";
import { studentView } from "./studentData.js";
import { unlink } from "./links.js";

// Data for the parent panel.
//   real parent -> children are the students who approved the link (see links.js); purchases and goals come from the server (db.js)
//   demo parent -> the old localStorage demo below (sample children, "Add child" works without an account)
// The pages only use useFamily() and the actions at the bottom, so they behave the same for both.
const KEY = "talim:family";
const listeners = new Set();
const empty = { extraChildren: [], purchases: [], goals: {}, overrides: {}, removed: [], cancelled: [], readNotices: [], readStudentNotices: [] };

const read = () => {
  try { return { ...empty, ...JSON.parse(localStorage.getItem(KEY)) }; } catch (e) { return empty; }
};
let cache = typeof window !== "undefined" ? read() : empty;

const commit = (next) => {
  cache = next;
  try { localStorage.setItem(KEY, JSON.stringify(next)); } catch (e) { /* storage blocked: lasts until refresh */ }
  listeners.forEach((l) => l());
};
const subscribe = (cb) => {
  listeners.add(cb);
  const onStorage = (e) => { if (e.key === KEY) { cache = read(); cb(); } };
  window.addEventListener("storage", onStorage);
  return () => { listeners.delete(cb); window.removeEventListener("storage", onStorage); };
};

const blankChild = (c) => ({
  school: "", lastActive: "Not active yet", enrolled: [], goalMin: 30, subjects: [], tests: [],
  week: ["Wed", "Thu", "Fri", "Sat", "Sun", "Mon", "Tue"].map((day) => ({ day, min: 0 })),
  streak: { days: 0, goalMin: 30 }, prep: { subjects: 0, chapters: [0, 0], questions: [0, 0], accuracy: 0, progress: 0 },
  ...c,
});

function build(state) {
  return [...baseChildren, ...state.extraChildren.map(blankChild)]
    .filter((c) => !state.removed.includes(c.id))
    .map((c) => ({ ...c, ...(state.overrides[c.id] || {}) }))
    .map((c) => {
    const goalMin = state.goals[c.id] ?? c.goalMin;
    const bought = state.purchases
      .filter((p) => p.childId === c.id && !c.enrolled.some((e) => e.course.id === p.courseId))
      .map((p) => ({ course: getCourses().find((x) => x.id === p.courseId), progress: 0, last: "Not started yet", bought: true }))
      .filter((e) => e.course);
    const enrolled = [...c.enrolled, ...bought].filter((e) => !state.cancelled.some((x) => x.childId === c.id && x.courseId === e.course.id));
    return { ...c, goalMin, streak: { ...c.streak, goalMin }, enrolled };
  });
}

// children: [{ id, name, classSlug, school, enrolled, week, ... }]   purchases: [{ id, childId, courseId, price, date }]
// requests: link requests the parent sent that the student has not answered yet (real parents only)
export function useFamily() {
  const user = useSession();
  const db = useDb();
  const legacy = useSyncExternalStore(subscribe, () => cache, () => empty);
  const catalog = useCourses();
  return useMemo(() => {
    if (!user || user.demo) return { children: build(legacy), purchases: legacy.purchases, requests: [], cancelRequests: [] };
    return {
      children: db.links.filter((l) => l.parentId === user.id).map((l) => db.users.find((u) => u.id === l.studentId)).filter(Boolean).map((u) => studentView(u, db)),
      purchases: db.purchases.filter((p) => p.parentId === user.id).map((p) => ({ ...p, childId: p.studentId })),
      requests: db.requests.filter((r) => r.parentId === user.id).map((r) => ({ ...r, student: db.users.find((u) => u.id === r.studentId) })).filter((r) => r.student),
      // students who asked to cancel a course (answered with respondCancel)
      cancelRequests: (db.cancelRequests || []).map((r) => ({ ...r, student: db.users.find((u) => u.id === r.studentId) })).filter((r) => r.student),
    };
  }, [user, db, legacy, catalog]);
}

// notices of the demo parent (read marks are kept here); real users' notices are in notices.js
export function useDemoNotices() {
  const state = useSyncExternalStore(subscribe, () => cache, () => empty);
  return useMemo(() => parentNotices.map((n) => ({ ...n, unread: n.unread && !state.readNotices.includes(n.id) })), [state]);
}
export const markDemoRead = () => commit({ ...cache, readNotices: parentNotices.map((n) => n.id) });
export const markDemoNoticeRead = (id) => commit({ ...cache, readNotices: [...new Set([...cache.readNotices, id])] });

// same for the demo student
export function useDemoStudentNotices() {
  const state = useSyncExternalStore(subscribe, () => cache, () => empty);
  return useMemo(() => studentNotices.map((n) => ({ ...n, unread: n.unread && !state.readStudentNotices.includes(n.id) })), [state]);
}
export const markDemoStudentRead = () => commit({ ...cache, readStudentNotices: studentNotices.map((n) => n.id) });
export const markDemoStudentNoticeRead = (id) => commit({ ...cache, readStudentNotices: [...new Set([...cache.readStudentNotices, id])] });

const realParent = () => { const me = getSession(); return me && !me.demo && me.role === "parent" ? me : null; };

export const updateChild = (id, patch) => commit({ ...cache, overrides: { ...cache.overrides, [id]: { ...cache.overrides[id], ...patch } } });
export const resetFamily = () => commit(empty); // demo only: back to the starting data

// real parent: unlink from the student; demo parent: hide the sample child
export const removeChild = (id) => {
  const me = realParent();
  if (me) unlink(id);
  else commit({ ...cache, removed: [...cache.removed, id] });
};

export const addChild = ({ name, classSlug, school }) => { // demo parent only (real parents link an account instead)
  const id = `n${Date.now()}`;
  commit({ ...cache, extraChildren: [...cache.extraChildren, { id, name, classSlug, school }] });
  return id;
};

// real parent: the server checks the child is linked and uses the real course price. Returns { ok } or { error } (demo: nothing)
export const buyCourse = (childId, courseId, price) => {
  if (realParent()) return act("/purchases", { studentId: childId, courseId });
  commit({ ...cache, cancelled: cache.cancelled.filter((x) => !(x.childId === childId && x.courseId === courseId)), purchases: [{ id: `p${Date.now()}`, childId, courseId, price, date: new Date().toISOString() }, ...cache.purchases] });
  return undefined;
};

// real parent: the server removes the course from the child's account; demo parent: hide it. Returns { ok } or { error }
export const cancelCourse = (childId, courseId) => {
  if (realParent()) return act("/purchases/cancel", { studentId: childId, courseId });
  commit({
    ...cache,
    purchases: cache.purchases.filter((p) => !(p.childId === childId && p.courseId === courseId)),
    cancelled: [...cache.cancelled, { childId, courseId }],
  });
  return undefined;
};

export const respondCancel = (requestId, accept) => act("/cancel-requests/respond", { requestId, accept }); // real parents only

export const setGoal = (childId, min) => {
  if (realParent()) return act("/goal", { studentId: childId, min });
  commit({ ...cache, goals: { ...cache.goals, [childId]: min } });
  return undefined;
};
