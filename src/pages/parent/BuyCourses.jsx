import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import Icon from "../../components/Icon.jsx";
import Modal from "./Modal.jsx";
import CategoryArt from "../../components/CategoryArt.jsx";
import { courses, formatPrice } from "../../data/courses.js";
import { getCategory } from "../../data/categories.js";
import { useFamily, buyCourse } from "../../lib/family.js";
import { Avatar, className } from "./shared.jsx";

const METHODS = ["bKash", "Nagad", "Card"];

function Checkout({ child, course, onClose }) {
  const [method, setMethod] = useState("bKash");
  const [done, setDone] = useState(false);
  const free = course.price === 0;
  const pay = () => { buyCourse(child.id, course.id, course.price); setDone(true); };
  const first = child.name.split(" ")[0];

  if (done) {
    return (
      <Modal title="Course added" onClose={onClose}>
        <div className="pp-done">
          <span className="sp-ico tone-green sp-ico--lg"><Icon name="check" size={28} /></span>
          <p><strong>{course.title}</strong> is now in {first}'s account.</p>
          <div className="pp-done__act">
            <Link to={`/parent/children/${child.id}`} className="btn btn--ghost" onClick={onClose}>View {first}'s report</Link>
            <button className="btn btn--primary" onClick={onClose}>Keep browsing</button>
          </div>
        </div>
      </Modal>
    );
  }
  return (
    <Modal title={free ? "Enroll for free" : "Confirm purchase"} onClose={onClose}>
      <div className="pp-order">
        <div><small>Course</small><strong>{course.title}</strong></div>
        <div><small>For</small><strong>{child.name}</strong></div>
        <div><small>Total</small><strong>{formatPrice(course.price)}</strong></div>
      </div>
      {!free && (
        <fieldset className="pp-pay">
          <legend>Pay with</legend>
          {METHODS.map((m) => (
            <label key={m} className={method === m ? "is-on" : ""}><input type="radio" name="m" checked={method === m} onChange={() => setMethod(m)} />{m}</label>
          ))}
        </fieldset>
      )}
      <p className="pp-form__note">Demo only: no real payment is taken.</p>
      <button className="btn btn--primary pp-wide" onClick={pay}>{free ? "Enroll" : `Pay ${formatPrice(course.price)}`}</button>
    </Modal>
  );
}

export default function BuyCourses() {
  const { children } = useFamily();
  const [params, setParams] = useSearchParams();
  const childId = children.some((c) => c.id === params.get("child")) ? params.get("child") : children[0]?.id;
  const child = children.find((c) => c.id === childId);
  const [scope, setScope] = useState("class"); // "class" | "all"
  const [q, setQ] = useState("");
  const [buying, setBuying] = useState(null);

  const owned = useMemo(() => new Set(child ? child.enrolled.map((e) => e.course.id) : []), [child]);
  const list = useMemo(() => {
    if (!child) return [];
    const term = q.trim().toLowerCase();
    return courses.filter((c) =>
      (scope === "all" || c.category === child.classSlug) &&
      (!term || c.title.toLowerCase().includes(term) || c.teacher.toLowerCase().includes(term)));
  }, [child, scope, q]);

  if (!child) {
    return (
      <div className="sp-page pp-page">
        <header className="sp-sec"><h1>Buy courses</h1></header>
        <div className="sp-card sp-empty"><p>Add a child first, then you can buy courses for them.</p><Link to="/parent/children" className="btn btn--primary">Add child</Link></div>
      </div>
    );
  }
  const first = child.name.split(" ")[0];

  return (
    <div className="sp-page pp-page pp-page--wide">
      <header className="sp-sec"><h1>Buy courses</h1></header>

      <section className="sp-card pp-pick">
        <span className="pp-pick__lbl">Buying for</span>
        <div className="pp-chips" role="tablist" aria-label="Choose a child">
          {children.map((c) => (
            <button key={c.id} role="tab" aria-selected={c.id === childId} className={c.id === childId ? "is-on" : ""} onClick={() => setParams({ child: c.id })}>
              <Avatar name={c.name} size={28} />{c.name.split(" ")[0]}
            </button>
          ))}
        </div>
        <div className="pp-pick__tools">
          <div className="pp-seg" role="group" aria-label="Course list">
            <button className={scope === "class" ? "is-on" : ""} onClick={() => setScope("class")}>For {className(child)}</button>
            <button className={scope === "all" ? "is-on" : ""} onClick={() => setScope("all")}>All courses</button>
          </div>
          <label className="pp-search"><Icon name="search" size={16} /><input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search courses or teachers" aria-label="Search courses" /></label>
        </div>
      </section>

      {list.length === 0 ? (
        <div className="sp-card sp-empty"><p>No course found{scope === "class" ? ` for ${className(child)}` : ""}.</p>
          {scope === "class" && <button className="btn btn--ghost" onClick={() => setScope("all")}>Show all courses</button>}
        </div>
      ) : (
        <div className="pp-courses">
          {list.map((c) => {
            const cat = getCategory(c.category);
            const has = owned.has(c.id);
            return (
              <article key={c.id} className="sp-card pp-course">
                <Link to={`/courses/${c.id}`} className="pp-course__thumb" aria-label={c.title}><CategoryArt cat={cat} /></Link>
                <div className="pp-course__body">
                  <span className="sp-course__cat">{cat.en}</span>
                  <h3><Link to={`/courses/${c.id}`}>{c.title}</Link></h3>
                  <p className="sp-course__sub">{c.teacher} · ★ {c.rating} · {c.lessons} lessons</p>
                  <div className="pp-course__foot">
                    <p className="pp-price"><strong>{formatPrice(c.price)}</strong>{c.oldPrice > 0 && <s>{formatPrice(c.oldPrice)}</s>}</p>
                    {has
                      ? <span className="pp-owned"><Icon name="check" size={14} /> {first} has this</span>
                      : <button className="btn btn--primary sp-btn-sm" onClick={() => setBuying(c)}>{c.price === 0 ? "Enroll" : `Buy for ${first}`}</button>}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
      {buying && <Checkout child={child} course={buying} onClose={() => setBuying(null)} />}
    </div>
  );
}
