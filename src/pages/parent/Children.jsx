import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Icon from "../../components/Icon.jsx";
import Modal from "./Modal.jsx";
import { categories } from "../../data/categories.js";
import { useFamily, addChild, updateChild, removeChild } from "../../lib/family.js";
import { Avatar, weekTotal, avgProgress } from "./shared.jsx";
import { useI18n } from "../../i18n/index.jsx";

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
  const { children } = useFamily();
  const [dialog, setDialog] = useState(null); // { type: "add" | "edit" | "remove", child? }

  return (
    <div className="sp-page pp-page">
      <header className="sp-sec">
        <h1>{t("My children")}</h1>
        <button className="btn btn--primary sp-btn-sm" onClick={() => setDialog({ type: "add" })}><Icon name="plus" size={16} /> {t("Add child")}</button>
      </header>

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
              <button className="pp-icon" aria-label={t("Edit {name}", { name: t(c.name) })} title={t("Edit")} onClick={() => setDialog({ type: "edit", child: c })}><Icon name="edit" size={17} /></button>
              <button className="pp-icon pp-icon--danger" aria-label={t("Remove {name}", { name: t(c.name) })} title={t("Remove")} onClick={() => setDialog({ type: "remove", child: c })}><Icon name="trash" size={17} /></button>
            </div>
          </article>
        ))}
      </div>
      {dialog?.type === "add" && <ChildForm onClose={() => setDialog(null)} />}
      {dialog?.type === "edit" && <ChildForm child={dialog.child} onClose={() => setDialog(null)} />}
      {dialog?.type === "remove" && <RemoveChild child={dialog.child} onClose={() => setDialog(null)} />}
    </div>
  );
}
