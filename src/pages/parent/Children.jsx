import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Icon from "../../components/Icon.jsx";
import Modal from "./Modal.jsx";
import { categories } from "../../data/categories.js";
import { useFamily, addChild, updateChild, removeChild } from "../../lib/family.js";
import { useSession } from "../../lib/session.js";
import { lookupStudent, sendLinkRequest, cancelRequest } from "../../lib/links.js";
import { Avatar, weekTotal, avgProgress } from "./shared.jsx";
import "../../auth.css";
import { useI18n } from "../../i18n/index.jsx";

// demo parent only: a child without an account (the demo has no real students to link)
function ChildForm({ child, onClose }) {
  const { t, cn, cr } = useI18n();
  const navigate = useNavigate();
  const [name, setName] = useState(child?.name || "");
  const [classSlug, setClassSlug] = useState(child?.classSlug || "ssc");
  const [school, setSchool] = useState(child?.school || "");
  const save = (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    const data = { name: name.trim(), classSlug, school: school.trim() };
    if (child) { updateChild(child.id, data); onClose(); return; }
    const id = addChild(data);
    onClose();
    navigate(`/parent/children/${id}`);
  };
  return (
    <Modal title={child ? t("Edit child") : t("Add a child")} onClose={onClose}>
      <form className="pp-form" onSubmit={save}>
        <label>{t("Child's name")}<input autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder={t("Full name")} required /></label>
        <label>{t("Class")}
          <select value={classSlug} onChange={(e) => setClassSlug(e.target.value)}>
            {categories.map((c) => <option key={c.slug} value={c.slug}>{cn(c.slug)} ({cr(c.slug)})</option>)}
          </select>
        </label>
        <label>{t("School or college")} <small>{t("(optional)")}</small><input value={school} onChange={(e) => setSchool(e.target.value)} placeholder={t("School or college")} /></label>
        {!child && <p className="pp-form__note">{t("Your child will log in with their own student account. In this demo the child is linked right away.")}</p>}
        <button className="btn btn--primary" type="submit">{child ? t("Save changes") : t("Add child")}</button>
      </form>
    </Modal>
  );
}

// real parent: connect to a student's account with the Student ID (type ID -> check who it is -> send request)
function LinkChild({ onClose }) {
  const { t, cn } = useI18n();
  const [code, setCode] = useState("");
  const [found, setFound] = useState(null);
  const [sent, setSent] = useState(false);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const find = async (e) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    const res = await lookupStudent(code);
    setBusy(false);
    if (res.error) { setErr(res.error); return; }
    setErr(""); setFound(res.student);
  };
  const send = async () => {
    if (busy) return;
    setBusy(true);
    const res = await sendLinkRequest(found.id);
    setBusy(false);
    if (res.error) { setErr(res.error); return; }
    setSent(true);
  };

  if (sent) {
    return (
      <Modal title={t("Request sent")} onClose={onClose}>
        <div className="pp-done">
          <span className="sp-ico tone-green sp-ico--lg"><Icon name="check" size={28} /></span>
          <p>{t("We sent your request to {name}. They need to approve it from the Family page in their student panel. You will get a notice when they answer.", { name: found.name })}</p>
          <button className="btn btn--primary" onClick={onClose}>{t("Done")}</button>
        </div>
      </Modal>
    );
  }
  return (
    <Modal title={t("Link your child's account")} onClose={onClose}>
      {!found ? (
        <form className="pp-form" onSubmit={find}>
          <label>{t("Student ID")}
            <input autoFocus value={code} onChange={(e) => { setCode(e.target.value); setErr(""); }} placeholder="TL-XXXXXX" autoCapitalize="characters" autoComplete="off" spellCheck="false" />
          </label>
          <p className="pp-form__note">{t("Ask your child to open Family in their student panel. Their Student ID is shown there.")}</p>
          {err && <p className="am__err" role="alert">{t(err)}</p>}
          <button className="btn btn--primary" type="submit" disabled={!code.trim() || busy}>{t("Find student")}</button>
        </form>
      ) : (
        <div className="pp-form">
          <p className="pp-form__note">{t("Is this your child?")}</p>
          <div className="fm-found">
            <Avatar name={found.name} size={46} />
            <div><strong>{found.name}</strong><small>{cn(found.classSlug)}{found.school ? ` · ${found.school}` : ""}</small></div>
          </div>
          <p className="pp-form__note">{t("Your child must approve the request before you can see their progress.")}</p>
          {err && <p className="am__err" role="alert">{t(err)}</p>}
          <div className="fm-actions">
            <button className="btn btn--primary" onClick={send} disabled={busy}>{t("Send request")}</button>
            <button className="btn btn--ghost" onClick={() => setFound(null)}>{t("Back")}</button>
          </div>
        </div>
      )}
    </Modal>
  );
}

