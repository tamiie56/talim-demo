import { useMemo } from "react";
import { useDb, act } from "./db.js";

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
export const addComment = (announcementId, body) => act("/announcements/comment", { announcementId, body });
export const deleteComment = (id) => act("/announcements/comments/delete", { id });
export const setAllowComments = (id, allow) => act("/teacher/announcements/comments", { id, allow });
