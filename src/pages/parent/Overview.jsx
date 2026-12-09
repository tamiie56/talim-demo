import { Link } from "react-router-dom";
import Icon from "../../components/Icon.jsx";
import { useSession } from "../../lib/session.js";
import { useFamily } from "../../lib/family.js";
import { useNotices, nt, nd } from "../../lib/notices.js";
import { Avatar, weekTotal, activeDays, avgProgress, summary } from "./shared.jsx";
import { useI18n } from "../../i18n/index.jsx";

const greetingKey = () => {
  const h = new Date().getHours();
  return h < 5 ? "Good night" : h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : h < 21 ? "Good evening" : "Good night";
};

export default function Overview() {
  const user = useSession();
  const { t, num, dur, price, date, cn } = useI18n();
  const { children, purchases } = useFamily();
  const notices = useNotices();
  if (!user) return null;
  const unread = notices.filter((n) => n.unread).length;
  const spent = purchases.reduce((a, p) => a + p.price, 0);
  const totalWeek = children.reduce((a, c) => a + weekTotal(c), 0);
  const courseCount = children.reduce((a, c) => a + c.enrolled.length, 0);
  const stats = [
    ["users", "blue", num(children.length), t("Children linked")],
    ["clock", "violet", dur(totalWeek), t("Studied this week")],
    ["book", "amber", num(courseCount), t("Active courses")],
    ["wallet", "green", `৳${num(spent)}`, t("Spent on courses")],
  ];

  return (
    <div className="sp-dash">
      <section className="pp-hero">
        <p className="sp-hero__eyebrow">{t(greetingKey())}</p>
        <h1>{t(user.name)}</h1>
        <p className="pp-hero__sub">{t("Keep an eye on how your children are studying, and buy courses for them from one place.")}</p>
        <div className="pp-hero__act">
          <Link to="/parent/courses" className="btn btn--primary">{t("Buy a course")}</Link>
          <Link to="/parent/children" className="btn pp-btn-light">{t("Manage children")}</Link>
        </div>
      </section>

      <section className="sp-stats" aria-label={t("Family summary")}>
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
            <header className="sp-sec"><h2>{t("Your children")}</h2><Link to="/parent/children" className="sp-link">{t("Manage")} <Icon name="right" size={14} /></Link></header>
            {children.length === 0 && (
              <div className="sp-card sp-empty"><p>{t("No child linked yet.")}</p><Link to="/parent/children" className="btn btn--primary">{t("Add child")}</Link></div>
            )}
            <div className="pp-kids">
              {children.map((c) => (
                <article key={c.id} className="sp-card pp-kid">
                  <div className="pp-kid__head">
                    <Avatar name={t(c.name)} />
                    <div><h3>{t(c.name)}</h3><p>{cn(c.classSlug)} · {t(c.school || "School not added")}</p></div>
                  </div>
                  <p className="pp-kid__note">{summary(c, t, dur)}</p>
                  <div className="pp-kid__nums">
                    <div><strong>{dur(weekTotal(c))}</strong><small>{t("This week")}</small></div>
                    <div><strong>{num(activeDays(c))}/{num(7)}</strong><small>{t("Active days")}</small></div>
                    <div><strong>{num(avgProgress(c))}%</strong><small>{t("Avg. progress")}</small></div>
                  </div>
                  <div className="pp-kid__foot">
                    <small>{t("Last active: {when}", { when: t(c.lastActive) })}</small>
                    <Link to={`/parent/children/${c.id}`} className="sp-link sp-link--strong">{t("View report")} <Icon name="right" size={14} /></Link>
                  </div>
                </article>
              ))}
            </div>
          </section>

          {purchases.length > 0 && (
            <section>
              <header className="sp-sec"><h2>{t("Recent purchases")}</h2><Link to="/parent/payments" className="sp-link">{t("All payments")} <Icon name="right" size={14} /></Link></header>
              <div className="sp-card pp-mini">
                {purchases.slice(0, 3).map((p) => {
                  const kid = children.find((c) => c.id === p.childId);
                  const course = kid?.enrolled.find((e) => e.course.id === p.courseId)?.course;
                  return (
                    <div key={p.id}><span>{course && t(course.title)} <small>{t("for {name}", { name: kid ? t(kid.name).split(" ")[0] : "" })}</small></span><strong>{price(p.price)}</strong><small>{date(p.date)}</small></div>
                  );
                })}
              </div>
            </section>
          )}
        </div>

        <aside className="sp-col sp-col--side">
          <section className="sp-card sp-notices" id="notices">
            <header className="sp-sec sp-sec--tight"><h3>{t("Notices")} {unread > 0 && <span className="sp-badge">{unread}</span>}</h3><Link to="/parent/notices" className="sp-link">{t("View all")} <Icon name="right" size={14} /></Link></header>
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
