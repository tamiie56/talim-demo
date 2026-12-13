import { useState } from "react";
import { Link } from "react-router-dom";
import { useTeacher } from "../../lib/teacher.js";
import { Avatar } from "../parent/shared.jsx";
import { useI18n } from "../../i18n/index.jsx";

export default function Students() {
  const { t, num, date, cn } = useI18n();
  const { courses, students } = useTeacher();
  const [courseId, setCourseId] = useState("all");
  const list = courseId === "all" ? students : students.filter((s) => s.courses.some((c) => c.id === courseId));

  return (
    <div className="sp-page pp-page">
      <header className="sp-sec">
        <h1>{t("Students")}</h1>
        {students.length > 0 && (
          <select className="tp-select" value={courseId} onChange={(e) => setCourseId(e.target.value)} aria-label={t("Filter by course")}>
            <option value="all">{t("All courses")}</option>
            {courses.map((c) => <option key={c.id} value={c.id}>{t(c.title)}</option>)}
          </select>
        )}
      </header>

      {students.length === 0 ? (
        <div className="sp-card sp-empty"><p>{t("No student has joined your courses yet.")}</p><Link to="/teacher/courses" className="btn btn--primary">{t("My courses")}</Link></div>
      ) : (
        <div className="sp-list">
          {list.map((s) => (
            <article key={s.user.id} className="sp-card pp-row">
              <Avatar name={t(s.user.name)} />
              <div className="pp-row__body">
                <h3>{t(s.user.name)}</h3>
                <p className="pp-empty" style={{ margin: 0 }}>{s.user.classSlug ? cn(s.user.classSlug) : ""}{s.user.school ? ` · ${s.user.school}` : ""}</p>
                <small className="tp-tags">{s.courses.map((c) => <span key={c.id}>{t(c.title)}</span>)}</small>
              </div>
              <div className="tp-side"><small>{t("Joined {when}", { when: date(s.first) })}</small><small>{t(s.courses.length === 1 ? "{n} course" : "{n} courses", { n: num(s.courses.length) })}</small></div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
