import { useState } from "react";
import { Link } from "react-router-dom";
import Icon from "../../components/Icon.jsx";
import AnnouncementThread from "../../components/AnnouncementThread.jsx";
import { useTeacher, announce } from "../../lib/teacher.js";
import { useAnnouncements, setAllowComments } from "../../lib/announcements.js";
import { useI18n } from "../../i18n/index.jsx";

// A notice sent to everyone who joined one course. They see it in their Notices (and the bell), and can comment under it when the teacher allows it.
function Sent({ a }) {
  const { t, num, datetime } = useI18n();
  const [open, setOpen] = useState(false);
  const n = a.comments.length;
  return (
    <article className="sp-card tp-ann">
      <header>
        <div>
          <h3>{a.title}</h3>
          <small>{t(a.courseTitle)} · {datetime(a.iso)}</small>
        </div>
        <button type="button" className={`pp-switch ${a.allowComments ? "is-on" : ""}`} role="switch" aria-checked={a.allowComments} aria-label={t("Allow comments")} title={t(a.allowComments ? "Turn comments off" : "Turn comments on")} onClick={() => setAllowComments(a.id, !a.allowComments)}><i /></button>
      </header>
      <p>{a.body}</p>
      {a.mentions.length > 0 && <p className="ct__ment">{t("Mentioned")}: {a.mentions.map((m) => <mark key={m.id} className="ct__at">@{m.name}</mark>)}</p>}
      <button type="button" className="btn btn--ghost sp-btn-sm" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
        <Icon name="help" size={15} /> {t(n === 1 ? "{n} comment" : "{n} comments", { n: num(n) })} · {t(open ? "Hide comments" : "Show comments")}
      </button>
      {open && <AnnouncementThread id={a.id} />}
    </article>
  );
}

export default function Announce() {
  const { t, num } = useI18n();
  const { courses, students } = useTeacher();
  const sent = useAnnouncements();
  const [courseId, setCourseId] = useState("");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [comments, setComments] = useState(true);
  const [mentioned, setMentioned] = useState([]); // ids of the students tagged in this announcement
  const [err, setErr] = useState("");
  const [done, setDone] = useState(null);
  const [busy, setBusy] = useState(false);
  const course = courses.find((c) => c.id === courseId) || courses[0];
  const inCourse = course ? students.filter((s) => s.courses.some((c) => c.id === course.id)).map((s) => s.user) : [];
  const chips = mentioned.map((id) => inCourse.find((u) => u.id === id)).filter(Boolean);

  const submit = async (e) => {
    e.preventDefault();
    if (!course) return;
    setBusy(true); setErr(""); setDone(null);
    const res = await announce({ courseId: course.id, title, body, allowComments: comments, mentions: chips.map((u) => u.id) });
    setBusy(false);
    if (res.error) { setErr(res.error); return; }
    setDone(res.sent); setTitle(""); setBody(""); setMentioned([]);
  };

  return (
    <div className="sp-page pp-page">
      <header className="sp-sec"><h1>{t("Announcements")}</h1></header>

      {courses.length === 0 ? (
        <div className="sp-card sp-empty"><p>{t("Add a course first, then you can message the students who join it.")}</p><Link to="/teacher/courses" className="btn btn--primary">{t("Add a course")}</Link></div>
      ) : (
        <>
          <section className="sp-card tp-announce">
            <form className="pp-form tp-form" onSubmit={submit} noValidate>
              <label>{t("Send to")}
                <select value={course.id} onChange={(e) => { setCourseId(e.target.value); setMentioned([]); setDone(null); }}>
                  {courses.map((c) => <option key={c.id} value={c.id}>{t(c.students === 1 ? "{title} ({n} student)" : "{title} ({n} students)", { title: t(c.title), n: num(c.students) })}</option>)}
                </select>
              </label>
              <label>{t("Title")}<input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={80} placeholder={t("e.g. Live class tonight")} /></label>
              <label>{t("Message")}<textarea rows={4} value={body} onChange={(e) => setBody(e.target.value)} maxLength={500} placeholder={t("Write your message to the students")} /><small>{body.length}/500</small></label>
              <div className="tp-field">
                <span className="tp-field__label">{t("Mention students")} <small>{t("Optional. They get a notice saying you mentioned them.")}</small></span>
                <select value="" onChange={(e) => e.target.value && setMentioned((m) => [...m, e.target.value])} disabled={inCourse.length === chips.length} aria-label={t("Mention students")}>
                  <option value="">{inCourse.length ? t("Choose a student…") : t("No student has joined this course yet.")}</option>
                  {inCourse.filter((u) => !mentioned.includes(u.id)).map((u) => <option key={u.id} value={u.id}>{t(u.name)}</option>)}
                </select>
                {chips.length > 0 && (
                  <ul className="tp-chips">
                    {chips.map((u) => <li key={u.id}><mark className="ct__at">@{u.name}</mark><button type="button" aria-label={t("Remove {name}", { name: t(u.name) })} onClick={() => setMentioned((m) => m.filter((x) => x !== u.id))}><Icon name="close" size={12} /></button></li>)}
                  </ul>
                )}
              </div>
              <div className="tp-allow">
                <div><strong>{t("Allow comments")}</strong><small>{t("Students can write a question or a problem under this announcement, and you can reply.")}</small></div>
                <button type="button" className={`pp-switch ${comments ? "is-on" : ""}`} role="switch" aria-checked={comments} aria-label={t("Allow comments")} onClick={() => setComments((c) => !c)}><i /></button>
              </div>
              {course.students === 0 && <p className="pp-form__note">{t("No student has joined this course yet, so nobody will receive this.")}</p>}
              {err && <p className="am__err" role="alert">{t(err)}</p>}
              <div className="pp-form__row">
                <button className="btn btn--primary" type="submit" disabled={busy}>{t("Send announcement")}</button>
                {done !== null && <span className="pp-saved"><Icon name="check" size={16} /> {t(done === 1 ? "Sent to {n} student" : "Sent to {n} students", { n: num(done) })}</span>}
              </div>
            </form>
          </section>

          <section className="tp-sent">
            <header className="sp-sec"><h2>{t("Sent announcements")}</h2></header>
            {sent.length === 0 ? <div className="sp-card sp-empty"><p>{t("No announcement sent yet.")}</p></div> : <div className="sp-list">{sent.map((a) => <Sent key={a.id} a={a} />)}</div>}
          </section>
        </>
      )}
    </div>
  );
}
