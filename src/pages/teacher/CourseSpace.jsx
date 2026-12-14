import { useEffect, useRef, useState } from "react";
import { Link, Navigate, useParams, useSearchParams } from "react-router-dom";
import Icon from "../../components/Icon.jsx";
import Modal from "../parent/Modal.jsx";
import { Avatar } from "../parent/shared.jsx";
import { useTeacher } from "../../lib/teacher.js";
import { useContent, upcoming, past, isLive, useTick, newRoomLink, updateSession, uploadVideoFile, videoUploadStatus, sizeLimitText, isUploadedVideo, VIDEO_TYPES, attendanceStats, addSession, deleteSession, saveAttendance, addHomework, updateHomework, deleteHomework, addNote, deleteNote, deleteNoteFile, uploadNoteFiles, noteFilesOf, MAX_NOTE_FILES, addVideo, updateVideo, deleteVideo, toIso, toLocalInput, uploadFiles, addLinks, sizeText, deleteFile, deleteHomeworkLink, filesOf, linksOf } from "../../lib/courseContent.js";
import { FileList, FilePicker, LinkPicker, AddFiles, AddLinks, AddNoteFiles } from "../../components/FileBits.jsx";
import VideoCard from "../../components/VideoBits.jsx";
import { useI18n } from "../../i18n/index.jsx";

const TABS = [["classes", "Classes"], ["videos", "Video lessons"], ["homework", "Homework"], ["notes", "Lecture notes"], ["students", "Students"]];

// small form helper: runs an async action, shows the server's error, clears the form on success
function useSubmit(action, reset) {
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const run = async (e) => {
    e.preventDefault();
    setBusy(true); setErr("");
    const res = await action();
    setBusy(false);
    if (res.error) setErr(res.error); else reset();
  };
  return { err, busy, run };
}

function ConfirmButton({ label, onConfirm }) {
  const { t } = useI18n();
  const [ask, setAsk] = useState(false);
  if (!ask) return <button className="btn btn--ghost sp-btn-sm" onClick={() => setAsk(true)}><Icon name="trash" size={15} /> {label}</button>;
  return (
    <span className="tp-confirm">
      <button className="btn btn--primary sp-btn-sm" onClick={() => { setAsk(false); onConfirm(); }}>{t("Yes, delete")}</button>
      <button className="btn btn--ghost sp-btn-sm" onClick={() => setAsk(false)}>{t("Cancel")}</button>
    </span>
  );
}

/* ---------------- attendance ---------------- */
const STATUS = [["present", "Present"], ["late", "Late"], ["absent", "Absent"]];

function AttendanceModal({ session, students, marks, onClose }) {
  const { t } = useI18n();
  const [pick, setPick] = useState(() => Object.fromEntries(students.map((s) => [s.user.id, marks.find((m) => m.studentId === s.user.id)?.status || "present"])));
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const all = (status) => setPick(Object.fromEntries(students.map((s) => [s.user.id, status])));
  const save = async () => {
    setBusy(true); setErr("");
    const res = await saveAttendance(session.id, students.map((s) => ({ studentId: s.user.id, status: pick[s.user.id] })));
    setBusy(false);
    if (res.error) setErr(res.error); else onClose();
  };
  return (
    <Modal title={t("Attendance: {title}", { title: session.title })} onClose={onClose}>
      {students.length === 0 ? <p className="pp-form__note">{t("No student has joined this course yet.")}</p> : (
        <>
          <div className="tp-markall"><button className="btn btn--ghost sp-btn-sm" onClick={() => all("present")}>{t("Mark all present")}</button></div>
          <ul className="tp-att">
            {students.map((s) => (
              <li key={s.user.id}>
                <span><Avatar name={t(s.user.name)} size={32} /> {t(s.user.name)}</span>
                <div className="tp-mark" role="group" aria-label={t(s.user.name)}>
                  {STATUS.map(([k, label]) => <button key={k} type="button" className={`${k} ${pick[s.user.id] === k ? "is-on" : ""}`} onClick={() => setPick((p) => ({ ...p, [s.user.id]: k }))}>{t(label)}</button>)}
                </div>
              </li>
            ))}
          </ul>
          {err && <p className="am__err" role="alert">{t(err)}</p>}
          <button className="btn btn--primary pp-wide" onClick={save} disabled={busy}>{t("Save attendance")}</button>
        </>
      )}
    </Modal>
  );
}

