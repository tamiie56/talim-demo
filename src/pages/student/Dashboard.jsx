import { useState } from "react";
import { Link } from "react-router-dom";
import Icon from "../../components/Icon.jsx";
import Photo from "../../components/Photo.jsx";
import CategoryArt from "../../components/CategoryArt.jsx";
import { categories, getCategory } from "../../data/categories.js";
import { useCourses } from "../../lib/catalog.js";
import { photos } from "../../data/photos.js";
import { useSession, updateSession, setStream } from "../../lib/session.js";
import { themeFor, streamOf, hasStreams, STREAMS } from "../../data/themes.js";
import { useStudentData } from "../../lib/studentData.js";
import { useNotices, markRead, nt, nd } from "../../lib/notices.js";
import NoticeModal from "../../components/NoticeModal.jsx";
import { useStudentLinks } from "../../lib/links.js";
import ThemeArt from "../../components/ThemeArt.jsx";
import { useI18n } from "../../i18n/index.jsx";

const greetingKey = () => {
  const h = new Date().getHours();
  return h < 5 ? "Good night" : h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : h < 21 ? "Good evening" : "Good night";
};

function Welcome({ user, cat }) {
  const { t, cn, cr } = useI18n();
  const [editing, setEditing] = useState(false);
  const [school, setSchool] = useState(user.school || "");
  const save = (e) => { e.preventDefault(); updateSession({ school: school.trim() }); setEditing(false); };
  const { enrolled, prep, lessonsThisWeek } = useStudentData();
  const resume = enrolled[0];
  const theme = themeFor(user);
  const stream = streamOf(user);
  const level = 1 + Math.floor((lessonsThisWeek + prep.chapters[0]) / 3); // shown in the Class 6-8 (game) theme

  return (
    <section className="sp-hero">
      <div className="sp-hero__photo" aria-hidden="true">
        {(theme.photo || photos.categories[cat.slug]) && <Photo id={theme.photo || photos.categories[cat.slug]} w={900} eager />}
      </div>
      <div className="sp-hero__txt">
        <p className="sp-hero__eyebrow">{t(theme.hello || greetingKey())}</p>
        <h1>{t(user.name)}</h1>
        <span className="sp-hero__level">{t("Level {n}", { n: level })}</span>
        <div className="sp-hero__meta">
          <label className="sp-class">
            <span className="sr-only">{t("Your class")}</span>
            <select value={user.classSlug} onChange={(e) => updateSession({ classSlug: e.target.value })}>
              {categories.map((c) => <option key={c.slug} value={c.slug}>{cn(c.slug)} ({cr(c.slug)})</option>)}
            </select>
          </label>
          {hasStreams(user.classSlug) && (
            <label className="sp-class">
              <span className="sr-only">{t("Your group")}</span>
              <select value={stream} onChange={(e) => setStream(user, e.target.value)}>
                {!stream && <option value="" disabled>{t("Choose group")}</option>}
                {STREAMS.map((x) => <option key={x.id} value={x.id}>{t(x.label)}</option>)}
              </select>
            </label>
          )}
          {editing ? (
            <form className="sp-schoolform" onSubmit={save}>
              <input autoFocus value={school} onChange={(e) => setSchool(e.target.value)} placeholder={t("Your school or college")} aria-label={t("School or college")} />
              <button className="btn btn--primary" type="submit">{t("Save")}</button>
            </form>
          ) : (
            <button className="sp-hero__school" onClick={() => setEditing(true)}>
              <Icon name={user.school ? "cap" : "plus"} size={15} /> {user.school || t("Add your school")}
            </button>
          )}
        </div>
        {resume && (
          <Link to={`/courses/${resume.course.id}`} className="btn btn--primary sp-hero__cta">
            {t("Resume: {title}", { title: t(resume.course.title) })}
          </Link>
        )}
      </div>
    </section>
  );
}

function Stats() {
  const { t, num, dur } = useI18n();
  const { enrolled, week, prep, lessonsThisWeek } = useStudentData();
  const total = week.reduce((a, d) => a + d.min, 0);
  const items = [
    ["clock", "blue", dur(total), t("Studied this week")],
    ["layers", "violet", num(lessonsThisWeek), t("Lessons completed")],
    ["target", "green", `${num(prep.accuracy)}%`, t("Correct answers")],
    ["book", "amber", num(enrolled.length), t("Active courses")],
  ];
  return (
    <section className="sp-stats" aria-label={t("This week")}>
      {items.map(([ic, tone, v, l]) => (
        <div key={l} className="sp-card sp-stat">
          <span className={`sp-ico tone-${tone}`}><Icon name={ic} size={20} /></span>
          <div><strong>{v}</strong><small>{l}</small></div>
        </div>
      ))}
    </section>
  );
}

