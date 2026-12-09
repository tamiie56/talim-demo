import { useMemo } from "react";
import { getDb, mutate, uid, useDb, addNotice } from "./db.js";
import { getSession } from "./session.js";

// Parent <-> student connection.
//   1. the student shows their Student ID (TL-XXXXXX) in their panel
//   2. the parent types it in "My children"; we show who it is, the parent sends a request
//   3. the student approves (or declines) in their Family page -> the link exists and the parent can monitor
// A request needs approval so nobody can watch a student just by guessing an ID.

// "tl-7k3f9q", "TL7K3F9Q" or "7k3f9q" -> "TL-7K3F9Q"
export function normCode(raw) {
  const s = String(raw || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
  const body = s.length === 8 && s.startsWith("TL") ? s.slice(2) : s;
  return body ? `TL-${body}` : "";
}

// step 2a: who is behind this ID? returns { student } or { error }
export function lookupStudent(parentId, raw) {
  const code = normCode(raw);
  const db = getDb();
  const student = code && db.users.find((u) => u.role === "student" && u.code === code);
  if (!student) return { error: "No student found with this ID. Check the ID and try again." };
  if (db.links.some((l) => l.parentId === parentId && l.studentId === student.id)) return { error: "This student is already linked to your account." };
  if (db.requests.some((r) => r.parentId === parentId && r.studentId === student.id)) return { error: "You already sent a request to this student. Waiting for their approval." };
  return { student };
}

// step 2b: send the request
export function sendLinkRequest(parentId, studentId) {
  mutate((db) => {
    const parent = db.users.find((u) => u.id === parentId && u.role === "parent");
    const student = db.users.find((u) => u.id === studentId && u.role === "student");
    if (!parent || !student) return db;
    if (db.links.some((l) => l.parentId === parentId && l.studentId === studentId)) return db;
    if (db.requests.some((r) => r.parentId === parentId && r.studentId === studentId)) return db;
    const next = { ...db, requests: [...db.requests, { id: uid("r"), parentId, studentId, iso: new Date().toISOString() }] };
    return addNotice(next, studentId, {
      title: "New parent request",
      body: "{name} wants to link to your account as your parent. Approve or decline it on the Family page.",
      vars: { name: parent.name },
    });
  });
}

export const cancelRequest = (id) => mutate((db) => ({ ...db, requests: db.requests.filter((r) => r.id !== id) }));

// step 3: the student answers
export function respondRequest(id, accept) {
  const me = getSession();
  mutate((db) => {
    const r = db.requests.find((x) => x.id === id);
    if (!r || !me || me.id !== r.studentId) return db; // only the student the request is for can answer
    const student = db.users.find((u) => u.id === r.studentId);
    let next = { ...db, requests: db.requests.filter((x) => x.id !== id) };
    if (accept && !next.links.some((l) => l.parentId === r.parentId && l.studentId === r.studentId)) {
      next = { ...next, links: [...next.links, { id: uid("l"), parentId: r.parentId, studentId: r.studentId, iso: new Date().toISOString() }] };
    }
    return addNotice(next, r.parentId, accept
      ? { title: "{name} accepted your request", body: "You can now see {name}'s progress and buy courses for them.", vars: { name: student.name } }
      : { title: "{name} declined your request", body: "{name} did not accept the link request. Check the Student ID with them and try again.", vars: { name: student.name } });
  });
}

// either side can end the link; the other side gets a notice
export function unlink(parentId, studentId, by) {
  mutate((db) => {
    if (!db.links.some((l) => l.parentId === parentId && l.studentId === studentId)) return db;
    const parent = db.users.find((u) => u.id === parentId);
    const student = db.users.find((u) => u.id === studentId);
    const next = { ...db, links: db.links.filter((l) => !(l.parentId === parentId && l.studentId === studentId)) };
    return by === "student"
      ? addNotice(next, parentId, { title: "{name} unlinked your account", body: "{name} removed the link, so you can no longer see their progress. You can send a new request any time.", vars: { name: student?.name || "" } })
      : addNotice(next, studentId, { title: "A parent unlinked from your account", body: "{name} is no longer linked to your account.", vars: { name: parent?.name || "" } });
  });
}

// for the student's Family page and the sidebar badge
export function useStudentLinks(studentId) {
  const db = useDb();
  return useMemo(() => ({
    requests: db.requests.filter((r) => r.studentId === studentId).map((r) => ({ ...r, parent: db.users.find((u) => u.id === r.parentId) })).filter((r) => r.parent),
    parents: db.links.filter((l) => l.studentId === studentId).map((l) => ({ ...l, parent: db.users.find((u) => u.id === l.parentId) })).filter((l) => l.parent),
  }), [db, studentId]);
}
