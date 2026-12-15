import { useState } from "react";
import { Link } from "react-router-dom";
import CancelCourse from "./CancelCourse.jsx";
import { useFamily, respondCancel } from "../../lib/family.js";
import { useCourses } from "../../lib/catalog.js";
import { useI18n } from "../../i18n/index.jsx";

export default function Payments() {
  const { t, num, price, date } = useI18n();
  const courses = useCourses();
  const { children, purchases, cancelRequests } = useFamily();
  const [busyId, setBusyId] = useState("");
  const [err, setErr] = useState("");
  const answer = async (id, accept) => {
    setBusyId(id); setErr("");
    const res = await respondCancel(id, accept);
    setBusyId("");
    if (res?.error) setErr(res.error);
  };
  const [cancelling, setCancelling] = useState(null); // { child, course }
  const spent = purchases.reduce((a, p) => a + p.price, 0);

  return (
    <div className="sp-page pp-page">
      <header className="sp-sec"><h1>{t("Payments")}</h1></header>

      <div className="sp-tiles pp-tiles2">
        <div className="sp-card sp-tile"><strong>{`৳${num(spent)}`}</strong><small>{t("Total spent")}</small></div>
        <div className="sp-card sp-tile"><strong>{num(purchases.length)}</strong><small>{t("Courses bought")}</small></div>
      </div>

      {cancelRequests.length > 0 && (
        <section className="sp-card pp-pay-list pp-asks">
          <h3>{t("Cancel requests")}</h3>
          <p className="pp-form__note">{t("Your child asked to cancel these courses. The course stays until you approve.")}</p>
          {err && <p className="am__err" role="alert">{t(err)}</p>}
          <ul>
            {cancelRequests.map((r) => {
              const course = courses.find((c) => c.id === r.courseId);
              return (
                <li key={r.id}>
                  <div><strong>{course ? t(course.title) : ""}</strong><small>{t("{name} asked on {when}", { name: t(r.student.name).split(" ")[0], when: date(r.date) })}</small></div>
                  <div className="pp-asks__act">
                    <button className="btn btn--ghost sp-btn-sm" disabled={busyId === r.id} onClick={() => answer(r.id, false)}>{t("Keep course")}</button>
                    <button className="btn btn--danger sp-btn-sm" disabled={busyId === r.id} onClick={() => answer(r.id, true)}>{t("Approve cancel")}</button>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {purchases.length === 0 ? (
        <div className="sp-card sp-empty"><p>{t("You have not bought a course yet.")}</p><Link to="/parent/courses" className="btn btn--primary">{t("Browse courses")}</Link></div>
      ) : (
        <section className="sp-card pp-pay-list">
          <h3>{t("Purchase history")}</h3>
          <ul>
            {purchases.map((p) => {
              const course = courses.find((c) => c.id === p.courseId);
              const kid = children.find((c) => c.id === p.childId);
              return (
                <li key={p.id}>
                  <div><strong>{course && t(course.title)}</strong><small>{t("For {name} · {when}", { name: kid ? t(kid.name) : t("a removed child"), when: date(p.date) })}</small></div>
                  <div className="pp-pay-list__end">
                    <b>{price(p.price)}</b>
                    {course && kid && <button className="pp-cancel" onClick={() => setCancelling({ child: kid, course })}>{t("Cancel course")}</button>}
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      )}
      {cancelling && <CancelCourse child={cancelling.child} course={cancelling.course} onClose={() => setCancelling(null)} />}
    </div>
  );
}