function CourseTile({ course, progress, last }) {
  const { t, num, price, cn } = useI18n();
  const cat = getCategory(course.category);
  return (
    <article className="sp-course">
      <Link to={`/courses/${course.id}`} className="sp-course__thumb" aria-label={t(course.title)}><CategoryArt cat={cat} /></Link>
      <div className="sp-course__body">
        <span className="sp-course__cat">{cn(cat.slug)}</span>
        <h3><Link to={`/courses/${course.id}`}>{t(course.title)}</Link></h3>
        {progress != null ? (
          <>
            <p className="sp-course__sub">{t(last)}</p>
            <div className="sp-bar" role="progressbar" aria-valuenow={progress} aria-valuemin="0" aria-valuemax="100"><i style={{ width: `${progress}%` }} /></div>
            <div className="sp-course__foot"><span>{t("{n}% complete", { n: progress })}</span><Link to={`/courses/${course.id}`} className="sp-link sp-link--strong">{t("Continue")}</Link></div>
          </>
        ) : (
          <>
            <p className="sp-course__sub">{t(course.teacher)} · {course.rating > 0 ? `★ ${num(course.rating, 1)}` : t("New")}</p>
            <div className="sp-course__foot"><strong>{price(course.price)}</strong><Link to={`/courses/${course.id}`} className="sp-link sp-link--strong">{t("View details")}</Link></div>
          </>
        )}
      </div>
    </article>
  );
}

function Streak({ copy }) {
  const { t } = useI18n();
  const { week, streak } = useStudentData();
  const today = week.length - 1;
  return (
    <section className="sp-card sp-streak">
      <div className="sp-streak__top">
        <span className="sp-ico tone-red"><Icon name="flame" size={22} /></span>
        <div><h3>{t(copy.streak || "{n}-day streak", { n: streak.days })}</h3><p>{t("Study {n}+ minutes a day to keep it going.", { n: streak.goalMin })}</p></div>
      </div>
      <div className="sp-week">
        {week.map((d, i) => (
          <div key={d.day + i} className={`sp-week__d ${d.min >= streak.goalMin ? "is-done" : ""} ${i === today ? "is-today" : ""}`}>
            <i>{d.min >= streak.goalMin && <Icon name="check" size={14} />}</i><span>{t(d.day)}</span>
          </div>
        ))}
      </div>
      <Link to="/student/report" className="sp-link sp-link--strong sp-streak__more">{t("Full learning report")} <Icon name="right" size={14} /></Link>
    </section>
  );
}

function Prep({ slug, copy }) {
  const { t, num } = useI18n();
  const { prep } = useStudentData();
  const r = 52, c = 2 * Math.PI * r;
  const rows = [
    [t("Chapters"), `${num(prep.chapters[0])}/${num(prep.chapters[1])}`],
    [t("Questions done"), `${num(prep.questions[0])}/${num(prep.questions[1])}`],
    [t("Correct answers"), `${num(prep.accuracy)}%`],
  ];
  return (
    <section className="sp-card sp-prep">
      <h3>{t(copy.prep || "Model test prep")}</h3>
      <div className="sp-prep__row">
        <div className="sp-ring">
          <svg viewBox="0 0 120 120" width="116" height="116" aria-hidden="true">
            <circle cx="60" cy="60" r={r} fill="none" stroke="var(--brand-100)" strokeWidth="11" />
            <circle cx="60" cy="60" r={r} fill="none" stroke="var(--brand)" strokeWidth="11" strokeLinecap="round"
              strokeDasharray={c} strokeDashoffset={c * (1 - prep.progress / 100)} transform="rotate(-90 60 60)" />
          </svg>
          <div><strong>{num(prep.progress)}%</strong><small>{t("done")}</small></div>
        </div>
        <ul className="sp-prep__list">
          {rows.map(([k, v]) => <li key={k}><span>{k}</span><strong>{v}</strong></li>)}
        </ul>
      </div>
      <Link to={`/courses?category=${slug}`} className="btn btn--primary sp-prep__btn">{t("Continue practice")}</Link>
    </section>
  );
}