/* ---------------- classes ---------------- */
// how to get a class link: paste one, make a free room here, or open Google Meet to start a meeting and copy its link
function RoomLink({ value, onChange }) {
  const { t } = useI18n();
  return (
    <div className="tp-field">
      <span>{t("Class link")} <small>{t("Paste a Meet or Zoom link, or make a free room link.")}</small></span>
      <input type="url" value={value} onChange={(e) => onChange(e.target.value)} placeholder="https://" inputMode="url" autoCapitalize="none" />
      <div className="tp-roomrow">
        <button type="button" className="btn btn--ghost sp-btn-sm" onClick={() => onChange(newRoomLink())}><Icon name="link" size={15} /> {t("Make a free room link")}</button>
        <a className="btn btn--ghost sp-btn-sm" href="https://meet.new" target="_blank" rel="noopener noreferrer"><Icon name="play" size={15} /> {t("Create a Google Meet")}</a>
      </div>
    </div>
  );
}

// change a class that is already scheduled (for example to add the link later)
function EditSession({ s, onDone }) {
  const { t } = useI18n();
  const [f, setF] = useState({ title: s.title, startsAt: toLocalInput(s.startsAt), link: s.link || "" });
  const { err, busy, run } = useSubmit(() => updateSession({ id: s.id, title: f.title, startsAt: toIso(f.startsAt), link: f.link }), onDone);
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));
  return (
    <form className="pp-form tp-form tp-edit" onSubmit={run} noValidate>
      <div className="tp-two">
        <label>{t("Class title")}<input value={f.title} onChange={set("title")} maxLength={100} /></label>
        <label>{t("Date and time")}<input type="datetime-local" value={f.startsAt} onChange={set("startsAt")} /></label>
      </div>
      <RoomLink value={f.link} onChange={(link) => setF((x) => ({ ...x, link }))} />
      {err && <p className="am__err" role="alert">{t(err)}</p>}
      <div className="pp-form__row">
        <button className="btn btn--primary sp-btn-sm" type="submit" disabled={busy}>{t("Save changes")}</button>
        <button className="btn btn--ghost sp-btn-sm" type="button" onClick={onDone}>{t("Cancel")}</button>
      </div>
    </form>
  );
}

function LivePill() {
  const { t } = useI18n();
  return <span className="tp-live"><i aria-hidden="true" />{t("Live now")}</span>;
}

