import { useState } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import Icon from "../../components/Icon.jsx";
import { FileList } from "../../components/FileBits.jsx";
import { Avatar } from "../parent/shared.jsx";
import RemoveStudent from "./RemoveStudent.jsx";
import { useTeacher, saveRemark } from "../../lib/teacher.js";
import { useContent, attendanceStats, homeworkState, saveAttendance, filesOf, linksOf } from "../../lib/courseContent.js";
import { useI18n } from "../../i18n/index.jsx";

const STATUS = [["present", "Present"], ["late", "Late"], ["absent", "Absent"]];
const HW_PILL = { done: ["is-green", "Handed in"], late: ["is-amber", "Handed in late"], overdue: ["is-red", "Overdue"], pending: ["", "Not yet"] };

// one class: the teacher can change this student's mark (tap the same mark again to clear it)
function ClassRow({ session, studentId, mark }) {
  const { t, datetime } = useI18n();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const pick = async (status) => {
    setBusy(true); setErr("");
    const res = await saveAttendance(session.id, [{ studentId, status: mark === status ? "none" : status }]);
    setBusy(false);
    if (res.error) setErr(res.error);
  };
  return (
    <li>
      <span><strong>{session.title}</strong><small>{datetime(session.startsAt)}</small></span>
      <div className="tp-mark" role="group" aria-label={session.title}>
        {STATUS.map(([k, label]) => <button key={k} type="button" disabled={busy} className={`${k} ${mark === k ? "is-on" : ""}`} aria-pressed={mark === k} onClick={() => pick(k)}>{t(label)}</button>)}
      </div>
      {err && <p className="am__err" role="alert">{t(err)}</p>}
    </li>
  );
}

// the teacher's private note about the student
function Remark({ studentId, saved }) {
  const { t } = useI18n();
  const [text, setText] = useState(saved);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [done, setDone] = useState(false);
  const dirty = text.trim() !== saved.trim();
  const save = async (e) => {
    e.preventDefault();
    setBusy(true); setErr(""); setDone(false);
    const res = await saveRemark(studentId, text);
    setBusy(false);
    if (res.error) setErr(res.error); else setDone(true);
  };
  return (
    <section className="sp-card">
      <h3>{t("Your note about this student")}</h3>
      <form className="pp-form tp-form" onSubmit={save} noValidate>
        <p className="pp-form__note">{t("Only you can see this note. Use it for how the student is doing, what to work on, or anything to remember.")}</p>
        <textarea rows={4} maxLength={1000} value={text} onChange={(e) => { setText(e.target.value); setDone(false); }} placeholder={t("Write a note…")} aria-label={t("Your note about this student")} />
        {err && <p className="am__err" role="alert">{t(err)}</p>}
        <div className="pp-form__row">
          <button className="btn btn--primary" type="submit" disabled={busy || !dirty}>{t("Save note")}</button>
          {done && !dirty && <small className="tp-saved"><Icon name="check" size={14} /> {t("Saved")}</small>}
        </div>
      </form>
    </section>
  );
}

