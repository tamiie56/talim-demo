import { useSyncExternalStore } from "react";
import { api } from "./api.js";

// The client's copy of what the server says this user may see (see stateFor() in server/api.js):
// the user, the people linked to them, link requests, purchases, goals and notices.
// It refreshes every few seconds, on focus, and after every change, so a parent sees a student's approval soon after it happens.
const empty = { loaded: false, users: [], links: [], requests: [], purchases: [], cancelRequests: [], goals: {}, notices: [], myCourses: [], remarks: [], announcements: [], comments: [], content: { sessions: [], attendance: [], homework: [], submissions: [], notes: [], noteFiles: [], files: [], links: [], videos: [] } };
let cache = empty;
let sig = "";
let seq = 0;
let applied = 0;
const listeners = new Set();
const emit = () => listeners.forEach((l) => l());
const subscribe = (cb) => { listeners.add(cb); return () => listeners.delete(cb); };

export const useDb = () => useSyncExternalStore(subscribe, () => cache, () => empty);
export const getDb = () => cache;

try { localStorage.removeItem("talim:db"); } catch (e) { /* old browser-only demo data, not used any more */ }

// session.js plugs in here (it cannot be imported from this file without a loop)
let handlers = { authLost: () => {}, me: () => {} };
export const setHandlers = (h) => { handlers = { ...handlers, ...h }; };

export async function refresh() {
  const mine = ++seq;
  const res = await api("/state", { method: "GET" });
  if (res.status === 401) { handlers.authLost(); return; } // logged out elsewhere or the login expired
  if (res.error) return; // offline: keep showing the last data
  if (mine < applied) return; // an older answer arriving late
  applied = mine;
  const next = JSON.stringify(res);
  if (next === sig) return;
  sig = next;
  cache = { loaded: true, users: res.users, links: res.links, requests: res.requests, purchases: res.purchases, cancelRequests: res.cancelRequests || [], goals: res.goals, notices: res.notices, myCourses: res.myCourses || [], remarks: res.remarks || [], announcements: res.announcements || [], comments: res.comments || [], content: res.content || empty.content };
  handlers.me(res.me);
  emit();
}

let timer = null;
const onFocus = () => { refresh(); };
export function startSync() {
  if (timer) return;
  refresh();
  timer = setInterval(() => { if (document.visibilityState === "visible") refresh(); }, 5000);
  window.addEventListener("focus", onFocus);
}
export function stopSync() {
  if (timer) clearInterval(timer);
  timer = null;
  window.removeEventListener("focus", onFocus);
  applied = ++seq; // ignore answers still on their way
  sig = "";
  cache = empty;
  emit();
}

// send a change, then reload the data. Returns the server's answer ({ ok } or { error }).
export async function act(path, body) {
  const res = await api(path, { body });
  await refresh();
  return res;
}

// show a profile edit at once, then save it (a failed save is undone by the refresh)
export async function saveProfile(id, patch) {
  cache = { ...cache, users: cache.users.map((u) => (u.id === id ? { ...u, ...patch } : u)) };
  sig = "";
  emit();
  const res = await api("/profile", { method: "PATCH", body: patch });
  await refresh();
  return res;
}

export const touchActive = () => api("/touch"); // lets the parent see "last active"
