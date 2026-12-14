import { useState } from "react";
import { Link } from "react-router-dom";
import Icon from "../../components/Icon.jsx";
import NoticeModal from "../../components/NoticeModal.jsx";
import { Avatar } from "../parent/shared.jsx";
import { useSession } from "../../lib/session.js";
import { useTeacher } from "../../lib/teacher.js";
import { useNotices, markRead, nt, nd } from "../../lib/notices.js";
import { useI18n } from "../../i18n/index.jsx";

const greetingKey = () => {
  const h = new Date().getHours();
  return h < 5 ? "Good night" : h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : h < 21 ? "Good evening" : "Good night";
};

export default function Overview() {
  const user = useSession();
  const { t, num, price, date, cn, isBn } = useI18n();
  const { courses, enrollments, students, revenue } = useTeacher();
  const notices = useNotices();
  const [shown, setShown] = useState(null); // a notice opened in full
  if (!user) return null;
  const unread = notices.filter((n) => n.unread).length;
  const now = new Date();
  const weekAgo = now.getTime() - 7 * 864e5;
  const thisWeek = enrollments.filter((e) => new Date(e.date).getTime() >= weekAgo).length;
  const stats = [
    ["book", "blue", num(courses.length), t("Courses")],
    ["users", "violet", num(students.length), t("Students")],
    ["receipt", "orange", num(enrollments.length), t("Enrollments")],
    ["wallet", "teal", `৳${num(revenue)}`, t("Total sales")],
  ];
  const open = (n) => { markRead(n); setShown(n); };

  return (
    <div className="sp-dash tp-dash">
      <section className="tp-hero">
        <div className="tp-hero__txt">
          <p className="tp-hero__eyebrow"><i aria-hidden="true" />{t(greetingKey())}</p>
          <h1>{t(user.name)}</h1>
          <p className="tp-hero__sub">{t("Make courses, see who joined, and send updates to your students from one place.")}</p>
          <div className="pp-hero__act">
            <Link to="/teacher/courses" className="btn btn--primary">{courses.length ? t("Manage courses") : t("Add your first course")}</Link>
            <Link to="/teacher/announce" className="btn pp-btn-light">{t("Message students")}</Link>
          </div>
        </div>
        <aside className="tp-hero__panel" aria-label={t("Today")}>
          <small>{now.toLocaleDateString(isBn ? "bn-BD" : "en-GB", { weekday: "long" })}</small>
          <strong>{date(now.toISOString())}</strong>
          <ul>
            <li><b>{num(thisWeek)}</b><span>{t("Enrollments this week")}</span></li>
            <li><b>{num(unread)}</b><span>{t("Unread notices")}</span></li>
          </ul>
        </aside>
      </section>

      <section className="sp-stats" aria-label={t("Teaching summary")}>
        {stats.map(([ic, tone, v, l]) => (
          <div key={l} className={`sp-card sp-stat tp-stat is-${tone}`}>
            <div><small>{l}</small><strong>{v}</strong></div>
            <span className={`sp-ico tone-${tone}`}><Icon name={ic} size={20} /></span>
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
                    <span className="tp-mini__main"><span className="tp-mini__ico"><Icon name="book" size={16} /></span><Link to={`/teacher/courses/${c.id}`}>{t(c.title)}</Link> <small>{cn(c.category)}</small></span>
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
                    <span className="tp-mini__main"><Avatar name={t(e.student.name)} size={32} /><Link to={`/teacher/students/${e.student.id}`} className="tp-name">{t(e.student.name)}</Link> <small>{t(e.course.title)}</small></span>
                    <small>{date(e.date)}</small>
                    <strong>{price(e.price)}</strong>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>

        <aside className="sp-col sp-col--side">
          <section id="notices">
            <header className="sp-sec"><h2>{t("Notices")} {unread > 0 && <span className="sp-badge">{unread}</span>}</h2><Link to="/teacher/notices" className="sp-link">{t("View all")} <Icon name="right" size={14} /></Link></header>
            <div className="sp-card sp-notices tp-notices">
              {notices.length === 0 && <p className="pp-empty">{t("No notices yet.")}</p>}
              {notices.slice(0, 4).map((n) => (
                <button type="button" key={n.id} className="sp-notice" onClick={() => open(n)}>
                  <h4>{n.unread && <i />}{nt(t, n, "title")}</h4>
                  <p>{nt(t, n, "body")}</p>
                  <small>{nd(t, date, n)}</small>
                </button>
              ))}
            </div>
          </section>
        </aside>
      </div>
      {shown && <NoticeModal notice={shown} role="teacher" onClose={() => setShown(null)} />}
    </div>
  );
}