function ClassesTab({ course, students }) {
  const { t, datetime, num } = useI18n();
  const content = useContent();
  useTick(); // so "Live now" shows up when the time comes
  const sessions = content.sessions.filter((s) => s.courseId === course.id);
  const BLANK = { title: "", startsAt: "", link: "" };
  const [mode, setMode] = useState("now"); // now: a live class that starts at once; later: scheduled for a date and time
  const [f, setF] = useState(BLANK);
  const [open, setOpen] = useState(null); // class whose attendance is being taken
  const [editId, setEditId] = useState(null); // class whose title, time or link is being changed
  const { err, busy, run } = useSubmit(
    () => addSession({ courseId: course.id, title: f.title, startsAt: mode === "now" ? new Date().toISOString() : toIso(f.startsAt), link: f.link.trim() || (mode === "now" ? newRoomLink() : "") }),
    () => setF(BLANK),
  );
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }));
  const taken = (s) => content.attendance.filter((a) => a.sessionId === s.id);
  const row = (s) => {
    if (editId === s.id) return <li key={s.id} className="tp-item"><EditSession s={s} onDone={() => setEditId(null)} /></li>;
    const marks = taken(s);
    const here = marks.filter((m) => m.status !== "absent").length;
    const live = isLive(s);
    return (
      <li key={s.id} className={`tp-item ${live ? "is-live" : ""}`}>
        <div className="tp-item__main">
          <strong>{s.title} {live && <LivePill />}</strong>
          <small>{datetime(s.startsAt)}{s.link ? ` · ${t("Class link added")}` : ` · ${t("No link yet")}`}</small>
          {marks.length > 0 && <small>{t("{here} of {n} students attended", { here: num(here), n: num(marks.length) })}</small>}
        </div>
        <div className="pp-row__act">
          {s.link && <a className={`btn ${live ? "btn--primary" : "btn--ghost"} sp-btn-sm`} href={s.link} target="_blank" rel="noopener noreferrer"><Icon name="play" size={15} /> {live ? t("Start class") : t("Open link")}</a>}
          <button className="btn btn--ghost sp-btn-sm" onClick={() => setOpen(s)}><Icon name="check" size={15} /> {marks.length ? t("Edit attendance") : t("Take attendance")}</button>
          <button className="btn btn--ghost sp-btn-sm" onClick={() => setEditId(s.id)}><Icon name="edit" size={15} /> {t("Edit")}</button>
          <ConfirmButton label={t("Delete")} onConfirm={() => deleteSession(s.id)} />
        </div>
      </li>
    );
  };
  const up = upcoming(sessions);
  const old = past(sessions);

  return (
    <>
      <section className="sp-card">
        <h3>{t("Live classes")}</h3>
        <div className="pp-seg tp-mode" role="group" aria-label={t("When")}>
          <button type="button" className={mode === "now" ? "is-on" : ""} onClick={() => setMode("now")}>{t("Go live now")}</button>
          <button type="button" className={mode === "later" ? "is-on" : ""} onClick={() => setMode("later")}>{t("Schedule for later")}</button>
        </div>
        <p className="pp-form__note tp-hint">{mode === "now" ? t("Students get a notice at once. If you add no link, a free room link is made for you.") : t("Students see the class in their course and get a notice.")}</p>
        <form className="pp-form tp-form" onSubmit={run} noValidate>
          <div className="tp-two">
            <label>{t("Class title")}<input value={f.title} onChange={set("title")} maxLength={100} placeholder={t("e.g. Chapter 1: Motion")} /></label>
            {mode === "later" && <label>{t("Date and time")}<input type="datetime-local" value={f.startsAt} onChange={set("startsAt")} /></label>}
          </div>
          <RoomLink value={f.link} onChange={(link) => setF((s) => ({ ...s, link }))} />
          {err && <p className="am__err" role="alert">{t(err)}</p>}
          <div className="pp-form__row"><button className="btn btn--primary" type="submit" disabled={busy}>{mode === "now" ? t("Go live now") : t("Schedule class")}</button></div>
        </form>
      </section>

      <section className="sp-card">
        <h3>{t("Upcoming classes")}</h3>
        {up.length === 0 ? <p className="pp-empty">{t("No upcoming class.")}</p> : <ul className="tp-items">{up.map(row)}</ul>}
      </section>
      {old.length > 0 && (
        <section className="sp-card">
          <h3>{t("Past classes")}</h3>
          <ul className="tp-items">{old.map(row)}</ul>
        </section>
      )}
      {open && <AttendanceModal session={open} students={students} marks={taken(open)} onClose={() => setOpen(null)} />}
    </>
  );
}

