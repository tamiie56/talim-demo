import { useSyncExternalStore } from "react";

// Demo "database" for real accounts, kept in localStorage (same browser only).
// users, parent<->student links, link requests, purchases, daily goals and notices all live here.
// When the real API exists, replace the functions in auth.js / links.js / family.js with API calls;
// the pages only talk to those files, so they do not need to change.
const KEY = "talim:db";
const listeners = new Set();
const empty = { users: [], links: [], requests: [], purchases: [], goals: {}, notices: [] };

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
  const onStorage = (e) => { if (e.key === KEY) { cache = read(); cb(); } }; // another tab changed something
  window.addEventListener("storage", onStorage);
  return () => { listeners.delete(cb); window.removeEventListener("storage", onStorage); };
};

export const useDb = () => useSyncExternalStore(subscribe, () => cache, () => empty);
export const getDb = () => cache;
export const mutate = (fn) => commit(fn(cache));
export const uid = (p) => `${p}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

// safe profile fields only (never the password hash)
const EDITABLE = ["name", "classSlug", "school", "phone", "prefs"];
export const updateUser = (id, patch) => {
  const safe = Object.fromEntries(Object.entries(patch).filter(([k]) => EDITABLE.includes(k)));
  mutate((db) => ({ ...db, users: db.users.map((u) => (u.id === id ? { ...u, ...safe } : u)) }));
};
export const touchActive = (id) => mutate((db) => ({ ...db, users: db.users.map((u) => (u.id === id ? { ...u, lastActiveAt: new Date().toISOString() } : u)) }));

// pure helper for use inside mutate(): adds a notice for one user.
// title/body are English keys (translated when shown), vars fill the {placeholders}.
export const addNotice = (db, userId, n) => ({
  ...db,
  notices: [{ id: uid("n"), userId, iso: new Date().toISOString(), read: false, ...n }, ...db.notices],
});
