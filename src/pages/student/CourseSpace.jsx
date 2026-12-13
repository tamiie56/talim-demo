import { useState } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import Icon from "../../components/Icon.jsx";
import { useSession } from "../../lib/session.js";
import { useDb } from "../../lib/db.js";
import { useCourses, useCatalogReady } from "../../lib/catalog.js";
import { useContent, upcoming, past, isLive, useTick, attendanceStats, homeworkState, submitHomework, uploadFiles, addLinks, deleteFile, deleteHomeworkLink, filesOf, linksOf, noteFilesOf, MAX_FILES, MAX_LINKS } from "../../lib/courseContent.js";
import { FileList, FilePicker, LinkPicker } from "../../components/FileBits.jsx";
import "../../parent.css";
import "../../teacher.css";
import VideoCard from "../../components/VideoBits.jsx";
import { useI18n } from "../../i18n/index.jsx";

const TABS = [["classes", "Classes"], ["videos", "Video lessons"], ["homework", "Homework"], ["notes", "Lecture notes"], ["attendance", "Attendance"]];
const MARK = { present: "Present", late: "Late", absent: "Absent" };

function Classes({ sessions, marks }) {
  const { t, datetime } = useI18n();
  useTick(); // so "Live now" shows up when the time comes
  const up = upcoming(sessions);
  const old = past(sessions);
  return (
    <>
      <section className="sp-card">
        <h3>{t("Upcoming classes")}</h3>
        {up.length === 0 ? <p className="pp-empty">{t("No upcoming class.")}</p> : (
          <ul className="tp-items">
            {up.map((s) => {
              const live = isLive(s);
              return (
                <li key={s.id} className={`tp-item ${live ? "is-live" : ""}`}>
                  <div className="tp-item__main">
                    <strong>{s.title} {live && <span className="tp-live"><i aria-hidden="true" />{t("Live now")}</span>}</strong>
                    <small>{datetime(s.startsAt)}</small>
                  </div>
                  {s.link ? <a className={`btn ${live ? "btn--primary" : "btn--ghost"} sp-btn-sm`} href={s.link} target="_blank" rel="noopener noreferrer"><Icon name="play" size={15} /> {live ? t("Join live class") : t("Join class")}</a> : <span className="tp-pill">{t("Link not added yet")}</span>}
                </li>
              );
            })}
          </ul>
        )}
      </section>
      {old.length > 0 && (
        <section className="sp-card">
          <h3>{t("Past classes")}</h3>
          <ul className="tp-items">
            {old.map((s) => {
              const m = marks.find((x) => x.sessionId === s.id);
              return (
                <li key={s.id} className="tp-item">
                  <div className="tp-item__main"><strong>{s.title}</strong><small>{datetime(s.startsAt)}</small></div>
                  {m && <span className={`tp-pill ${m.status === "absent" ? "is-red" : "is-green"}`}>{t(MARK[m.status])}</span>}
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </>
  );
}

function Videos({ videos }) {
  const { t } = useI18n();
  return (
    <section className="sp-card">
      <h3>{t("Video lessons")}</h3>
      {videos.length === 0 ? <p className="pp-empty">{t("No video lesson yet.")}</p> : <ul className="tp-videos">{videos.map((v) => <VideoCard key={v.id} video={v} />)}</ul>}
    </section>
  );
}

function HomeworkItem({ hw, sub }) {
  const { t, datetime } = useI18n();
  const user = useSession();
  const content = useContent();
  const [note, setNote] = useState(sub?.note || "");
  const [files, setFiles] = useState([]);
  const [links, setLinks] = useState([]);
  const [edit, setEdit] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const state = homeworkState(hw, sub);
  const label = { done: "Handed in", late: "Handed in late", overdue: "Overdue", pending: "To do" }[state];
  const cls = { done: "is-green", late: "is-amber", overdue: "is-red", pending: "" }[state];
  const fromTeacher = filesOf(content.files, hw.id, null);
  const fromTeacherLinks = linksOf(content.links, hw.id, null);
  const mine = filesOf(content.files, hw.id, user.id);
  const myLinks = linksOf(content.links, hw.id, user.id);

  const send = async (e) => {
    e.preventDefault();
    setBusy(true); setErr("");
    const res = await submitHomework(hw.id, note);
    if (res.error) { setBusy(false); setErr(res.error); return; }
    const up = files.length ? await uploadFiles(hw.id, files) : { errors: [] };
    const lk = links.length ? await addLinks(hw.id, links) : { errors: [] };
    const failed = [...up.errors, ...lk.errors];
    setBusy(false); setFiles([]); setLinks([]);
    if (failed.length) setErr(t("Handed in, but these were not added: {names}", { names: failed.map((x) => `${x.name} (${t(x.error)})`).join(", ") }));
    else setEdit(false);
  };

  return (
    <li className="tp-item tp-item--col">
      <div className="tp-item__row">
        <div className="tp-item__main">
          <strong>{hw.title}</strong>
          <small>{t("Last date: {when}", { when: datetime(hw.dueAt) })}</small>
          {hw.details && <p className="tp-details">{hw.details}</p>}
        </div>
        <span className={`tp-pill ${cls}`}>{t(label)}</span>
      </div>
      {(fromTeacher.length > 0 || fromTeacherLinks.length > 0) && <div className="tp-field"><span>{t("From your teacher")}</span><FileList files={fromTeacher} links={fromTeacherLinks} /></div>}
      {sub && !edit && (
        <div className="tp-handed">
          <small>{t("You handed this in on {when}.", { when: datetime(sub.submittedAt) })}</small>
          {sub.note && <p className="tp-details">{sub.note}</p>}
          <FileList files={mine} links={myLinks} />
          <button className="btn btn--ghost sp-btn-sm" onClick={() => setEdit(true)}>{t("Change")}</button>
        </div>
      )}
      {(!sub || edit) && (
        <form className="pp-form tp-form" onSubmit={send}>
          <label>{t("Your answer or note")} <small>{t("Optional. Write what you did.")}</small><textarea rows={3} value={note} onChange={(e) => setNote(e.target.value)} maxLength={1000} /></label>
          <div className="tp-field">
            <span>{t("Files of your work")} <small>{t("Any file, up to 5, 4 MB each. For a bigger file, add a link.")}</small></span>
            <FileList files={mine} onDelete={(file) => deleteFile(file.id)} />
            <FilePicker files={files} setFiles={setFiles} room={MAX_FILES - mine.length} onError={setErr} />
          </div>
          <div className="tp-field">
            <span>{t("Links to your work")} <small>{t("Google Drive, YouTube or any website link.")}</small></span>
            <FileList links={myLinks} onDeleteLink={(l) => deleteHomeworkLink(l.id)} />
            <LinkPicker links={links} setLinks={setLinks} room={MAX_LINKS - myLinks.length} onError={setErr} />
          </div>
          {err && <p className="am__err" role="alert">{err}</p>}
          <div className="pp-form__row"><button className="btn btn--primary sp-btn-sm" type="submit" disabled={busy}>{busy && (files.length || links.length) ? t("Uploading…") : sub ? t("Update") : t("Hand in")}</button></div>
        </form>
      )}
    </li>
  );
}

function Homework({ list, submissions }) {
  const { t } = useI18n();
  const sorted = [...list].sort((a, b) => new Date(a.dueAt) - new Date(b.dueAt));
  const todo = sorted.filter((h) => !submissions.some((s) => s.homeworkId === h.id));
  const done = sorted.filter((h) => submissions.some((s) => s.homeworkId === h.id));
  return (
    <>
      <section className="sp-card">
        <h3>{t("To do")}</h3>
        {todo.length === 0 ? <p className="pp-empty">{t("Nothing to do. You are all caught up.")}</p> : <ul className="tp-items">{todo.map((h) => <HomeworkItem key={h.id} hw={h} sub={null} />)}</ul>}
      </section>
      {done.length > 0 && (
        <section className="sp-card">
          <h3>{t("Handed in")}</h3>
          <ul className="tp-items">{done.map((h) => <HomeworkItem key={h.id} hw={h} sub={submissions.find((s) => s.homeworkId === h.id)} />)}</ul>
        </section>
      )}
    </>
  );
}

function Notes({ notes, noteFiles }) {
  const { t, datetime } = useI18n();
  return (
    <section className="sp-card">
      <h3>{t("Lecture notes")}</h3>
      {notes.length === 0 ? <p className="pp-empty">{t("No note yet.")}</p> : (
        <ul className="tp-items">
          {notes.map((n) => (
            <li key={n.id} className="tp-item">
              <div className="tp-item__main">
                <strong>{n.title}</strong>
                <small>{datetime(n.createdAt)}</small>
                {n.body && <p className="tp-details">{n.body}</p>}
                <FileList files={noteFilesOf(noteFiles, n.id)} />
              </div>
              {n.link && <a className="btn btn--ghost sp-btn-sm" href={n.link} target="_blank" rel="noopener noreferrer"><Icon name="eye" size={15} /> {t("Open file")}</a>}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function Attendance({ sessions, marks }) {
  const { t, num, datetime } = useI18n();
  const st = attendanceStats(marks);
  const rows = past(sessions).filter((s) => marks.some((m) => m.sessionId === s.id));
  return (
    <>
      <div className="sp-tiles pp-tiles2">
        <div className="sp-card sp-tile"><strong>{st.total ? `${num(st.pct)}%` : "–"}</strong><small>{t("Attendance")}</small></div>
        <div className="sp-card sp-tile"><strong>{num(st.present + st.late)}/{num(st.total)}</strong><small>{t("Classes attended")}</small></div>
      </div>
      <section className="sp-card">
        <h3>{t("Attendance record")}</h3>
        {rows.length === 0 ? <p className="pp-empty">{t("Your teacher has not taken attendance yet.")}</p> : (
          <ul className="tp-items">
            {rows.map((s) => {
              const m = marks.find((x) => x.sessionId === s.id);
              return (
                <li key={s.id} className="tp-item">
                  <div className="tp-item__main"><strong>{s.title}</strong><small>{datetime(s.startsAt)}</small></div>
                  <span className={`tp-pill ${m.status === "absent" ? "is-red" : "is-green"}`}>{t(MARK[m.status])}</span>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </>
  );
}

// a course made by a teacher on Talim: its classes, homework, lecture notes and your attendance
export default function CourseSpace() {
  const { id } = useParams();
  const user = useSession();
  const { t, num } = useI18n();
  const db = useDb();
  const catalog = useCourses();
  const ready = useCatalogReady();
  const content = useContent();
  const [tab, setTab] = useState("classes");
  if (!user || user.demo) return <Navigate to="/student/courses" replace />;
  const joined = db.purchases.some((p) => p.studentId === user.id && p.courseId === id);
  const course = catalog.find((c) => c.id === id);
  if (!joined || !course) return db.loaded && ready ? <Navigate to="/student/courses" replace /> : null;

  const sessions = content.sessions.filter((s) => s.courseId === id);
  const homework = content.homework.filter((h) => h.courseId === id);
  const hwIds = new Set(homework.map((h) => h.id));
  const sessionIds = new Set(sessions.map((s) => s.id));
  const marks = content.attendance.filter((a) => a.studentId === user.id && sessionIds.has(a.sessionId));
  const submissions = content.submissions.filter((s) => s.studentId === user.id && hwIds.has(s.homeworkId));
  const pending = homework.length - submissions.length;

  return (
    <div className="sp-page tp">
      <Link to="/student/courses" className="pp-back">← {t("My courses")}</Link>
      <header className="sp-sec tp-head">
        <div>
          <h1>{t(course.title)}</h1>
          <p className="tp-course__meta">{t("{teacher} · {n} lessons", { teacher: t(course.teacher), n: num(course.lessons) })}</p>
        </div>
      </header>

      <div className="pp-seg tp-tabs" role="tablist">
        {TABS.map(([k, label]) => (
          <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? "is-on" : ""} onClick={() => setTab(k)}>
            {t(label)}{k === "homework" && pending > 0 && <em className="tp-count">{num(pending)}</em>}
          </button>
        ))}
      </div>

      <div className="tp-stack">
        {tab === "classes" && <Classes sessions={sessions} marks={marks} />}
        {tab === "videos" && <Videos videos={content.videos.filter((v) => v.courseId === id)} />}
        {tab === "homework" && <Homework list={homework} submissions={submissions} />}
        {tab === "notes" && <Notes notes={content.notes.filter((n) => n.courseId === id)} noteFiles={content.noteFiles} />}
        {tab === "attendance" && <Attendance sessions={sessions} marks={marks} />}
      </div>
    </div>
  );
}