/* ---------------- recorded video lessons ---------------- */
// the same fields for adding a video and for changing one.
// Adding: upload a video file (when the site has Vercel Blob) or paste a YouTube / Google Drive / Vimeo link.
function VideoForm({ course, start, allowUpload, uploaded, submitLabel, onSave, onCancel }) {
  const { t } = useI18n();
  const [f, setF] = useState(start);
  const [mode, setMode] = useState("upload"); // upload | link
  const [file, setFile] = useState(null);
  const [pct, setPct] = useState(0);
  const [status, setStatus] = useState(null); // how this site takes video uploads (asked from the server): { mode, maxBytes }
  const input = useRef(null);
  useEffect(() => { if (allowUpload) videoUploadStatus().then(setStatus); }, [allowUpload]);
  const up = allowUpload && Boolean(status) && mode === "upload";
  const submit = async () => {
    let url = f.url;
    if (up) {
      if (!file) return { error: "Choose a video file." };
      if (f.title.trim().length < 3) return { error: "Video title must be 3 to 100 characters." }; // checked first, so no file is uploaded for nothing
      setPct(0);
      const res = await uploadVideoFile(course.id, file, setPct);
      if (res.error) return res;
      if (res.fileId) return onSave({ ...f, url: "", fileId: res.fileId });
      url = res.url;
    }
    return onSave({ ...f, url });
  };
  const { err, busy, run } = useSubmit(submit, () => { setF(start); setFile(null); setPct(0); onCancel?.(); });
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }));
  const pick = (e) => { const x = e.target.files[0]; e.target.value = ""; if (x) setFile(x); };
  return (
    <form className="pp-form tp-form" onSubmit={run} noValidate>
      <label>{t("Video title")}<input value={f.title} onChange={set("title")} maxLength={100} placeholder={t("e.g. Chapter 1: Motion, part 1")} /></label>

      {uploaded ? <p className="pp-form__note">{t("This is an uploaded video file. You can change its title and details.")}</p> : (
        <div className="tp-field">
          <span>{t("Video")}</span>
          {allowUpload && status && (
            <div className="pp-seg tp-mode" role="group" aria-label={t("Video")}>
              <button type="button" className={mode === "upload" ? "is-on" : ""} onClick={() => setMode("upload")}>{t("Upload a video")}</button>
              <button type="button" className={mode === "link" ? "is-on" : ""} onClick={() => setMode("link")}>{t("Paste a link")}</button>
            </div>
          )}
          {up ? (
            <div className="tp-pick">
              <input ref={input} type="file" accept={VIDEO_TYPES} hidden onChange={pick} />
              <button type="button" className="btn btn--ghost sp-btn-sm" onClick={() => input.current?.click()} disabled={busy}><Icon name="plus" size={15} /> {file ? t("Choose another video") : t("Choose video file")}</button>
              {file && <small className="tp-filename"><Icon name="play" size={14} /> {file.name} · {sizeText(file.size)}</small>}
              <small className="tp-hint">{t("MP4, WebM or MOV, up to {size}.", { size: sizeLimitText(status.maxBytes) })}</small>
              {busy && <div className="tp-progress" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}><i style={{ width: `${pct}%` }} /></div>}
            </div>
          ) : (
            <>
              <input type="url" value={f.url} onChange={set("url")} placeholder="https://" inputMode="url" autoCapitalize="none" aria-label={t("Video link")} />
            </>
          )}
        </div>
      )}

      <label>{t("Details")} <small>{t("Optional.")}</small><textarea rows={2} value={f.details} onChange={set("details")} maxLength={2000} placeholder={t("What will students learn in this video?")} /></label>
      {err && <p className="am__err" role="alert">{t(err)}</p>}
      <div className="pp-form__row">
        <button className="btn btn--primary" type="submit" disabled={busy}>{busy && up ? t("Uploading… {n}%", { n: pct }) : submitLabel}</button>
        {onCancel && <button className="btn btn--ghost" type="button" onClick={onCancel} disabled={busy}>{t("Cancel")}</button>}
      </div>
    </form>
  );
}

function VideosTab({ course }) {
  const { t } = useI18n();
  const content = useContent();
  const list = content.videos.filter((v) => v.courseId === course.id);
  const [editId, setEditId] = useState(null);
  return (
    <>
      <section className="sp-card">
        <h3>{t("Add a video lesson")}</h3>
        <p className="pp-form__note tp-hint">{t("Upload your video here, or paste a YouTube (Unlisted works well) or Google Drive link. Students watch it inside this course.")}</p>
        <VideoForm course={course} allowUpload start={{ title: "", url: "", details: "" }} submitLabel={t("Add video")} onSave={(f) => addVideo({ courseId: course.id, ...f })} />
      </section>

      <section className="sp-card">
        <h3>{t("Video lessons")}</h3>
        {list.length === 0 ? <p className="pp-empty">{t("No video lesson yet.")}</p> : (
          <ul className="tp-videos">
            {list.map((v) => editId === v.id
              ? <li key={v.id} className="tp-video"><VideoForm course={course} uploaded={isUploadedVideo(v.url)} start={{ title: v.title, url: v.url, details: v.details }} submitLabel={t("Save changes")} onSave={(f) => updateVideo({ id: v.id, ...f })} onCancel={() => setEditId(null)} /></li>
              : <VideoCard key={v.id} video={v} actions={<>
                  <button type="button" className="btn btn--ghost sp-btn-sm" onClick={() => setEditId(v.id)}><Icon name="edit" size={15} /> {t("Edit")}</button>
                  <ConfirmButton label={t("Delete")} onConfirm={() => deleteVideo(v.id)} />
                </>} />)}
          </ul>
        )}
      </section>
    </>
  );
}

