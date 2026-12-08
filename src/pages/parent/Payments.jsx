import { Link } from "react-router-dom";
import { useFamily } from "../../lib/family.js";
import { courses, formatPrice } from "../../data/courses.js";
import { fmtDate } from "./shared.jsx";

export default function Payments() {
  const { children, purchases } = useFamily();
  const spent = purchases.reduce((a, p) => a + p.price, 0);

  return (
    <div className="sp-page pp-page">
      <header className="sp-sec"><h1>Payments</h1></header>

      <div className="sp-tiles pp-tiles2">
        <div className="sp-card sp-tile"><strong>{`৳${spent.toLocaleString("en-IN")}`}</strong><small>Total spent</small></div>
        <div className="sp-card sp-tile"><strong>{purchases.length}</strong><small>Courses bought</small></div>
      </div>

      {purchases.length === 0 ? (
        <div className="sp-card sp-empty"><p>You have not bought a course yet.</p><Link to="/parent/courses" className="btn btn--primary">Browse courses</Link></div>
      ) : (
        <section className="sp-card pp-pay-list">
          <h3>Purchase history</h3>
          <ul>
            {purchases.map((p) => {
              const course = courses.find((c) => c.id === p.courseId);
              const kid = children.find((c) => c.id === p.childId);
              return (
                <li key={p.id}>
                  <div><strong>{course?.title}</strong><small>For {kid?.name || "a removed child"} · {fmtDate(p.date)}</small></div>
                  <b>{formatPrice(p.price)}</b>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}
