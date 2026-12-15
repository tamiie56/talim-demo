import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import Icon from "../../components/Icon.jsx";
import Modal from "./Modal.jsx";
import CategoryArt from "../../components/CategoryArt.jsx";
import { useCourses } from "../../lib/catalog.js";
import { getCategory } from "../../data/categories.js";
import { useFamily, buyCourse } from "../../lib/family.js";
import { Avatar } from "./shared.jsx";
import CancelCourse from "./CancelCourse.jsx";
import "../../auth.css";
import { useI18n } from "../../i18n/index.jsx";

const METHODS = ["bKash", "Nagad", "Card"];

function Checkout({ child, course, onClose }) {
  const { t, price } = useI18n();
  const [method, setMethod] = useState("bKash");
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const free = course.price === 0;
  const pay = async () => {
    if (busy) return;
    setBusy(true); setErr("");
    const res = await buyCourse(child.id, course.id, course.price); // real accounts: the server answers { ok } or { error }
    setBusy(false);
    if (res?.error) { setErr(res.error); return; }
    setDone(true);
  };
  const first = t(child.name).split(" ")[0];

  if (done) {
    return (
      <Modal title={t("Course added")} onClose={onClose}>
        <div className="pp-done">
          <span className="sp-ico tone-green sp-ico--lg"><Icon name="check" size={28} /></span>
          <p>{t("{course} is now in {name}'s account.", { course: t(course.title), name: first })}</p>
          <div className="pp-done__act">
            <Link to={`/parent/children/${child.id}`} className="btn btn--ghost" onClick={onClose}>{t("View {name}'s report", { name: first })}</Link>
            <button className="btn btn--primary" onClick={onClose}>{t("Keep browsing")}</button>
          </div>
        </div>
      </Modal>
    );
  }
  return (
    <Modal title={free ? t("Enroll for free") : t("Confirm purchase")} onClose={onClose}>
      <div className="pp-order">
        <div><small>{t("Course")}</small><strong>{t(course.title)}</strong></div>
        <div><small>{t("For")}</small><strong>{t(child.name)}</strong></div>
        <div><small>{t("Total")}</small><strong>{price(course.price)}</strong></div>
      </div>
      {!free && (
        <fieldset className="pp-pay">
          <legend>{t("Pay with")}</legend>
          {METHODS.map((m) => (
            <label key={m} className={method === m ? "is-on" : ""}><input type="radio" name="m" checked={method === m} onChange={() => setMethod(m)} />{m}</label>
          ))}
        </fieldset>
      )}
      <p className="pp-form__note">{t("Demo only: no real payment is taken.")}</p>
      {err && <p className="am__err" role="alert">{t(err)}</p>}
      <button className="btn btn--primary pp-wide" onClick={pay} disabled={busy}>{free ? t("Enroll") : t("Pay {amount}", { amount: price(course.price) })}</button>
    </Modal>
  );
}

export default function BuyCourses() {
  const { t, num, price, cn } = useI18n();
  const courses = useCourses();
  const { children } = useFamily();
  const [params, setParams] = useSearchParams();
  const childId = children.some((c) => c.id === params.get("child")) ? params.get("child") : children[0]?.id;
  const child = children.find((c) => c.id === childId);
  const [scope, setScope] = useState("class"); // "class" | "all"
  const [q, setQ] = useState("");
  const [buying, setBuying] = useState(null);
  const [cancelling, setCancelling] = useState(null);

  const owned = useMemo(() => new Set(child ? child.enrolled.map((e) => e.course.id) : []), [child]);
  const list = useMemo(() => {
    if (!child) return [];
    const term = q.trim().toLowerCase();
    return courses.filter((c) =>
      (scope === "all" || c.category === child.classSlug) &&
      (!term || `${c.title} ${c.teacher} ${t(c.title)} ${t(c.teacher)}`.toLowerCase().includes(term)));
  }, [child, scope, q, t]);

  if (!child) {
    return (
      <div className="sp-page pp-page">
        <header className="sp-sec"><h1>{t("Buy courses")}</h1></header>
        <div className="sp-card sp-empty"><p>{t("Add a child first, then you can buy courses for them.")}</p><Link to="/parent/children" className="btn btn--primary">{t("Add child")}</Link></div>
      </div>
    );
  }
  const first = t(child.name).split(" ")[0];

  return (
    <div className="sp-page pp-page pp-page--wide">
      <header className="sp-sec"><h1>{t("Buy courses")}</h1></header>

      <section className="sp-card pp-pick">
        <span className="pp-pick__lbl">{t("Buying for")}</span>
        <div className="pp-chips" role="tablist" aria-label={t("Choose a child")}>
          {children.map((c) => (
            <button key={c.id} role="tab" aria-selected={c.id === childId} className={c.id === childId ? "is-on" : ""} onClick={() => setParams({ child: c.id })}>
              <Avatar name={t(c.name)} size={28} />{t(c.name).split(" ")[0]}
            </button>
          ))}
        </div>
        <div className="pp-pick__tools">
          <div className="pp-seg" role="group" aria-label={t("Course list")}>
            <button className={scope === "class" ? "is-on" : ""} onClick={() => setScope("class")}>{t("For {name}", { name: cn(child.classSlug) })}</button>
            <button className={scope === "all" ? "is-on" : ""} onClick={() => setScope("all")}>{t("All courses")}</button>
          </div>
          <label className="pp-search"><Icon name="search" size={16} /><input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("Search courses or teachers")} aria-label={t("Search courses")} /></label>
        </div>
      </section>

      {list.length === 0 ? (
        <div className="sp-card sp-empty"><p>{scope === "class" ? t("No course found for {name}.", { name: cn(child.classSlug) }) : t("No course found.")}</p>
          {scope === "class" && <button className="btn btn--ghost" onClick={() => setScope("all")}>{t("Show all courses")}</button>}
        </div>
      ) : (
        <div className="pp-courses">
          {list.map((c) => {
            const cat = getCategory(c.category);
            const has = owned.has(c.id);
            return (
              <article key={c.id} className="sp-card pp-course">
                <Link to={`/courses/${c.id}`} className="pp-course__thumb" aria-label={t(c.title)}><CategoryArt cat={cat} /></Link>
                <div className="pp-course__body">
                  <span className="sp-course__cat">{cn(cat.slug)}</span>
                  <h3><Link to={`/courses/${c.id}`}>{t(c.title)}</Link></h3>
                  <p className="sp-course__sub">{c.rating > 0 ? t("{teacher} · ★ {rating} · {n} lessons", { teacher: t(c.teacher), rating: num(c.rating, 1), n: c.lessons }) : t("{teacher} · New · {n} lessons", { teacher: t(c.teacher), n: c.lessons })}</p>
                  <div className="pp-course__foot">
                    <p className="pp-price"><strong>{price(c.price)}</strong>{c.oldPrice > 0 && <s>{price(c.oldPrice)}</s>}</p>
                    {has
                      ? <span className="pp-owned-wrap"><span className="pp-owned"><Icon name="check" size={14} /> {t("{name} has this", { name: first })}</span><button className="pp-cancel" onClick={() => setCancelling(c)}>{t("Cancel course")}</button></span>
                      : <button className="btn btn--primary sp-btn-sm" onClick={() => setBuying(c)}>{c.price === 0 ? t("Enroll") : t("Buy for {name}", { name: first })}</button>}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
      {buying && <Checkout child={child} course={buying} onClose={() => setBuying(null)} />}
      {cancelling && <CancelCourse child={child} course={cancelling} onClose={() => setCancelling(null)} />}
    </div>
  );
}
