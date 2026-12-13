import { useState } from "react";
import { Link } from "react-router-dom";
import Icon from "../../components/Icon.jsx";
import { useTeacher } from "../../lib/teacher.js";
import { Avatar } from "../parent/shared.jsx";
import { useI18n } from "../../i18n/index.jsx";

export default function Students() {
  const { t, num, date, cn } = useI18n();
  const { courses, students } = useTeacher();
  const [courseId, setCourseId] = useState("all");
  const [q, setQ] = useState("");
  const word = q.trim().toLowerCase();
  const list = (courseId === "all" ? students : students.filter((s) => s.courses.some((c) => c.id === courseId)))
    .filter((s) => !word || s.user.name.toLowerCase().includes(word) || String(s.user.code || "").toLowerCase().includes(word.replace(/\s/g, "")));

  return (
    <div className="sp-page pp-page">
      <header className="sp-sec">
        <h1>{t("Students")}</h1>
        {students.length > 0 && (
          <div className="tp-filters">
            <input className="tp-select tp-search" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("Search by name or Student ID")} aria-label={t("Search by name or Student ID")} />
            <select className="tp-select" value={courseId} onChange={(e) => setCourseId(e.target.value)} aria-label={t("Filter by course")}>
              <option value="all">{t("All courses")}</option>
              {courses.map((c) => <option key={c.id} value={c.id}>{t(c.title)}</option>)}
            </select>
          </div>
        )}
      </header>

      {students.length === 0 ? (
        <div className="sp-card sp-empty"><p>{t("No student has joined your courses yet.")}</p><Link to="/teacher/courses" className="btn btn--primary">{t("My courses")}</Link></div>
      ) : list.length === 0 ? (
        <div className="sp-card sp-empty"><p>{t("No student matches your search.")}</p></div>
      ) : (
        <div className="sp-list">
          {list.map((s) => (
            <Link key={s.user.id} to={`/teacher/students/${s.user.id}`} className="sp-card pp-row pp-row--link">
              <Avatar name={t(s.user.name)} />
              <div className="pp-row__body">
                <h3>{t(s.user.name)}</h3>
                {s.user.code && <p className="tp-sid">{t("Student ID")}: <b>{s.user.code}</b></p>}
                <p className="pp-empty" style={{ margin: 0 }}>{s.user.classSlug ? cn(s.user.classSlug) : ""}{s.user.school ? ` · ${s.user.school}` : ""}</p>
                <small className="tp-tags">{s.courses.map((c) => <span key={c.id}>{t(c.title)}</span>)}</small>
              </div>
              <div className="tp-side"><small>{t("Joined {when}", { when: date(s.first) })}</small><small>{t(s.courses.length === 1 ? "{n} course" : "{n} courses", { n: num(s.courses.length) })}</small><small className="tp-open">{t("View and edit")} <Icon name="right" size={13} /></small></div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
