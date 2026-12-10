import { useSyncExternalStore } from "react";
import { courses as builtIn } from "../data/courses.js";
import { api } from "./api.js";

// The course list of the whole site: the built-in courses plus the ones teachers made (GET /api/courses).
// If the server cannot be reached, the built-in list is still shown.
let cache = builtIn;
let sig = "";
const listeners = new Set();
const subscribe = (cb) => { listeners.add(cb); return () => listeners.delete(cb); };

export const getCourses = () => cache;
export const useCourses = () => useSyncExternalStore(subscribe, () => cache, () => builtIn);

export async function loadCatalog() {
  const res = await api("/courses", { method: "GET" });
  if (res.error || !Array.isArray(res.courses)) return;
  const next = JSON.stringify(res.courses);
  if (next === sig) return;
  sig = next;
  cache = [...builtIn, ...res.courses]; // teacher courses are newest, so they come last in the base order
  listeners.forEach((l) => l());
}
