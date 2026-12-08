import { useSyncExternalStore } from "react";
import { demoStudent } from "../data/student.js";
import { demoParent } from "../data/parent.js";

// Temporary session for the demo student and parent panels (kept in localStorage, no passwords).
// When real login/sign-up is added, only this file needs to talk to the backend:
// loginAsStudent() -> sign in, updateSession() -> save profile, logout() -> sign out.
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

export const useSession = () => useSyncExternalStore(subscribe, () => cache, () => null);
export const loginAsStudent = () => commit({ role: "student", ...demoStudent });
export const loginAsParent = () => commit({ role: "parent", ...demoParent });
export const homeFor = (user) => (user?.role === "parent" ? "/parent" : "/student");
export const updateSession = (patch) => cache && commit({ ...cache, ...patch });
export const logout = () => commit(null);
