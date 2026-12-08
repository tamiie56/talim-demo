import { useState } from "react";
import { Link } from "react-router-dom";
import Icon from "../../components/Icon.jsx";
import Photo from "../../components/Photo.jsx";
import CategoryArt from "../../components/CategoryArt.jsx";
import { categories, getCategory } from "../../data/categories.js";
import { courses, formatPrice } from "../../data/courses.js";
import { photos } from "../../data/photos.js";
import { enrolled, notices, streak, week, prep, lessonsThisWeek } from "../../data/student.js";
import { useSession, updateSession } from "../../lib/session.js";

const greeting = () => {
  const h = new Date().getHours();
  return h < 5 ? "Good night" : h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : h < 21 ? "Good evening" : "Good night";
};

function Welcome({ user, cat }) {
  const [editing, setEditing] = useState(false);
  const [school, setSchool] = useState(user.school || "");
  const save = (e) => { e.preventDefault(); updateSession({ school: school.trim() }); setEditing(false); };
  const resume = enrolled[0];

  return (
    <section className="sp-hero">
      <div className="sp-hero__img" aria-hidden="true">
        {photos.categories[cat.slug] && <Photo id={photos.categories[cat.slug]} w={1000} eager />}
      </div>
      <div className="sp-hero__txt">
        <p className="sp-hero__eyebrow">{greeting()}</p>
        <h1>{user.name}</h1>
        <div className="sp-hero__meta">
          <label className="sp-class">
            <span className="sr-only">Your class</span>
            <select value={user.classSlug} onChange={(e) => updateSession({ classSlug: e.target.value })}>
              {categories.map((c) => <option key={c.slug} value={c.slug}>{c.en} ({c.range})</option>)}
            </select>
          </label>
          {editing ? (
            <form className="sp-schoolform" onSubmit={save}>
              <input autoFocus value={school} onChange={(e) => setSchool(e.target.value)} placeholder="Your school or college" aria-label="School or college" />
              <button className="btn btn--primary" type="submit">Save</button>
            </form>
          ) : (
            <button className="sp-hero__school" onClick={() => setEditing(true)}>
              <Icon name={user.school ? "cap" : "plus"} size={15} /> {user.school || "Add your school"}
            </button>
          )}
        </div>
        {resume && (
          <Link to={`/courses/${resume.course.id}`} className="btn btn--primary sp-hero__cta">
            Resume: {resume.course.title}
          </Link>
        )}
      </div>
    </section>
  );
}

