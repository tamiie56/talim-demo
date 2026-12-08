import { Link, Navigate, useNavigate, useParams } from "react-router-dom";
import Icon from "../../components/Icon.jsx";
import { useFamily, setGoal } from "../../lib/family.js";
import { Avatar, minutes, weekTotal, activeDays, className, classRange } from "./shared.jsx";

const GOALS = [15, 30, 45, 60];

export default function ChildReport() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { children } = useFamily();
  const c = children.find((x) => x.id === id);
  if (!c) return <Navigate to="/parent/children" replace />;

  const total = weekTotal(c);
  const best = Math.max(...c.week.map((d) => d.min), 1);
  const tiles = [
    ["clock", minutes(total), "Study time this week"],
    ["calendar", `${activeDays(c)}/7`, "Active days"],
    ["flame", `${c.streak.days} ${c.streak.days === 1 ? "day" : "days"}`, "Current streak"],
    ["target", `${c.prep.accuracy}%`, "Correct answers"],
  ];
  const weakest = [...c.subjects].sort((a, b) => a.score - b.score)[0];

  return (
    <div className="sp-page pp-page">
      <Link to="/parent/children" className="pp-back">← My children</Link>

      <section className="sp-card pp-who">
        <Avatar name={c.name} size={60} />
        <div className="pp-who__txt">
          <h1>{c.name}</h1>
          <p>{className(c)} ({classRange(c)}) · {c.school || "School not added"}</p>
          <small>Last active: {c.lastActive}</small>
        </div>
        <div className="pp-who__sw">
          {children.length > 1 && (
            <label>
              <span className="sr-only">Switch child</span>
              <select value={c.id} onChange={(e) => { navigate(`/parent/children/${e.target.value}`); }} aria-label="Switch child">
                {children.map((k) => <option key={k.id} value={k.id}>{k.name}</option>)}
              </select>
            </label>
          )}
          <Link to={`/parent/courses?child=${c.id}`} className="btn btn--primary sp-btn-sm">Buy a course</Link>
        </div>
      </section>

      <div className="sp-tiles">
        {tiles.map(([ic, v, l]) => (
          <div key={l} className="sp-card sp-tile"><span className="sp-ico"><Icon name={ic} size={20} /></span><strong>{v}</strong><small>{l}</small></div>
        ))}
      </div>

      <section className="sp-card sp-chart">
        <div className="pp-chart__head">
          <h3>Minutes studied, last 7 days</h3>
          <div className="pp-goal" role="group" aria-label="Daily study goal">
            <span>Daily goal</span>
            {GOALS.map((g) => (
              <button key={g} className={c.goalMin === g ? "is-on" : ""} onClick={() => setGoal(c.id, g)}>{g} min</button>
            ))}
          </div>
        </div>
        <div className="sp-bars">
          {c.week.map((d, i) => (
            <div key={d.day + i} className="sp-bars__c">
              <em>{d.min}</em>
              <i style={{ height: Math.max(6, (d.min / best) * 150) }} className={d.min >= c.goalMin ? "is-hit" : ""} />
              <span>{d.day}</span>
            </div>
          ))}
        </div>
        <p className="sp-chart__note">Dark bars reached the daily goal of {c.goalMin} minutes.</p>
      </section>

      <section className="sp-card">
        <h3>Progress by course</h3>
        {c.enrolled.length === 0 ? (
          <p className="pp-empty">No course yet. <Link to={`/parent/courses?child=${c.id}`} className="sp-link sp-link--strong">Buy a course for {c.name.split(" ")[0]}</Link></p>
        ) : (
          <ul className="sp-prog">
            {c.enrolled.map(({ course, progress, last }) => (
              <li key={course.id} title={last}><span>{course.title}</span><div className="sp-bar"><i style={{ width: `${progress}%` }} /></div><strong>{progress}%</strong></li>
            ))}
          </ul>
        )}
      </section>

      <div className="pp-two">
        <section className="sp-card">
          <h3>Recent test results</h3>
          {c.tests.length === 0 ? <p className="pp-empty">No test taken yet.</p> : (
            <ul className="pp-tests">
              {c.tests.map((t) => (
                <li key={t.name}>
                  <div><strong>{t.name}</strong><small>{t.date}</small></div>
                  <div className="pp-tests__s"><b>{t.score}/{t.total}</b><div className="sp-bar"><i style={{ width: `${(t.score / t.total) * 100}%` }} /></div></div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="sp-card">
          <h3>Subject strength</h3>
          {c.subjects.length === 0 ? <p className="pp-empty">Subject scores appear after the first test.</p> : (
            <>
              <ul className="sp-prog pp-subj">
                {c.subjects.map((s) => (
                  <li key={s.name}><span>{s.name}</span><div className="sp-bar"><i style={{ width: `${s.score}%` }} /></div><strong>{s.score}%</strong></li>
                ))}
              </ul>
              {weakest && weakest.score < 65 && <p className="pp-insight">{weakest.name} needs the most attention ({weakest.score}%). A revision course could help.</p>}
            </>
          )}
        </section>
      </div>
    </div>
  );
}
