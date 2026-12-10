import { useState } from "react";
import { Link } from "react-router-dom";
import Icon from "../../components/Icon.jsx";
import Modal from "../parent/Modal.jsx";
import { categories } from "../../data/categories.js";
import { useTeacher, createCourse, updateCourse, deleteCourse } from "../../lib/teacher.js";
import { useI18n } from "../../i18n/index.jsx";

const BLANK = { title: "", category: "ssc", description: "", price: "", oldPrice: "", lessons: "", hours: "" };

function CourseForm({ course, onClose }) {
  const { t, cn } = useI18n();
  const [f, setF] = useState(course ? { ...BLANK, ...course, oldPrice: course.oldPrice || "" } : BLANK);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setErr("");
    const res = await (course ? updateCourse({ ...f, id: course.id }) : createCourse(f));
    setBusy(false);
    if (res.error) setErr(res.error); else onClose();
  };

  return (
    <Modal title={course ? t("Edit course") : t("Add a course")} onClose={onClose}>
      <form className="pp-form tp-form" onSubmit={submit} noValidate>
        <label>{t("Course title")}<input value={f.title} onChange={set("title")} maxLength={100} placeholder={t("e.g. SSC Physics (Class 9–10)")} autoFocus /></label>
        <label>{t("Category")}
          <select value={f.category} onChange={set("category")}>{categories.map((c) => <option key={c.slug} value={c.slug}>{cn(c.slug)}</option>)}</select>
        </label>
        <label>{t("About this course")}<textarea rows={3} value={f.description} onChange={set("description")} maxLength={1000} placeholder={t("What will students learn?")} /></label>
        <div className="tp-two">
          <label>{t("Price (৳)")}<input type="number" min="0" inputMode="numeric" value={f.price} onChange={set("price")} placeholder="1500" /><small>{t("Use 0 for a free course.")}</small></label>
          <label>{t("Old price (৳)")}<input type="number" min="0" inputMode="numeric" value={f.oldPrice} onChange={set("oldPrice")} placeholder={t("Optional")} /></label>
          <label>{t("Lessons")}<input type="number" min="1" inputMode="numeric" value={f.lessons} onChange={set("lessons")} placeholder="40" /></label>
          <label>{t("Hours")}<input type="number" min="1" inputMode="numeric" value={f.hours} onChange={set("hours")} placeholder="20" /></label>
        </div>
        {err && <p className="am__err" role="alert">{t(err)}</p>}
        <button className="btn btn--primary pp-wide" type="submit" disabled={busy}>{course ? t("Save changes") : t("Publish course")}</button>
      </form>
    </Modal>
  );
}

function ConfirmDelete({ course, onClose }) {
  const { t } = useI18n();
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const go = async () => {
    setBusy(true);
    const res = await deleteCourse(course.id);
    setBusy(false);
    if (res.error) setErr(res.error); else onClose();
  };
  return (
    <Modal title={t("Delete this course?")} onClose={onClose}>
      <p className="pp-form__note">{t("“{title}” will be removed from Talim. This cannot be undone.", { title: t(course.title) })}</p>
      {err && <p className="am__err" role="alert">{t(err)}</p>}
      <div className="pp-done__act" style={{ marginTop: 14 }}>
        <button className="btn btn--ghost" onClick={onClose}>{t("Cancel")}</button>
        <button className="btn btn--primary" onClick={go} disabled={busy}>{t("Delete")}</button>
      </div>
    </Modal>
  );
}

export default function Courses() {
  const { t, num, price, cn } = useI18n();
  const { courses } = useTeacher();
  const [form, setForm] = useState(null); // null | "new" | course
  const [del, setDel] = useState(null);

  return (
    <div className="sp-page pp-page">
      <header className="sp-sec">
        <h1>{t("My courses")}</h1>
        <button className="btn btn--primary sp-btn-sm" onClick={() => setForm("new")}><Icon name="plus" size={16} /> {t("Add a course")}</button>
      </header>

      {courses.length === 0 ? (
        <div className="sp-card sp-empty"><p>{t("You have not added a course yet. Courses you add show on the Talim course list for everyone.")}</p><button className="btn btn--primary" onClick={() => setForm("new")}>{t("Add your first course")}</button></div>
      ) : (
        <div className="sp-list">
          {courses.map((c) => (
            <article key={c.id} className="sp-card tp-course">
              <div className="tp-course__body">
                <span className="sp-course__cat">{cn(c.category)}</span>
                <h3><Link to={`/courses/${c.id}`}>{t(c.title)}</Link></h3>
                <p className="tp-course__meta">{t("{lessons} lessons · {hours} hours", { lessons: num(c.lessons), hours: num(c.hours) })} · <b>{price(c.price)}</b>{c.oldPrice > 0 && <> <s>{price(c.oldPrice)}</s></>}</p>
              </div>
              <div className="tp-course__nums">
                <div><strong>{num(c.students)}</strong><small>{t("Students")}</small></div>
                <div><strong>{`৳${num(c.revenue)}`}</strong><small>{t("Sales")}</small></div>
              </div>
              <div className="pp-row__act">
                <Link to={`/teacher/courses/${c.id}`} className="btn btn--primary sp-btn-sm">{t("Open")}</Link>
                <button className="btn btn--ghost sp-btn-sm" onClick={() => setForm(c)}><Icon name="edit" size={15} /> {t("Edit")}</button>
                <button className="btn btn--ghost sp-btn-sm" onClick={() => setDel(c)}><Icon name="trash" size={15} /> {t("Delete")}</button>
              </div>
            </article>
          ))}
        </div>
      )}

      {form && <CourseForm course={form === "new" ? null : form} onClose={() => setForm(null)} />}
      {del && <ConfirmDelete course={del} onClose={() => setDel(null)} />}
    </div>
  );
}