export default function StudentDetail() {
  const { id } = useParams();
  const { t, num, date, datetime, cn, cr } = useI18n();
  const { students, remarks, loaded } = useTeacher();
  const content = useContent();
  const [copied, setCopied] = useState(false);
  const [removing, setRemoving] = useState(null); // the course to remove this student from
  const s = students.find((x) => x.user.id === id);
  if (!s) return loaded ? <Navigate to="/teacher/students" replace /> : null;

  const u = s.user;
  const mine = (courseId) => ({
    sessions: content.sessions.filter((x) => x.courseId === courseId).sort((a, b) => new Date(b.startsAt) - new Date(a.startsAt)),
    hws: content.homework.filter((h) => h.courseId === courseId).sort((a, b) => new Date(b.dueAt) - new Date(a.dueAt)),
  });
  const ids = new Set(s.courses.map((c) => c.id));
  const sessionIds = new Set(content.sessions.filter((x) => ids.has(x.courseId)).map((x) => x.id));
  const allMarks = content.attendance.filter((a) => a.studentId === u.id && sessionIds.has(a.sessionId));
  const total = attendanceStats(allMarks);
  const allHw = content.homework.filter((h) => ids.has(h.courseId));
  const handed = allHw.filter((h) => content.submissions.some((x) => x.homeworkId === h.id && x.studentId === u.id)).length;
  const tiles = [
    ["book", num(s.courses.length), t("Courses")],
    ["check", total.total ? `${num(total.pct)}%` : "–", t("Attendance")],
    ["edit", `${num(handed)}/${num(allHw.length)}`, t("Homework handed in")],
    ["calendar", date(s.first), t("Joined")],
  ];
  const copy = async () => {
    try { await navigator.clipboard.writeText(u.code); setCopied(true); setTimeout(() => setCopied(false), 1800); } catch (e) { /* the ID is selectable, so it can still be copied by hand */ }
  };

  return (
    <div className="sp-page pp-page">
      <Link to="/teacher/students" className="pp-back">← {t("Students")}</Link>

      <section className="sp-card pp-who">
        <Avatar name={t(u.name)} size={60} />
        <div className="pp-who__txt">
          <h1>{t(u.name)}</h1>
          <p>{u.classSlug ? `${cn(u.classSlug)} (${cr(u.classSlug)})` : t("Class not added")} · {u.school || t("School not added")}</p>
          <small>{t("Last active: {when}", { when: u.lastActiveAt ? datetime(u.lastActiveAt) : t("Not active yet") })}</small>
        </div>
        {u.code && (
          <div className="pp-who__sw tp-idbox">
            <span><small>{t("Student ID")}</small><strong>{u.code}</strong></span>
            <button type="button" className="btn btn--ghost sp-btn-sm" onClick={copy}>{copied ? t("Copied") : t("Copy")}</button>
          </div>
        )}
      </section>

      <div className="sp-tiles">
        {tiles.map(([ic, v, l]) => <div key={l} className="sp-card sp-tile"><span className="sp-ico"><Icon name={ic} size={20} /></span><div><strong>{v}</strong><small>{l}</small></div></div>)}
      </div>

      {s.courses.map((c) => {
        const { sessions, hws } = mine(c.id);
        const ses = new Set(sessions.map((x) => x.id));
        const st = attendanceStats(allMarks.filter((a) => ses.has(a.sessionId)));
        return (
          <section key={c.id} className="sp-card tp-scourse">
            <header className="sp-sec">
              <h3>{t(c.title)}</h3>
              <span className="tp-scourse__act">
                <Link to={`/teacher/courses/${c.id}`} className="sp-link">{t("Open course")} <Icon name="right" size={14} /></Link>
                <button type="button" className="pp-cancel" onClick={() => setRemoving(c)}>{t("Remove from course")}</button>
              </span>
            </header>
            {st.total === 0 ? <p className="tp-sum">{t("No attendance marked yet.")}</p> : (
              <p className="tp-sum">
                <span>{t("Attendance")} <b>{num(st.pct)}%</b></span>
                <span>{t("Present")} <b className="is-present">{num(st.present)}</b></span>
                <span>{t("Late")} <b className="is-late">{num(st.late)}</b></span>
                <span>{t("Absent")} <b className="is-absent">{num(st.absent)}</b></span>
              </p>
            )}
            {st.total > 0 && <div className="tp-meter" role="img" aria-label={`${t("Attendance")}: ${st.pct}%`}><i style={{ width: `${st.pct}%` }} /></div>}

            <h4 className="tp-sub">{t("Classes")}</h4>
            {sessions.length === 0 ? (
              <div className="tp-nocls">
                <p className="pp-empty">{t("Attendance is marked class by class. Add a class first, then you can mark it here.")}</p>
                <Link to={`/teacher/courses/${c.id}?tab=classes`} className="btn btn--primary sp-btn-sm">{t("Add a class")}</Link>
              </div>
            ) : (
              <ul className="tp-marks">
                <li className="tp-marks__hint">{t("Tap Present, Late or Absent for each class. Tap the same one again to clear it.")}</li>
                {sessions.map((x) => <ClassRow key={x.id} session={x} studentId={u.id} mark={allMarks.find((m) => m.sessionId === x.id)?.status} />)}
              </ul>
            )}

            <h4 className="tp-sub">{t("Homework")}</h4>
            {hws.length === 0 ? <p className="pp-empty">{t("No homework yet.")}</p> : (
              <ul className="tp-subs tp-hwlist">
                {hws.map((h) => {
                  const sub = content.submissions.find((x) => x.homeworkId === h.id && x.studentId === u.id);
                  const [cls, label] = HW_PILL[homeworkState(h, sub)];
                  const theirs = filesOf(content.files, h.id, u.id);
                  const theirLinks = linksOf(content.links, h.id, u.id);
                  return (
                    <li key={h.id}>
                      <span><strong>{h.title}</strong> <small>{t("Last date: {when}", { when: datetime(h.dueAt) })}</small></span>
                      <span className={`tp-pill ${cls}`}>{t(label)}{sub ? ` · ${datetime(sub.submittedAt)}` : ""}</span>
                      {sub?.note && <p className="tp-details">{sub.note}</p>}
                      {(theirs.length > 0 || theirLinks.length > 0) && <div className="tp-subs__files"><FileList files={theirs} links={theirLinks} /></div>}
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        );
      })}

      {removing && <RemoveStudent course={removing} student={u} onClose={() => setRemoving(null)} />}
      <Remark key={u.id} studentId={u.id} saved={remarks.find((r) => r.studentId === u.id)?.text || ""} />
    </div>
  );
}
