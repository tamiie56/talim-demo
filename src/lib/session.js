import { useMemo, useSyncExternalStore } from "react";
import { demoStudent } from "../data/student.js";
import { demoParent } from "../data/parent.js";
import { useDb, updateUser } from "./db.js";

// Who is logged in on this browser (kept in localStorage).
//   real account: { role, id }   -> the profile is read live from the db (see db.js), so there is one source of truth
//   demo account: { role, demo: true, ...profile }
const KEY = "talim:session";
const listeners = new Set();

const read = () => {
  try { return JSON.parse(localStorage.getItem(KEY)); } catch (e) { return null; }
};
let cache = typeof window !== "undefined" ? read() : null;

const commit = (next) => {
  cache = next;
  try {
    if (next) localStorage.setItem(KEY, JSON.stringify(next)); else localStorage.removeItem(KEY);
  } catch (e) { /* storage blocked: the session just lasts until refresh */ }
  listeners.forEach((l) => l());
};

const subscribe = (cb) => {
  listeners.add(cb);
  const onStorage = (e) => { if (e.key === KEY) { cache = read(); cb(); } }; // other tab logged in/out
  window.addEventListener("storage", onStorage);
  return () => { listeners.delete(cb); window.removeEventListener("storage", onStorage); };
};

export function useSession() {
  const s = useSyncExternalStore(subscribe, () => cache, () => null);
  const db = useDb();
  return useMemo(() => {
    if (!s || s.demo) return s;
    const u = db.users.find((x) => x.id === s.id);
    if (!u) return null; // account no longer exists
    return { role: u.role, id: u.id, name: u.name, classSlug: u.classSlug, school: u.school || "", phone: u.phone || "", ident: u.ident, identType: u.identType, code: u.code, prefs: u.prefs };
  }, [s, db]);
}

export const getSession = () => cache;
export const startSession = (user) => commit({ role: user.role, id: user.id });
export const loginAsStudent = () => commit({ role: "student", demo: true, id: "demo-student", ...demoStudent });
export const loginAsParent = () => commit({ role: "parent", demo: true, id: "demo-parent", ...demoParent });
export const homeFor = (user) => (user?.role === "parent" ? "/parent" : "/student");
export const updateSession = (patch) => {
  if (!cache) return;
  if (cache.demo) commit({ ...cache, ...patch }); else updateUser(cache.id, patch);
};
export const logout = () => commit(null);
