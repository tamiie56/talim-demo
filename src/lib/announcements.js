import { useMemo } from "react";
import { useDb, act } from "./db.js";
import { useSession } from "./session.js";

// Announcements a teacher sent to a course, and the comments under them (see announcementsFor() in server/api.js).
// A teacher gets their own; a student gets those of the courses they joined.
const time = (x) => new Date(x).getTime();
const withComments = (a, comments) => ({ ...a, comments: comments.filter((c) => c.announcementId === a.id).sort((x, y) => time(x.iso) - time(y.iso)) });

export function useAnnouncement(id) {
  const db = useDb();
  return useMemo(() => { const a = db.announcements.find((x) => x.id === id); return a ? withComments(a, db.comments) : null; }, [db, id]);
}
export function useAnnouncements() {
  const db = useDb();
  return useMemo(() => db.announcements.map((a) => withComments(a, db.comments)), [db]);
}

// each returns the server's answer ({ ok } or { error }); the data reloads by itself
// replyTo: the comment this one answers; mentions: ids of the people tagged with @name
export const addComment = (announcementId, body, replyTo = null, mentions = []) => act("/announcements/comment", { announcementId, body, replyTo, mentions });
export const deleteComment = (id) => act("/announcements/comments/delete", { id });
export const setAllowComments = (id, allow) => act("/teacher/announcements/comments", { id, allow });

// Who can be tagged with @ under an announcement (the server checks the same rules):
// the teacher can tag any student of the course; a student can tag the teacher and those who already wrote under it.
export function useMentionable(a) {
  const db = useDb();
  const user = useSession();
  return useMemo(() => {
    if (!a || !user) return [];
    const out = new Map();
    if (user.role === "teacher") {
      const buyers = new Set(db.purchases.filter((p) => p.courseId === a.courseId).map((p) => p.studentId));
      db.users.filter((u) => u.role === "student" && buyers.has(u.id)).forEach((u) => out.set(u.id, { id: u.id, name: u.name, role: "student" }));
    } else {
      if (a.teacherId) out.set(a.teacherId, { id: a.teacherId, name: a.teacherName, role: "teacher" });
      a.comments.forEach((c) => out.set(c.userId, { id: c.userId, name: c.name, role: c.role }));
    }
    out.delete(user.id);
    return [...out.values()];
  }, [a, db, user]);
}
