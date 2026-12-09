import { useMemo, useSyncExternalStore } from "react";
import { baseChildren, parentNotices } from "../data/parent.js";
import { courses } from "../data/courses.js";
import { useSession, getSession } from "./session.js";
import { useDb, mutate, uid, addNotice } from "./db.js";
import { studentView } from "./studentData.js";
import { unlink } from "./links.js";

// Data for the parent panel.
//   real parent -> children are the students who approved the link (see links.js); purchases and goals live in db.js
//   demo parent -> the old localStorage demo below (sample children, "Add child" works without an account)
// The pages only use useFamily() and the actions at the bottom, so they behave the same for both.
const KEY = "talim:family";
const listeners = new Set();
const empty = { extraChildren: [], purchases: [], goals: {}, overrides: {}, removed: [], readNotices: [] };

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
      .map((p) => ({ course: courses.find((x) => x.id === p.courseId), progress: 0, last: "Not started yet", bought: true }))
      .filter((e) => e.course);
    return { ...c, goalMin, streak: { ...c.streak, goalMin }, enrolled: [...c.enrolled, ...bought] };
  });
}

// children: [{ id, name, classSlug, school, enrolled, week, ... }]   purchases: [{ id, childId, courseId, price, date }]
// requests: link requests the parent sent that the student has not answered yet (real parents only)
export function useFamily() {
  const user = useSession();
  const db = useDb();
  const legacy = useSyncExternalStore(subscribe, () => cache, () => empty);
  return useMemo(() => {
    if (!user || user.demo) return { children: build(legacy), purchases: legacy.purchases, requests: [] };
    return {
      children: db.links.filter((l) => l.parentId === user.id).map((l) => db.users.find((u) => u.id === l.studentId)).filter(Boolean).map((u) => studentView(u, db)),
      purchases: db.purchases.filter((p) => p.parentId === user.id).map((p) => ({ ...p, childId: p.studentId })),
      requests: db.requests.filter((r) => r.parentId === user.id).map((r) => ({ ...r, student: db.users.find((u) => u.id === r.studentId) })).filter((r) => r.student),
    };
  }, [user, db, legacy]);
}

// notices of the demo parent (read marks are kept here); real users' notices are in notices.js
export function useDemoNotices() {
  const state = useSyncExternalStore(subscribe, () => cache, () => empty);
  return useMemo(() => parentNotices.map((n) => ({ ...n, unread: n.unread && !state.readNotices.includes(n.id) })), [state]);
}
export const markDemoRead = () => commit({ ...cache, readNotices: parentNotices.map((n) => n.id) });

const realParent = () => { const me = getSession(); return me && !me.demo && me.role === "parent" ? me : null; };

export const updateChild = (id, patch) => commit({ ...cache, overrides: { ...cache.overrides, [id]: { ...cache.overrides[id], ...patch } } });
export const resetFamily = () => commit(empty); // demo only: back to the starting data

// real parent: unlink from the student; demo parent: hide the sample child
export const removeChild = (id) => {
  const me = realParent();
  if (me) unlink(me.id, id, "parent");
  else commit({ ...cache, removed: [...cache.removed, id] });
};

export const addChild = ({ name, classSlug, school }) => { // demo parent only (real parents link an account instead)
  const id = `n${Date.now()}`;
  commit({ ...cache, extraChildren: [...cache.extraChildren, { id, name, classSlug, school }] });
  return id;
};

export const buyCourse = (childId, courseId, price) => {
  const me = realParent();
  if (!me) {
    commit({ ...cache, purchases: [{ id: `p${Date.now()}`, childId, courseId, price, date: new Date().toISOString() }, ...cache.purchases] });
    return;
  }
  mutate((db) => {
    const course = courses.find((c) => c.id === courseId);
    if (!course || !db.links.some((l) => l.parentId === me.id && l.studentId === childId)) return db; // only for a linked child
    const parent = db.users.find((u) => u.id === me.id);
    const next = { ...db, purchases: [{ id: uid("p"), parentId: me.id, studentId: childId, courseId, price, date: new Date().toISOString() }, ...db.purchases] };
    return addNotice(next, childId, { title: "A new course is ready", body: "{parent} added {course} to your account.", vars: { parent: parent?.name || "", course: course.title } });
  });
};

export const setGoal = (childId, min) => {
  if (realParent()) mutate((db) => ({ ...db, goals: { ...db.goals, [childId]: min } }));
  else commit({ ...cache, goals: { ...cache.goals, [childId]: min } });
};
