import { useMemo } from "react";
import { api } from "./api.js";
import { act, useDb } from "./db.js";

// Parent <-> student connection (the rules live in server/api.js).
//   1. the student shows their Student ID (TL-XXXXXX) in their panel
//   2. the parent types it in "My children"; we show who it is, the parent sends a request
//   3. the student approves (or declines) in their Family page -> the link exists and the parent can monitor
// A request needs approval so nobody can watch a student just by guessing an ID.
// Every function here answers { ok } / { student } or { error }.

export const lookupStudent = (code) => api("/links/lookup", { body: { code } }); // step 2a: who is behind this ID?
export const sendLinkRequest = (studentId) => act("/links/request", { studentId }); // step 2b
export const cancelRequest = (requestId) => act("/links/cancel", { requestId });
export const respondRequest = (requestId, accept) => act("/links/respond", { requestId, accept }); // step 3
export const unlink = (otherId) => act("/links/unlink", { otherId }); // either side can end the link; the other gets a notice

// for the student's Family page and the sidebar badge
export function useStudentLinks(studentId) {
  const db = useDb();
  return useMemo(() => ({
    requests: db.requests.filter((r) => r.studentId === studentId).map((r) => ({ ...r, parent: db.users.find((u) => u.id === r.parentId) })).filter((r) => r.parent),
    parents: db.links.filter((l) => l.studentId === studentId).map((l) => ({ ...l, parent: db.users.find((u) => u.id === l.parentId) })).filter((l) => l.parent),
  }), [db, studentId]);
}
