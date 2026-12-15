import { useMemo } from "react";
import { useSession } from "./session.js";
import { useDb, act } from "./db.js";
import { useCourses, loadCatalog } from "./catalog.js";

// Everything the teacher panel shows, worked out from what the server sent (see teacherState() in server/api.js).
// courses: the teacher's own courses, each with students / sales / revenue
// enrollments: every purchase of those courses, newest first, with the student and the course
// students: each student once, with the courses they joined
export function useTeacher() {
  const user = useSession();
  const db = useDb();
  const catalog = useCourses();
  return useMemo(() => {
    const mine = user?.role === "teacher" ? db.myCourses : [];
    const byId = new Map(mine.map((c) => [c.id, c]));
    const enrollments = db.purchases
      .filter((p) => byId.has(p.courseId))
      .map((p) => ({ ...p, course: byId.get(p.courseId), student: db.users.find((u) => u.id === p.studentId) }))
      .filter((e) => e.student);
    const courses = mine.map((c) => {
      const sales = enrollments.filter((e) => e.courseId === c.id);
      return { ...c, students: new Set(sales.map((e) => e.studentId)).size, sales: sales.length, revenue: sales.reduce((a, e) => a + e.price, 0) };
    });
    const students = [];
    for (const e of enrollments) {
      let s = students.find((x) => x.user.id === e.studentId);
      if (!s) { s = { user: e.student, courses: [], first: e.date, last: e.date, spent: 0 }; students.push(s); }
      if (!s.courses.some((c) => c.id === e.courseId)) s.courses.push(e.course);
      if (e.date < s.first) s.first = e.date;
      if (e.date > s.last) s.last = e.date;
      s.spent += e.price;
    }
    return { loaded: db.loaded, courses, enrollments, students, remarks: db.remarks, revenue: enrollments.reduce((a, e) => a + e.price, 0), catalog };
  }, [user, db, catalog]);
}

// each returns the server's answer ({ ok } or { error }); the panel data reloads by itself
const send = async (path, body) => {
  const res = await act(path, body);
  if (!res.error && path.startsWith("/teacher/courses")) loadCatalog(); // the public course list changed too
  return res;
};
export const createCourse = (c) => send("/teacher/courses", c);
export const updateCourse = (c) => send("/teacher/courses/update", c);
export const deleteCourse = (id) => send("/teacher/courses/delete", { id });
export const announce = (a) => send("/teacher/announce", a);
export const saveRemark = (studentId, text) => send("/teacher/remarks", { studentId, text }); // the teacher's private note about a student (empty text removes it)
export const removeStudent = (courseId, studentId) => send("/teacher/enrollments/remove", { courseId, studentId }); // take a student out of one course