function Stats() {
  const total = week.reduce((a, d) => a + d.min, 0);
  const items = [
    ["clock", "blue", `${Math.floor(total / 60)}h ${total % 60}m`, "Studied this week"],
    ["layers", "violet", String(lessonsThisWeek), "Lessons completed"],
    ["target", "green", `${prep.accuracy}%`, "Correct answers"],
    ["book", "amber", String(enrolled.length), "Active courses"],
  ];
  return (
    <section className="sp-stats" aria-label="This week">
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
  const cat = getCategory(course.category);
  return (
    <article className="sp-course">
      <Link to={`/courses/${course.id}`} className="sp-course__thumb" aria-label={course.title}><CategoryArt cat={cat} /></Link>
      <div className="sp-course__body">
        <span className="sp-course__cat">{cat.en}</span>
        <h3><Link to={`/courses/${course.id}`}>{course.title}</Link></h3>
        {progress != null ? (
          <>
            <p className="sp-course__sub">{last}</p>
            <div className="sp-bar" role="progressbar" aria-valuenow={progress} aria-valuemin="0" aria-valuemax="100"><i style={{ width: `${progress}%` }} /></div>
            <div className="sp-course__foot"><span>{progress}% complete</span><Link to={`/courses/${course.id}`} className="sp-link sp-link--strong">Continue</Link></div>
          </>
        ) : (
          <>
            <p className="sp-course__sub">{course.teacher} · ★ {course.rating}</p>
            <div className="sp-course__foot"><strong>{formatPrice(course.price)}</strong><Link to={`/courses/${course.id}`} className="sp-link sp-link--strong">View details</Link></div>
          </>
        )}
      </div>
    </article>
  );
}

function Streak() {
  const today = week.length - 1;
  return (
    <section className="sp-card sp-streak">
      <div className="sp-streak__top">
        <span className="sp-ico tone-red"><Icon name="flame" size={22} /></span>
        <div><h3>{streak.days}-day streak</h3><p>Study {streak.goalMin}+ minutes a day to keep it going.</p></div>
      </div>
      <div className="sp-week">
        {week.map((d, i) => (
          <div key={d.day + i} className={`sp-week__d ${d.min >= streak.goalMin ? "is-done" : ""} ${i === today ? "is-today" : ""}`}>
            <i>{d.min >= streak.goalMin && <Icon name="check" size={14} />}</i><span>{d.day}</span>
          </div>
        ))}
      </div>
      <Link to="/student/report" className="sp-link sp-link--strong sp-streak__more">Full learning report <Icon name="right" size={14} /></Link>
    </section>
  );
}

function Prep({ slug }) {
  const r = 52, c = 2 * Math.PI * r;
  const rows = [
    ["Chapters", `${prep.chapters[0]}/${prep.chapters[1]}`],
    ["Questions done", `${prep.questions[0]}/${prep.questions[1].toLocaleString("en-IN")}`],
    ["Correct answers", `${prep.accuracy}%`],
  ];
  return (
    <section className="sp-card sp-prep">
      <h3>Model test prep</h3>
      <div className="sp-prep__row">
        <div className="sp-ring">
          <svg viewBox="0 0 120 120" width="116" height="116" aria-hidden="true">
            <circle cx="60" cy="60" r={r} fill="none" stroke="#f1e4e4" strokeWidth="11" />
            <circle cx="60" cy="60" r={r} fill="none" stroke="var(--red)" strokeWidth="11" strokeLinecap="round"
              strokeDasharray={c} strokeDashoffset={c * (1 - prep.progress / 100)} transform="rotate(-90 60 60)" />
          </svg>
          <div><strong>{prep.progress}%</strong><small>done</small></div>
        </div>
        <ul className="sp-prep__list">
          {rows.map(([k, v]) => <li key={k}><span>{k}</span><strong>{v}</strong></li>)}
        </ul>
      </div>
      <Link to={`/courses?category=${slug}`} className="btn btn--primary sp-prep__btn">Continue practice</Link>
    </section>
  );
}

export default function Dashboard() {
  const user = useSession();
  if (!user) return null;
  const cat = getCategory(user.classSlug) || categories[0];
  const mine = new Set(enrolled.map((e) => e.course.id));
  const picks = courses.filter((c) => c.category === cat.slug && !mine.has(c.id));
  const more = picks.length >= 4 ? picks : [...picks, ...courses.filter((c) => c.category !== cat.slug && getCategory(c.category)?.group === cat.group && !mine.has(c.id))];
  const unread = notices.filter((n) => n.unread).length;

  return (
    <div className="sp-dash">
      <Welcome user={user} cat={cat} />
      <Stats />

      <div className="sp-grid">
        <div className="sp-col">
          <section>
            <header className="sp-sec"><h2>Continue learning</h2><Link to="/student/courses" className="sp-link">See all <Icon name="right" size={14} /></Link></header>
            <div className="sp-cards">
              {enrolled.map((e) => <CourseTile key={e.course.id} course={e.course} progress={e.progress} last={e.last} />)}
            </div>
          </section>

          <section>
            <header className="sp-sec"><h2>Courses for {cat.en}</h2><Link to={`/courses?category=${cat.slug}`} className="sp-link">See all <Icon name="right" size={14} /></Link></header>
            <div className="sp-cards">
              {more.slice(0, 4).map((c) => <CourseTile key={c.id} course={c} />)}
            </div>
          </section>
        </div>

        <aside className="sp-col sp-col--side">
          <section className="sp-card sp-notices" id="notices">
            <header className="sp-sec sp-sec--tight"><h3>Notices {unread > 0 && <span className="sp-badge">{unread}</span>}</h3></header>
            {notices.map((n) => (
              <article key={n.id} className="sp-notice">
                <h4>{n.unread && <i />}{n.title}</h4>
                <p>{n.body}</p>
                <small>{n.date}</small>
              </article>
            ))}
          </section>
          <Streak />
          <Prep slug={cat.slug} />
        </aside>
      </div>
    </div>
  );
}