/* ---------------- homework ---------------- */
// change the title, details or last date of a homework that is already given
function EditHomework({ hw, onDone }) {
  const { t } = useI18n();
  const [f, setF] = useState({ title: hw.title, details: hw.details, dueAt: toLocalInput(hw.dueAt) });
  const { err, busy, run } = useSubmit(() => updateHomework({ id: hw.id, title: f.title, details: f.details, dueAt: toIso(f.dueAt) }), onDone);
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }));
  return (
    <form className="pp-form tp-form tp-edit" onSubmit={run} noValidate>
      <div className="tp-two">
        <label>{t("Homework title")}<input value={f.title} onChange={set("title")} maxLength={100} /></label>
        <label>{t("Last date")}<input type="datetime-local" value={f.dueAt} onChange={set("dueAt")} /></label>
      </div>
      <label>{t("Details")}<textarea rows={3} value={f.details} onChange={set("details")} maxLength={2000} placeholder={t("What should students do?")} /></label>
      {err && <p className="am__err" role="alert">{t(err)}</p>}
      <div className="pp-form__row">
        <button className="btn btn--primary sp-btn-sm" type="submit" disabled={busy}>{t("Save changes")}</button>
        <button className="btn btn--ghost sp-btn-sm" type="button" onClick={onDone}>{t("Cancel")}</button>
      </div>
    </form>
  );
}