function RemoveChild({ child, onClose }) {
  const { t } = useI18n();
  return (
    <Modal title={t("Remove child?")} onClose={onClose}>
      <p className="pp-confirm">{t("{name} will be unlinked from your parent account. Your payment history stays.", { name: t(child.name) })}</p>
      <div className="pp-confirm__act">
        <button className="btn btn--ghost" onClick={onClose}>{t("Cancel")}</button>
        <button className="btn btn--danger" onClick={() => { removeChild(child.id); onClose(); }}>{t("Remove")}</button>
      </div>
    </Modal>
  );
}

export default function Children() {
  const { t, num, dur, cn, cr } = useI18n();
  const user = useSession();
  const { children, requests } = useFamily();
  const [dialog, setDialog] = useState(null); // { type: "add" | "edit" | "remove", child? }
  const real = user && !user.demo;

  return (
    <div className="sp-page pp-page">
      <header className="sp-sec">
        <h1>{t("My children")}</h1>
        <button className="btn btn--primary sp-btn-sm" onClick={() => setDialog({ type: "add" })}><Icon name="plus" size={16} /> {t("Add child")}</button>
      </header>

      {requests.length > 0 && (
        <section className="sp-card" style={{ marginBottom: 16 }}>
          <h3>{t("Waiting for approval")}</h3>
          <div className="fm-list">
            {requests.map((r) => (
              <div key={r.id} className="fm-row fm-pending">
                <Avatar name={r.student.name} />
                <div className="fm-row__txt"><strong>{r.student.name}</strong><small>{r.student.code} · {t("Waiting for their approval")}</small></div>
                <button className="btn btn--ghost sp-btn-sm" onClick={() => cancelRequest(r.id)}>{t("Cancel request")}</button>
              </div>
            ))}
          </div>
        </section>
      )}

      {children.length === 0 && (
        <div className="sp-card sp-empty"><p>{t("No child linked yet. Add your child to see their progress and buy courses.")}</p><button className="btn btn--primary" onClick={() => setDialog({ type: "add" })}>{t("Add child")}</button></div>
      )}
      <div className="sp-list">
        {children.map((c) => (
          <article key={c.id} className="sp-card pp-row">
            <Avatar name={t(c.name)} size={56} />
            <div className="pp-row__body">
              <h3>{t(c.name)}</h3>
              <p className="sp-course__sub">{cn(c.classSlug)} ({cr(c.classSlug)}) · {t(c.school || "School not added")}</p>
              <p className="sp-course__sub">{t("{n} courses · {time} this week · {avg}% average progress", { n: c.enrolled.length, time: dur(weekTotal(c)), avg: avgProgress(c) })}</p>
            </div>
            <div className="pp-row__act">
              <Link to={`/parent/children/${c.id}`} className="btn btn--ghost sp-btn-sm"><Icon name="eye" size={16} />{t("Monitor")}</Link>
              <Link to={`/parent/courses?child=${c.id}`} className="btn btn--primary sp-btn-sm">{t("Buy a course")}</Link>
              {!c.linked && <button className="pp-icon" aria-label={t("Edit {name}", { name: t(c.name) })} title={t("Edit")} onClick={() => setDialog({ type: "edit", child: c })}><Icon name="edit" size={17} /></button>}
              <button className="pp-icon pp-icon--danger" aria-label={t("Remove {name}", { name: t(c.name) })} title={t("Remove")} onClick={() => setDialog({ type: "remove", child: c })}><Icon name="trash" size={17} /></button>
            </div>
          </article>
        ))}
      </div>
      {dialog?.type === "add" && (real ? <LinkChild onClose={() => setDialog(null)} /> : <ChildForm onClose={() => setDialog(null)} />)}
      {dialog?.type === "edit" && <ChildForm child={dialog.child} onClose={() => setDialog(null)} />}
      {dialog?.type === "remove" && <RemoveChild child={dialog.child} onClose={() => setDialog(null)} />}
    </div>
  );
}
