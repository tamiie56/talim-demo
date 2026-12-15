import { useMemo } from "react";
import { getCourses, useCourses } from "./catalog.js";
import { enrolled as demoEnrolled, week as demoWeek, streak as demoStreak, prep as demoPrep, lessonsThisWeek as demoLessons } from "../data/student.js";
import { useSession } from "./session.js";
import { useDb } from "./db.js";

// Study data for a real student account (built from the data the server sent, see db.js). A new account starts empty: courses appear when a parent buys one,
// and the study numbers fill in once lessons and tests report real progress (not built yet).
const lastSeven = () => Array.from({ length: 7 }, (_, i) => ({
  day: new Date(Date.now() - (6 - i) * 864e5).toLocaleDateString("en-US", { weekday: "short" }),
  min: 0,
}));
const when = (iso) => (iso ? new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }) : "Not active yet");

// the same shape the parent panel uses for a child (see data/parent.js), built from a student's account
export function studentView(u, db) {
  const goalMin = db.goals[u.id] ?? 30;
  const seen = new Set();
  // parentHeld: a linked parent bought it, so the student asks them to cancel; otherwise the student can cancel alone
  const enrolled = db.purchases
    .filter((p) => p.studentId === u.id)
    .map((p) => ({
      course: getCourses().find((c) => c.id === p.courseId), progress: 0, last: "Not started yet", bought: true,
      parentHeld: p.parentId !== u.id && db.links.some((l) => l.parentId === p.parentId && l.studentId === u.id),
      requested: (db.cancelRequests || []).some((r) => r.studentId === u.id && r.courseId === p.courseId),
    }))
    .filter((e) => e.course && !seen.has(e.course.id) && seen.add(e.course.id));
  return {
    id: u.id, linked: true, code: u.code, name: u.name, classSlug: u.classSlug, school: u.school || "",
    lastActive: when(u.lastActiveAt), enrolled, goalMin, subjects: [], tests: [], week: lastSeven(),
    streak: { days: 0, goalMin }, prep: { subjects: 0, chapters: [0, 0], questions: [0, 0], accuracy: 0, progress: 0 }, lessonsThisWeek: 0,
  };
}

// what the student panel shows: demo student -> sample data, real student -> their own (empty at first)
export function useStudentData() {
  const user = useSession();
  const db = useDb();
  const catalog = useCourses();
  return useMemo(() => {
    const real = user && !user.demo && db.users.find((u) => u.id === user.id);
    if (real) return studentView(real, db);
    return { enrolled: demoEnrolled, week: demoWeek, streak: demoStreak, prep: demoPrep, lessonsThisWeek: demoLessons };
  }, [user, db, catalog]);
}
