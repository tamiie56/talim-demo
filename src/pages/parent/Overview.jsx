import { Link } from "react-router-dom";
import Icon from "../../components/Icon.jsx";
import { useSession } from "../../lib/session.js";
import { useFamily, useNotices } from "../../lib/family.js";
import { Avatar, minutes, weekTotal, activeDays, className, avgProgress, summary, fmtDate } from "./shared.jsx";

const greeting = () => {
  const h = new Date().getHours();
  return h < 5 ? "Good night" : h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : h < 21 ? "Good evening" : "Good night";
};

export default function Overview() {
  const user = useSession();
  const { children, purchases } = useFamily();
  const notices = useNotices();
  if (!user) return null;
  const unread = notices.filter((n) => n.unread).length;
  const spent = purchases.reduce((a, p) => a + p.price, 0);
  const totalWeek = children.reduce((a, c) => a + weekTotal(c), 0);
  const courseCount = children.reduce((a, c) => a + c.enrolled.length, 0);
  const stats = [
    ["users", "blue", String(children.length), "Children linked"],
    ["clock", "violet", minutes(totalWeek), "Studied this week"],
    ["book", "amber", String(courseCount), "Active courses"],
    ["wallet", "green", `৳${spent.toLocaleString("en-IN")}`, "Spent on courses"],
  ];

  return (
    <div className="sp-dash">
      <section className="pp-hero">
        <p className="sp-hero__eyebrow">{greeting()}</p>
        <h1>{user.name}</h1>
        <p className="pp-hero__sub">Keep an eye on how your children are studying, and buy courses for them from one place.</p>
        <div className="pp-hero__act">
          <Link to="/parent/courses" className="btn btn--primary">Buy a course</Link>
          <Link to="/parent/children" className="btn pp-btn-light">Manage children</Link>
        </div>
      </section>

      <section className="sp-stats" aria-label="Family summary">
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
            <header className="sp-sec"><h2>Your children</h2><Link to="/parent/children" className="sp-link">Manage <Icon name="right" size={14} /></Link></header>
            {children.length === 0 && (
              <div className="sp-card sp-empty"><p>No child linked yet.</p><Link to="/parent/children" className="btn btn--primary">Add child</Link></div>
            )}
            <div className="pp-kids">
              {children.map((c) => (
                <article key={c.id} className="sp-card pp-kid">
                  <div className="pp-kid__head">
                    <Avatar name={c.name} />
                    <div><h3>{c.name}</h3><p>{className(c)} · {c.school || "School not added"}</p></div>
                  </div>
                  <p className="pp-kid__note">{summary(c)}</p>
                  <div className="pp-kid__nums">
                    <div><strong>{minutes(weekTotal(c))}</strong><small>This week</small></div>
                    <div><strong>{activeDays(c)}/7</strong><small>Active days</small></div>
                    <div><strong>{avgProgress(c)}%</strong><small>Avg. progress</small></div>
                  </div>
                  <div className="pp-kid__foot">
                    <small>Last active: {c.lastActive}</small>
                    <Link to={`/parent/children/${c.id}`} className="sp-link sp-link--strong">View report <Icon name="right" size={14} /></Link>
                  </div>
                </article>
              ))}
            </div>
          </section>

          {purchases.length > 0 && (
            <section>
              <header className="sp-sec"><h2>Recent purchases</h2><Link to="/parent/payments" className="sp-link">All payments <Icon name="right" size={14} /></Link></header>
              <div className="sp-card pp-mini">
                {purchases.slice(0, 3).map((p) => {
                  const kid = children.find((c) => c.id === p.childId);
                  const course = kid?.enrolled.find((e) => e.course.id === p.courseId)?.course;
                  return (
                    <div key={p.id}><span>{course?.title} <small>for {kid?.name.split(" ")[0]}</small></span><strong>{p.price === 0 ? "Free" : `৳${p.price.toLocaleString("en-IN")}`}</strong><small>{fmtDate(p.date)}</small></div>
                  );
                })}
              </div>
            </section>
          )}
        </div>

        <aside className="sp-col sp-col--side">
          <section className="sp-card sp-notices" id="notices">
            <header className="sp-sec sp-sec--tight"><h3>Notices {unread > 0 && <span className="sp-badge">{unread}</span>}</h3><Link to="/parent/notices" className="sp-link">View all <Icon name="right" size={14} /></Link></header>
            {notices.slice(0, 3).map((n) => (
              <article key={n.id} className="sp-notice">
                <h4>{n.unread && <i />}{n.title}</h4>
                <p>{n.body}</p>
                <small>{n.date}</small>
              </article>
            ))}
          </section>
        </aside>
      </div>
    </div>
  );
}
