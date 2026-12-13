import { Link } from "react-router-dom";
import Icon from "../../components/Icon.jsx";
import { useSession } from "../../lib/session.js";
import { useTeacher } from "../../lib/teacher.js";
import { useNotices, nt, nd } from "../../lib/notices.js";
import { useI18n } from "../../i18n/index.jsx";

const greetingKey = () => {
  const h = new Date().getHours();
  return h < 5 ? "Good night" : h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : h < 21 ? "Good evening" : "Good night";
};

export default function Overview() {
  const user = useSession();
  const { t, num, price, date, cn } = useI18n();
  const { courses, enrollments, students, revenue } = useTeacher();
  const notices = useNotices();
  if (!user) return null;
  const unread = notices.filter((n) => n.unread).length;
  const stats = [
    ["book", "blue", num(courses.length), t("Courses")],
    ["users", "violet", num(students.length), t("Students")],
    ["receipt", "amber", num(enrollments.length), t("Enrollments")],
    ["wallet", "green", `৳${num(revenue)}`, t("Total sales")],
  ];

  return (
    <div className="sp-dash">
      <section className="pp-hero">
        <p className="sp-hero__eyebrow">{t(greetingKey())}</p>
        <h1>{t(user.name)}</h1>
        <p className="pp-hero__sub">{t("Make courses, see who joined, and send updates to your students from one place.")}</p>
        <div className="pp-hero__act">
          <Link to="/teacher/courses" className="btn btn--primary">{courses.length ? t("Manage courses") : t("Add your first course")}</Link>
          <Link to="/teacher/announce" className="btn pp-btn-light">{t("Message students")}</Link>
        </div>
      </section>

      <section className="sp-stats" aria-label={t("Teaching summary")}>
        {stats.map(([ic, tone, v, l]) => (
          <div key={l} className="sp-card sp-stat">
            <span className={`sp-ico tone-${tone}`}><Icon name={ic} size={20} /></span>
            <div><strong>{v}</strong><small>{l}</small></div>
          </div>
        ))}
      </section>

      <div className="sp-grid">
        <div className="sp-col">
          <section>
            <header className="sp-sec"><h2>{t("Your courses")}</h2><Link to="/teacher/courses" className="sp-link">{t("Manage")} <Icon name="right" size={14} /></Link></header>
            {courses.length === 0 ? (
              <div className="sp-card sp-empty"><p>{t("You have not added a course yet.")}</p><Link to="/teacher/courses" className="btn btn--primary">{t("Add a course")}</Link></div>
            ) : (
              <div className="sp-card tp-mini">
                {courses.slice(0, 5).map((c) => (
                  <div key={c.id}>
                    <span><Link to={`/courses/${c.id}`}>{t(c.title)}</Link> <small>{cn(c.category)}</small></span>
                    <small>{t(c.students === 1 ? "{n} student" : "{n} students", { n: num(c.students) })}</small>
                    <strong>{`৳${num(c.revenue)}`}</strong>
                  </div>
                ))}
              </div>
            )}
          </section>

          {enrollments.length > 0 && (
            <section>
              <header className="sp-sec"><h2>{t("Recent enrollments")}</h2><Link to="/teacher/students" className="sp-link">{t("All students")} <Icon name="right" size={14} /></Link></header>
              <div className="sp-card tp-mini">
                {enrollments.slice(0, 5).map((e) => (
                  <div key={e.id}>
                    <span><Link to={`/teacher/students/${e.student.id}`} className="tp-name">{t(e.student.name)}</Link> <small>{t(e.course.title)}</small></span>
                    <small>{date(e.date)}</small>
                    <strong>{price(e.price)}</strong>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>

        <aside className="sp-col sp-col--side">
          <section className="sp-card sp-notices" id="notices">
            <header className="sp-sec sp-sec--tight"><h3>{t("Notices")} {unread > 0 && <span className="sp-badge">{unread}</span>}</h3><Link to="/teacher/notices" className="sp-link">{t("View all")} <Icon name="right" size={14} /></Link></header>
            {notices.length === 0 && <p className="pp-empty">{t("No notices yet.")}</p>}
            {notices.slice(0, 3).map((n) => (
              <article key={n.id} className="sp-notice">
                <h4>{n.unread && <i />}{nt(t, n, "title")}</h4>
                <p>{nt(t, n, "body")}</p>
                <small>{nd(t, date, n)}</small>
              </article>
            ))}
          </section>
        </aside>
      </div>
    </div>
  );
}
