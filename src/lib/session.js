import { useMemo, useSyncExternalStore } from "react";
import { demoStudent } from "../data/student.js";
import { demoParent } from "../data/parent.js";
import { api } from "./api.js";
import { useDb, saveProfile, startSync, stopSync, setHandlers } from "./db.js";

// Who is logged in on this browser.
//   real account: the login itself is an HttpOnly cookie set by the server. Here we only remember the profile
//                 so the panel can open at once; useSession() always prefers the fresh profile from the server.
//   demo account: { role, demo: true, ...profile } kept only here, nothing goes to the server.
const KEY = "talim:session";
const listeners = new Set();

const read = () => {
  try { return JSON.parse(localStorage.getItem(KEY)); } catch (e) { return null; }
};
let cache = typeof window !== "undefined" ? read() : null;

const persist = (next) => {
  try {
    if (next) localStorage.setItem(KEY, JSON.stringify(next)); else localStorage.removeItem(KEY);
  } catch (e) { /* storage blocked: the session just lasts until refresh */ }
};
const commit = (next) => {
  cache = next;
  persist(next);
  if (next && !next.demo) startSync(); else stopSync();
  listeners.forEach((l) => l());
};

const subscribe = (cb) => {
  listeners.add(cb);
  const onStorage = (e) => { if (e.key === KEY) { cache = read(); if (cache && !cache.demo) startSync(); else stopSync(); cb(); } }; // other tab logged in/out
  window.addEventListener("storage", onStorage);
  return () => { listeners.delete(cb); window.removeEventListener("storage", onStorage); };
};

const profileOf = (u) => ({ role: u.role, id: u.id, name: u.name, classSlug: u.classSlug, school: u.school || "", phone: u.phone || "", subject: u.subject || "", ident: u.ident, identType: u.identType, code: u.code, prefs: u.prefs });

export function useSession() {
  const s = useSyncExternalStore(subscribe, () => cache, () => null);
  const db = useDb();
  return useMemo(() => {
    if (!s || s.demo) return s;
    return profileOf(db.users.find((x) => x.id === s.id) || s);
  }, [s, db]);
}

setHandlers({
  authLost: () => { if (cache && !cache.demo) commit(null); },
  me: (me) => { // keep the remembered profile fresh for the next page load
    if (cache && !cache.demo && cache.id === me.id) { cache = profileOf(me); persist(cache); }
  },
});
if (cache && !cache.demo) startSync();

export const getSession = () => cache;
export const startSession = (user) => commit(profileOf(user));
export const loginAsStudent = () => commit({ role: "student", demo: true, id: "demo-student", ...demoStudent });
export const loginAsParent = () => commit({ role: "parent", demo: true, id: "demo-parent", ...demoParent });
export const homeFor = (user) => (user?.role === "parent" ? "/parent" : user?.role === "teacher" ? "/teacher" : "/student");
export const updateSession = (patch) => {
  if (!cache) return;
  if (cache.demo) { commit({ ...cache, ...patch }); return; }
  saveProfile(cache.id, patch);
};
// Class 9-10 / 11-12 group (science, commerce, arts). Demo accounts keep it on the session, real accounts inside prefs.
export const setStream = (user, stream) => {
  if (!cache || !user) return;
  if (cache.demo) { commit({ ...cache, stream }); return; }
  saveProfile(cache.id, { prefs: { ...(user.prefs || {}), stream } });
};
export const logout = () => {
  if (cache && !cache.demo) api("/logout");
  commit(null);
};
