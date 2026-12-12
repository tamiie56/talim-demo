import { useState } from "react";
import { Link } from "react-router-dom";
import Icon from "../../components/Icon.jsx";
import { useTeacher, announce } from "../../lib/teacher.js";
import { useI18n } from "../../i18n/index.jsx";

// A notice sent to everyone who joined one course. They see it in their Notices (and the bell).
export default function Announce() {
  const { t, num } = useI18n();
  const { courses } = useTeacher();
  const [courseId, setCourseId] = useState("");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [err, setErr] = useState("");
  const [sent, setSent] = useState(null);
  const [busy, setBusy] = useState(false);
  const course = courses.find((c) => c.id === courseId) || courses[0];

  const submit = async (e) => {
    e.preventDefault();
    if (!course) return;
    setBusy(true); setErr(""); setSent(null);
    const res = await announce({ courseId: course.id, title, body });
    setBusy(false);
    if (res.error) { setErr(res.error); return; }
    setSent(res.sent); setTitle(""); setBody("");
  };

  return (
    <div className="sp-page pp-page">
      <header className="sp-sec"><h1>{t("Announcements")}</h1></header>

      {courses.length === 0 ? (
        <div className="sp-card sp-empty"><p>{t("Add a course first, then you can message the students who join it.")}</p><Link to="/teacher/courses" className="btn btn--primary">{t("Add a course")}</Link></div>
      ) : (
        <section className="sp-card tp-announce">
          <form className="pp-form tp-form" onSubmit={submit} noValidate>
            <label>{t("Send to")}
              <select value={course.id} onChange={(e) => { setCourseId(e.target.value); setSent(null); }}>
                {courses.map((c) => <option key={c.id} value={c.id}>{t(c.students === 1 ? "{title} ({n} student)" : "{title} ({n} students)", { title: t(c.title), n: num(c.students) })}</option>)}
              </select>
            </label>
            <label>{t("Title")}<input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={80} placeholder={t("e.g. Live class tonight")} /></label>
            <label>{t("Message")}<textarea rows={4} value={body} onChange={(e) => setBody(e.target.value)} maxLength={500} placeholder={t("Write your message to the students")} /><small>{body.length}/500</small></label>
            {course.students === 0 && <p className="pp-form__note">{t("No student has joined this course yet, so nobody will receive this.")}</p>}
            {err && <p className="am__err" role="alert">{t(err)}</p>}
            <div className="pp-form__row">
              <button className="btn btn--primary" type="submit" disabled={busy}>{t("Send announcement")}</button>
              {sent !== null && <span className="pp-saved"><Icon name="check" size={16} /> {t(sent === 1 ? "Sent to {n} student" : "Sent to {n} students", { n: num(sent) })}</span>}
            </div>
          </form>
        </section>
      )}
    </div>
  );
}
