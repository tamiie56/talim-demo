import { useContent, upcoming, attendanceStats, homeworkState } from "../../lib/courseContent.js";
import { useI18n } from "../../i18n/index.jsx";

// For one child: attendance, homework and the next class of each course a teacher made on Talim.
export default function ChildClasses({ child }) {
  const { t, num, datetime } = useI18n();
  const content = useContent();
  const courses = child.enrolled.map((e) => e.course).filter((c) => String(c.id).startsWith("tc_"));
  if (courses.length === 0) return null;

  return (
    <section className="sp-card">
      <h3>{t("Classes and homework")}</h3>
      <ul className="tp-items">
        {courses.map((c) => {
          const sessions = content.sessions.filter((s) => s.courseId === c.id);
          const ids = new Set(sessions.map((s) => s.id));
          const st = attendanceStats(content.attendance.filter((a) => a.studentId === child.id && ids.has(a.sessionId)));
          const homework = content.homework.filter((h) => h.courseId === c.id);
          const subs = content.submissions.filter((s) => s.studentId === child.id);
          const sub = (h) => subs.find((s) => s.homeworkId === h.id);
          const done = homework.filter((h) => sub(h)).length;
          const behind = homework.filter((h) => homeworkState(h, sub(h)) === "overdue");
          const next = upcoming(sessions)[0];
          return (
            <li key={c.id} className="tp-item tp-item--col">
              <strong>{t(c.title)}</strong>
              <div className="tp-nums tp-nums--left">
                <div><strong>{st.total ? `${num(st.pct)}%` : "–"}</strong><small>{t("Attendance")}</small></div>
                <div><strong>{num(done)}/{num(homework.length)}</strong><small>{t("Homework handed in")}</small></div>
                <div><strong>{next ? datetime(next.startsAt) : "–"}</strong><small>{t("Next class")}</small></div>
              </div>
              {behind.length > 0 && <p className="pp-insight">{t("{n} homework not handed in after the last date: {titles}", { n: num(behind.length), titles: behind.map((h) => h.title).join(", ") })}</p>}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
