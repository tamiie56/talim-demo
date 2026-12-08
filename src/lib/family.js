import { useMemo, useSyncExternalStore } from "react";
import { baseChildren, parentNotices } from "../data/parent.js";
import { courses } from "../data/courses.js";

// Demo "backend" for the parent panel, kept in localStorage.
// When the real API exists, replace addChild / buyCourse / setGoal with API calls
// and make useFamily() read from the server; the pages do not need to change.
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

export function useFamily() {
  const state = useSyncExternalStore(subscribe, () => cache, () => empty);
  const children = useMemo(() => build(state), [state]);
  return { children, purchases: state.purchases };
}

export function useNotices() {
  const state = useSyncExternalStore(subscribe, () => cache, () => empty);
  return useMemo(() => parentNotices.map((n) => ({ ...n, unread: n.unread && !state.readNotices.includes(n.id) })), [state]);
}

export const markAllRead = () => commit({ ...cache, readNotices: parentNotices.map((n) => n.id) });
export const updateChild = (id, patch) => commit({ ...cache, overrides: { ...cache.overrides, [id]: { ...cache.overrides[id], ...patch } } });
export const removeChild = (id) => commit({ ...cache, removed: [...cache.removed, id] });
export const resetFamily = () => commit(empty); // demo only: back to the starting data

export const addChild = ({ name, classSlug, school }) => {
  const id = `n${Date.now()}`;
  commit({ ...cache, extraChildren: [...cache.extraChildren, { id, name, classSlug, school }] });
  return id;
};

export const buyCourse = (childId, courseId, price) => {
  commit({ ...cache, purchases: [{ id: `p${Date.now()}`, childId, courseId, price, date: new Date().toISOString() }, ...cache.purchases] });
};

export const setGoal = (childId, min) => commit({ ...cache, goals: { ...cache.goals, [childId]: min } });
