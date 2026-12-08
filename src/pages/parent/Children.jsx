import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Icon from "../../components/Icon.jsx";
import Modal from "./Modal.jsx";
import { categories } from "../../data/categories.js";
import { useFamily, addChild, updateChild, removeChild } from "../../lib/family.js";
import { Avatar, minutes, weekTotal, className, classRange, avgProgress } from "./shared.jsx";

function ChildForm({ child, onClose }) {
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
    <Modal title={child ? "Edit child" : "Add a child"} onClose={onClose}>
      <form className="pp-form" onSubmit={save}>
        <label>Child's name<input autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="Full name" required /></label>
        <label>Class
          <select value={classSlug} onChange={(e) => setClassSlug(e.target.value)}>
            {categories.map((c) => <option key={c.slug} value={c.slug}>{c.en} ({c.range})</option>)}
          </select>
        </label>
        <label>School or college <small>(optional)</small><input value={school} onChange={(e) => setSchool(e.target.value)} placeholder="School or college" /></label>
        {!child && <p className="pp-form__note">Your child will log in with their own student account. In this demo the child is linked right away.</p>}
        <button className="btn btn--primary" type="submit">{child ? "Save changes" : "Add child"}</button>
      </form>
    </Modal>
  );
}

function RemoveChild({ child, onClose }) {
  return (
    <Modal title="Remove child?" onClose={onClose}>
      <p className="pp-confirm"><strong>{child.name}</strong> will be unlinked from your parent account. Your payment history stays.</p>
      <div className="pp-confirm__act">
        <button className="btn btn--ghost" onClick={onClose}>Cancel</button>
        <button className="btn btn--danger" onClick={() => { removeChild(child.id); onClose(); }}>Remove</button>
      </div>
    </Modal>
  );
}

export default function Children() {
  const { children } = useFamily();
  const [dialog, setDialog] = useState(null); // { type: "add" | "edit" | "remove", child? }

  return (
    <div className="sp-page pp-page">
      <header className="sp-sec">
        <h1>My children</h1>
        <button className="btn btn--primary sp-btn-sm" onClick={() => setDialog({ type: "add" })}><Icon name="plus" size={16} /> Add child</button>
      </header>

      {children.length === 0 && (
        <div className="sp-card sp-empty"><p>No child linked yet. Add your child to see their progress and buy courses.</p><button className="btn btn--primary" onClick={() => setDialog({ type: "add" })}>Add child</button></div>
      )}
      <div className="sp-list">
        {children.map((c) => (
          <article key={c.id} className="sp-card pp-row">
            <Avatar name={c.name} size={56} />
            <div className="pp-row__body">
              <h3>{c.name}</h3>
              <p className="sp-course__sub">{className(c)} ({classRange(c)}) · {c.school || "School not added"}</p>
              <p className="sp-course__sub">{c.enrolled.length} courses · {minutes(weekTotal(c))} this week · {avgProgress(c)}% average progress</p>
            </div>
            <div className="pp-row__act">
              <Link to={`/parent/children/${c.id}`} className="btn btn--ghost sp-btn-sm"><Icon name="eye" size={16} />Monitor</Link>
              <Link to={`/parent/courses?child=${c.id}`} className="btn btn--primary sp-btn-sm">Buy a course</Link>
              <button className="pp-icon" aria-label={`Edit ${c.name}`} title="Edit" onClick={() => setDialog({ type: "edit", child: c })}><Icon name="edit" size={17} /></button>
              <button className="pp-icon pp-icon--danger" aria-label={`Remove ${c.name}`} title="Remove" onClick={() => setDialog({ type: "remove", child: c })}><Icon name="trash" size={17} /></button>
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