function HomeworkTab({ course, students }) {
  const { t, datetime, num } = useI18n();
  const content = useContent();
  const list = content.homework.filter((h) => h.courseId === course.id).sort((a, b) => new Date(b.dueAt) - new Date(a.dueAt));
  const BLANK = { title: "", details: "", dueAt: "" };
  const [f, setF] = useState(BLANK);
  const [files, setFiles] = useState([]);
  const [links, setLinks] = useState([]);
  const [openId, setOpenId] = useState(null);
  const [editId, setEditId] = useState(null); // homework whose title, details and date are being changed
  const [err, setErr] = useState("");
  const [warn, setWarn] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setErr(""); setWarn("");
    const res = await addHomework({ courseId: course.id, title: f.title, details: f.details, dueAt: toIso(f.dueAt) });
    if (res.error) { setBusy(false); setErr(res.error); return; }
    const up = files.length ? await uploadFiles(res.id, files) : { errors: [] };
    const lk = links.length ? await addLinks(res.id, links) : { errors: [] };
    const failed = [...up.errors, ...lk.errors];
    setBusy(false); setF(BLANK); setFiles([]); setLinks([]);
    if (failed.length) setWarn(t("Homework saved, but these were not added: {names}", { names: failed.map((x) => `${x.name} (${t(x.error)})`).join(", ") }));
  };

  return (
    <>
      <section className="sp-card">
        <h3>{t("Give homework")}</h3>
        <form className="pp-form tp-form" onSubmit={submit} noValidate>
          <div className="tp-two">
            <label>{t("Homework title")}<input value={f.title} onChange={set("title")} maxLength={100} placeholder={t("e.g. Chapter 1 problems")} /></label>
            <label>{t("Last date")}<input type="datetime-local" value={f.dueAt} onChange={set("dueAt")} /></label>
          </div>
          <label>{t("Details")}<textarea rows={3} value={f.details} onChange={set("details")} maxLength={2000} placeholder={t("What should students do?")} /></label>
          <div className="tp-field"><span>{t("Files")} <small>{t("Optional. Any file, up to 5, 4 MB each. For a bigger file, add a link.")}</small></span><FilePicker files={files} setFiles={setFiles} onError={setErr} /></div>
          <div className="tp-field"><span>{t("Links")} <small>{t("Optional. Google Drive, YouTube or any website link.")}</small></span><LinkPicker links={links} setLinks={setLinks} onError={setErr} /></div>
          {err && <p className="am__err" role="alert">{t(err)}</p>}
          {warn && <p className="am__err" role="alert">{warn}</p>}
          <div className="pp-form__row"><button className="btn btn--primary" type="submit" disabled={busy}>{busy && (files.length || links.length) ? t("Uploading…") : t("Give homework")}</button></div>
        </form>
      </section>

      <section className="sp-card">
        <h3>{t("Homework")}</h3>
        {list.length === 0 ? <p className="pp-empty">{t("No homework yet.")}</p> : (
          <ul className="tp-items">
            {list.map((h) => {
              const subs = content.submissions.filter((x) => x.homeworkId === h.id);
              const mine = filesOf(content.files, h.id, null);
              const mineLinks = linksOf(content.links, h.id, null);
              return (
                <li key={h.id} className="tp-item tp-item--col">
                  {editId === h.id ? <EditHomework hw={h} onDone={() => setEditId(null)} /> : (
                    <div className="tp-item__row">
                      <div className="tp-item__main">
                        <strong>{h.title}</strong>
                        <small>{t("Last date: {when}", { when: datetime(h.dueAt) })} · {t("{done} of {n} handed in", { done: num(subs.length), n: num(students.length) })}</small>
                        {h.details && <p className="tp-details">{h.details}</p>}
                      </div>
                      <div className="pp-row__act">
                        <button className="btn btn--ghost sp-btn-sm" onClick={() => setEditId(h.id)}><Icon name="edit" size={15} /> {t("Edit")}</button>
                        <button className="btn btn--ghost sp-btn-sm" onClick={() => setOpenId(openId === h.id ? null : h.id)}>{openId === h.id ? t("Hide") : t("See hand-ins")}</button>
                        <ConfirmButton label={t("Delete")} onConfirm={() => deleteHomework(h.id)} />
                      </div>
                    </div>
                  )}
                  <FileList files={mine} links={mineLinks} onDelete={(file) => deleteFile(file.id)} onDeleteLink={(l) => deleteHomeworkLink(l.id)} />
                  <AddFiles homeworkId={h.id} have={mine.length} />
                  <AddLinks homeworkId={h.id} have={mineLinks.length} />
                  {openId === h.id && (
                    <ul className="tp-subs">
                      {students.length === 0 && <li><small>{t("No student has joined this course yet.")}</small></li>}
                      {students.map((s) => {
                        const sub = subs.find((x) => x.studentId === s.user.id);
                        const theirs = filesOf(content.files, h.id, s.user.id);
                        const theirLinks = linksOf(content.links, h.id, s.user.id);
                        return (
                          <li key={s.user.id}>
                            <span>{t(s.user.name)}</span>
                            {sub ? <span className="tp-pill is-green">{t("Handed in")} · {datetime(sub.submittedAt)}</span> : <span className="tp-pill is-amber">{t("Not yet")}</span>}
                            {sub?.note && <p className="tp-details">{sub.note}</p>}
                            {(theirs.length > 0 || theirLinks.length > 0) && <div className="tp-subs__files"><FileList files={theirs} links={theirLinks} /></div>}
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </>
  );
}

/* ---------------- lecture notes ---------------- */
function NotesTab({ course }) {
  const { t, datetime } = useI18n();
  const content = useContent();
  const list = content.notes.filter((n) => n.courseId === course.id);
  const blank = { title: "", body: "", link: "" };
  const [f, setF] = useState(blank);
  const [files, setFiles] = useState([]); // chosen on the phone or computer, uploaded right after the note is saved
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setErr("");
    const res = await addNote({ courseId: course.id, ...f, withFiles: files.length > 0 });
    if (res.error) { setBusy(false); setErr(t(res.error)); return; }
    let failed = [];
    if (files.length) failed = (await uploadNoteFiles(res.id, files)).errors;
    setBusy(false); setF(blank); setFiles([]);
    if (failed.length) setErr(`${t("The note was added, but some files were not uploaded.")} ${failed.map((x) => `${x.name}: ${t(x.error)}`).join(" · ")}`);
  };

  return (
    <>
      <section className="sp-card">
        <h3>{t("Add a lecture note")}</h3>
        <form className="pp-form tp-form" onSubmit={submit} noValidate>
          <label>{t("Title")}<input value={f.title} onChange={set("title")} maxLength={100} placeholder={t("e.g. Chapter 1 summary")} /></label>
          <label>{t("Note")}<textarea rows={4} value={f.body} onChange={set("body")} maxLength={5000} placeholder={t("Write the note here, or add files or a link below.")} /></label>
          <div className="tp-field">
            <span className="tp-field__label">{t("Files")} <small>{t("Optional. Any file: PDF, Word, slides, photos, audio ... up to 4 MB each. For a bigger file, add a link.")}</small></span>
            <FilePicker files={files} setFiles={setFiles} room={MAX_NOTE_FILES} max={MAX_NOTE_FILES} onError={(m) => setErr(m)} />
          </div>
          <label>{t("Link to a file")} <small>{t("Optional. A PDF or document on Google Drive or any website.")}</small><input type="url" value={f.link} onChange={set("link")} placeholder="https://" /></label>
          {err && <p className="am__err" role="alert">{err}</p>}
          <div className="pp-form__row"><button className="btn btn--primary" type="submit" disabled={busy}>{busy ? t("Uploading…") : t("Add note")}</button></div>
        </form>
      </section>

      <section className="sp-card">
        <h3>{t("Lecture notes")}</h3>
        {list.length === 0 ? <p className="pp-empty">{t("No note yet.")}</p> : (
          <ul className="tp-items">
            {list.map((n) => {
              const mine = noteFilesOf(content.noteFiles, n.id);
              return (
                <li key={n.id} className="tp-item">
                  <div className="tp-item__main">
                    <strong>{n.title}</strong>
                    <small>{datetime(n.createdAt)}{n.link && <> · <a href={n.link} target="_blank" rel="noopener noreferrer">{t("Open file")}</a></>}</small>
                    {n.body && <p className="tp-details">{n.body}</p>}
                    <FileList files={mine} onDelete={(file) => deleteNoteFile(file.id)} />
                    <AddNoteFiles noteId={n.id} have={mine.length} />
                  </div>
                  <div className="pp-row__act"><ConfirmButton label={t("Delete")} onConfirm={() => deleteNote(n.id)} /></div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </>
  );
}

/* ---------------- students ---------------- */
function StudentsTab({ course, students }) {
  const { t, num, cn } = useI18n();
  const content = useContent();
  const hws = content.homework.filter((h) => h.courseId === course.id);
  const sessionIds = new Set(content.sessions.filter((s) => s.courseId === course.id).map((s) => s.id));

  return (
    <section className="sp-card">
      <h3>{t("Students in this course")}</h3>
      {students.length === 0 ? <p className="pp-empty">{t("No student has joined this course yet.")}</p> : (
        <ul className="tp-items">
          {students.map((s) => {
            const st = attendanceStats(content.attendance.filter((a) => a.studentId === s.user.id && sessionIds.has(a.sessionId)));
            const done = hws.filter((h) => content.submissions.some((x) => x.homeworkId === h.id && x.studentId === s.user.id)).length;
            return (
              <li key={s.user.id} className="tp-item">
                <Link to={`/teacher/students/${s.user.id}`} className="tp-item__main tp-who tp-who--link"><Avatar name={t(s.user.name)} size={38} /><span><strong>{t(s.user.name)}</strong><small>{s.user.code ? `${t("Student ID")}: ${s.user.code}` : ""}{s.user.classSlug ? `${s.user.code ? " · " : ""}${cn(s.user.classSlug)}` : ""}{s.user.school ? ` · ${s.user.school}` : ""}</small></span></Link>
                <div className="tp-nums">
                  <div><strong>{st.total ? `${num(st.pct)}%` : "–"}</strong><small>{t("Attendance")}</small></div>
                  <div><strong>{num(done)}/{num(hws.length)}</strong><small>{t("Homework")}</small></div>
                </div>
                <Link to={`/teacher/students/${s.user.id}`} className="btn btn--ghost sp-btn-sm"><Icon name="edit" size={15} /> {t("View and edit")}</Link>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

export default function CourseSpace() {
  const { id } = useParams();
  const { t, num, price, cn } = useI18n();
  const { courses, students: all, loaded } = useTeacher();
  const [params] = useSearchParams();
  const [tab, setTab] = useState(TABS.some(([k]) => k === params.get("tab")) ? params.get("tab") : "classes"); // /teacher/courses/ID?tab=classes opens that tab
  const course = courses.find((c) => c.id === id);
  if (!course) return loaded ? <Navigate to="/teacher/courses" replace /> : null;
  const students = all.filter((s) => s.courses.some((c) => c.id === course.id));

  return (
    <div className="sp-page pp-page">
      <Link to="/teacher/courses" className="pp-back">← {t("My courses")}</Link>
      <header className="sp-sec tp-head">
        <div>
          <h1>{t(course.title)}</h1>
          <p className="tp-course__meta">{cn(course.category)} · {t(students.length === 1 ? "{n} student" : "{n} students", { n: num(students.length) })} · {price(course.price)}</p>
        </div>
      </header>

      <div className="pp-seg tp-tabs" role="tablist">
        {TABS.map(([k, label]) => <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? "is-on" : ""} onClick={() => setTab(k)}>{t(label)}</button>)}
      </div>

      <div className="tp-stack">
        {tab === "classes" && <ClassesTab course={course} students={students} />}
        {tab === "videos" && <VideosTab course={course} />}
        {tab === "homework" && <HomeworkTab course={course} students={students} />}
        {tab === "notes" && <NotesTab course={course} />}
        {tab === "students" && <StudentsTab course={course} students={students} />}
      </div>
    </div>
  );
}
