import { Link } from "react-router-dom";
import Icon from "../../components/Icon.jsx";
import { useTeacher } from "../../lib/teacher.js";
import { useI18n } from "../../i18n/index.jsx";

// Sales of the teacher's courses (what students paid). Payouts and Talim's share are not part of this demo.
export default function Earnings() {
  const { t, num, price, date } = useI18n();
  const { courses, enrollments, revenue } = useTeacher();

  return (
    <div className="sp-page pp-page">
      <header className="sp-sec"><h1>{t("Earnings")}</h1></header>

      <div className="sp-tiles pp-tiles2">
        <div className="sp-card sp-tile tp-tile--hero"><span className="sp-ico"><Icon name="wallet" size={20} /></span><div><strong>{`৳${num(revenue)}`}</strong><small>{t("Total sales")}</small></div></div>
        <div className="sp-card sp-tile"><span className="sp-ico"><Icon name="receipt" size={20} /></span><div><strong>{num(enrollments.length)}</strong><small>{t("Enrollments")}</small></div></div>
      </div>

      {enrollments.length === 0 ? (
        <div className="sp-card sp-empty"><p>{t("No sales yet. When a student joins one of your courses it shows up here.")}</p><Link to="/teacher/courses" className="btn btn--primary">{t("My courses")}</Link></div>
      ) : (
        <div className="pp-two">
          <section className="sp-card pp-pay-list">
            <h3>{t("By course")}</h3>
            <ul>
              {courses.map((c) => (
                <li key={c.id}><div><strong>{t(c.title)}</strong><small>{t(c.students === 1 ? "{n} student" : "{n} students", { n: num(c.students) })}</small></div><b>{`৳${num(c.revenue)}`}</b></li>
              ))}
            </ul>
          </section>
          <section className="sp-card pp-pay-list">
            <h3>{t("Recent sales")}</h3>
            <ul>
              {enrollments.slice(0, 20).map((e) => (
                <li key={e.id}><div><strong>{t(e.course.title)}</strong><small>{t("{name} · {when}", { name: t(e.student.name), when: date(e.date) })}</small></div><b>{price(e.price)}</b></li>
              ))}
            </ul>
          </section>
        </div>
      )}
    </div>
  );
}