export default function Dashboard() {
  const user = useSession();
  const { t, cn, date } = useI18n();
  const courses = useCourses();
  const { enrolled } = useStudentData();
  const notices = useNotices();
  const [shown, setShown] = useState(null); // the notice opened from the Notices card
  const { requests } = useStudentLinks(user?.id);
  if (!user) return null;
  const theme = themeFor(user);
  const cat = getCategory(user.classSlug) || categories[0];
  const mine = new Set(enrolled.map((e) => e.course.id));
  const picks = courses.filter((c) => c.category === cat.slug && !mine.has(c.id));
  const more = picks.length >= 4 ? picks : [...picks, ...courses.filter((c) => c.category !== cat.slug && getCategory(c.category)?.group === cat.group && !mine.has(c.id))];
  const unread = notices.filter((n) => n.unread).length;

  return (
    <div className="sp-dash">
      <Welcome user={user} cat={cat} />
      {requests.length > 0 && (
        <Link to="/student/family" className="sp-card sp-alert">
          <span className="sp-ico tone-amber"><Icon name="users" size={20} /></span>
          <span><strong>{t(requests.length === 1 ? "{n} parent request is waiting" : "{n} parent requests are waiting", { n: requests.length })}</strong><small>{t("Open the Family page to approve or decline.")}</small></span>
          <Icon name="right" size={16} />
        </Link>
      )}
      <Stats />

      <div className="sp-grid">
        <div className="sp-col">
          <section>
            <header className="sp-sec"><h2><span className="sp-sec__ico" aria-hidden="true"><ThemeArt id={theme.id} mode="icon" /></span>{t(theme.copy.continue || "Continue learning")}</h2><Link to="/student/courses" className="sp-link">{t("See all")} <Icon name="right" size={14} /></Link></header>
            <div className="sp-cards">
              {enrolled.map((e) => <CourseTile key={e.course.id} course={e.course} progress={e.progress} last={e.last} />)}
            </div>
            {enrolled.length === 0 && (
              <div className="sp-card sp-empty"><p>{t("You have not started any course yet.")}</p><Link to="/courses" className="btn btn--primary">{t("Browse courses")}</Link></div>
            )}
          </section>

          <section>
            <header className="sp-sec"><h2><span className="sp-sec__ico" aria-hidden="true"><ThemeArt id={theme.id} mode="icon" /></span>{t(theme.copy.forClass || "Courses for {name}", { name: cn(cat.slug) })}</h2><Link to={`/courses?category=${cat.slug}`} className="sp-link">{t("See all")} <Icon name="right" size={14} /></Link></header>
            <div className="sp-cards">
              {more.slice(0, 4).map((c) => <CourseTile key={c.id} course={c} />)}
            </div>
          </section>
        </div>

        <aside className="sp-col sp-col--side">
          <section className="sp-card sp-notices" id="notices">
            <header className="sp-sec sp-sec--tight"><h3>{t("Notices")} {unread > 0 && <span className="sp-badge">{unread}</span>}</h3><Link to="/student/notices" className="sp-link">{t("View all")} <Icon name="right" size={14} /></Link></header>
            {notices.length === 0 && <p className="pp-empty">{t("No notices yet.")}</p>}
            {notices.slice(0, 5).map((n) => (
              <button type="button" key={n.id} className="sp-notice sp-notice--btn" onClick={() => { markRead(n); setShown(n); }}>
                <h4>{n.unread && <i />}{nt(t, n, "title")}</h4>
                <p>{nt(t, n, "body")}</p>
                <small>{nd(t, date, n)}</small>
              </button>
            ))}
          </section>
          {!user.demo && (
            <section className="sp-card sp-idcard">
              <h3>{t("Your Student ID")}</h3>
              <strong>{user.code}</strong>
              <p>{t("Share it with your parent so they can follow your progress.")}</p>
              <Link to="/student/family" className="sp-link sp-link--strong">{t("Family")} <Icon name="right" size={14} /></Link>
            </section>
          )}
          <Streak copy={theme.copy} />
          <Prep slug={cat.slug} copy={theme.copy} />
        </aside>
      </div>
      {shown && <NoticeModal notice={shown} role="student" onClose={() => setShown(null)} />}
    </div>
  );
}
