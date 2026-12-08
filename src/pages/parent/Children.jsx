import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Icon from "../../components/Icon.jsx";
import Modal from "./Modal.jsx";
import { categories } from "../../data/categories.js";
import { useFamily, addChild } from "../../lib/family.js";
import { Avatar, minutes, weekTotal, className, classRange, avgProgress } from "./shared.jsx";

function AddChild({ onClose }) {
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [classSlug, setClassSlug] = useState("ssc");
  const [school, setSchool] = useState("");
  const save = (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    const id = addChild({ name: name.trim(), classSlug, school: school.trim() });
    onClose();
    navigate(`/parent/children/${id}`);
  };
  return (
    <Modal title="Add a child" onClose={onClose}>
      <form className="pp-form" onSubmit={save}>
        <label>Child's name<input autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="Full name" required /></label>
        <label>Class
          <select value={classSlug} onChange={(e) => setClassSlug(e.target.value)}>
            {categories.map((c) => <option key={c.slug} value={c.slug}>{c.en} ({c.range})</option>)}
          </select>
        </label>
        <label>School or college <small>(optional)</small><input value={school} onChange={(e) => setSchool(e.target.value)} placeholder="School or college" /></label>
        <p className="pp-form__note">Your child will log in with their own student account. In this demo the child is linked right away.</p>
        <button className="btn btn--primary" type="submit">Add child</button>
      </form>
    </Modal>
  );
}

export default function Children() {
  const { children } = useFamily();
  const [adding, setAdding] = useState(false);

  return (
    <div className="sp-page pp-page">
      <header className="sp-sec">
        <h1>My children</h1>
        <button className="btn btn--primary sp-btn-sm" onClick={() => setAdding(true)}><Icon name="plus" size={16} /> Add child</button>
      </header>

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
              <Link to={`/parent/children/${c.id}`} className="btn btn--ghost sp-btn-sm"><Icon name="eye" size={16} />&nbsp;Monitor</Link>
              <Link to={`/parent/courses?child=${c.id}`} className="btn btn--primary sp-btn-sm">Buy a course</Link>
            </div>
          </article>
        ))}
      </div>
      {adding && <AddChild onClose={() => setAdding(false)} />}
    </div>
  );
}
