import { Link, Navigate, useNavigate, useParams } from "react-router-dom";
import Icon from "../../components/Icon.jsx";
import { useFamily, setGoal } from "../../lib/family.js";
import { Avatar, weekTotal, activeDays } from "./shared.jsx";
import ChildClasses from "./ChildClasses.jsx";
import { useI18n } from "../../i18n/index.jsx";

const GOALS = [15, 30, 45, 60];

export default function ChildReport() {
  const { id } = useParams();
  const { t, num, dur, cn, cr } = useI18n();
  const navigate = useNavigate();
  const { children } = useFamily();
  const c = children.find((x) => x.id === id);
  if (!c) return <Navigate to="/parent/children" replace />;

  const total = weekTotal(c);
  const best = Math.max(...c.week.map((d) => d.min), 1);
  const tiles = [
    ["clock", dur(total), t("Study time this week")],
    ["calendar", `${num(activeDays(c))}/${num(7)}`, t("Active days")],
    ["flame", t(c.streak.days === 1 ? "{n} day" : "{n} days", { n: c.streak.days }), t("Current streak")],
    ["target", `${num(c.prep.accuracy)}%`, t("Correct answers")],
  ];
  const weakest = [...c.subjects].sort((a, b) => a.score - b.score)[0];

  return (
    <div className="sp-page pp-page">
      <Link to="/parent/children" className="pp-back">← {t("My children")}</Link>

      <section className="sp-card pp-who">
        <Avatar name={t(c.name)} size={60} />
        <div className="pp-who__txt">
          <h1>{t(c.name)}</h1>
          <p>{cn(c.classSlug)} ({cr(c.classSlug)}) · {t(c.school || "School not added")}</p>
          <small>{t("Last active: {when}", { when: t(c.lastActive) })}</small>
        </div>
        <div className="pp-who__sw">
          {children.length > 1 && (
            <label>
              <span className="sr-only">{t("Switch child")}</span>
              <select value={c.id} onChange={(e) => { navigate(`/parent/children/${e.target.value}`); }} aria-label={t("Switch child")}>
                {children.map((k) => <option key={k.id} value={k.id}>{t(k.name)}</option>)}
              </select>
            </label>
          )}
          <Link to={`/parent/courses?child=${c.id}`} className="btn btn--primary sp-btn-sm">{t("Buy a course")}</Link>
        </div>
      </section>

      <div className="sp-tiles">
        {tiles.map(([ic, v, l]) => (
          <div key={l} className="sp-card sp-tile"><span className="sp-ico"><Icon name={ic} size={20} /></span><strong>{v}</strong><small>{l}</small></div>
        ))}
      </div>

      <section className="sp-card sp-chart">
        <div className="pp-chart__head">
          <h3>{t("Minutes studied, last 7 days")}</h3>
          <div className="pp-goal" role="group" aria-label={t("Daily study goal")}>
            <span>{t("Daily goal")}</span>
            {GOALS.map((g) => (
              <button key={g} className={c.goalMin === g ? "is-on" : ""} onClick={() => setGoal(c.id, g)}>{t("{n} min", { n: g })}</button>
            ))}
          </div>
        </div>
        <div className="sp-bars">
          {c.week.map((d, i) => (
            <div key={d.day + i} className="sp-bars__c">
              <em>{num(d.min)}</em>
              <i style={{ height: Math.max(6, (d.min / best) * 150) }} className={d.min >= c.goalMin ? "is-hit" : ""} />
              <span>{t(d.day)}</span>
            </div>
          ))}
        </div>
        <p className="sp-chart__note">{t("Dark bars reached the daily goal of {n} minutes.", { n: c.goalMin })}</p>
      </section>

      <section className="sp-card">
        <h3>{t("Progress by course")}</h3>
        {c.enrolled.length === 0 ? (
          <p className="pp-empty">{t("No course yet.")} <Link to={`/parent/courses?child=${c.id}`} className="sp-link sp-link--strong">{t("Buy a course for {name}", { name: t(c.name).split(" ")[0] })}</Link></p>
        ) : (
          <ul className="sp-prog">
            {c.enrolled.map(({ course, progress, last }) => (
              <li key={course.id} title={t(last)}><span>{t(course.title)}</span><div className="sp-bar"><i style={{ width: `${progress}%` }} /></div><strong>{num(progress)}%</strong></li>
            ))}
          </ul>
        )}
      </section>

      <ChildClasses child={c} />

      <div className="pp-two">
        <section className="sp-card">
          <h3>{t("Recent test results")}</h3>
          {c.tests.length === 0 ? <p className="pp-empty">{t("No test taken yet.")}</p> : (
            <ul className="pp-tests">
              {c.tests.map((test) => (
                <li key={test.name}>
                  <div><strong>{t(test.name)}</strong><small>{t(test.date)}</small></div>
                  <div className="pp-tests__s"><b>{num(test.score)}/{num(test.total)}</b><div className="sp-bar"><i style={{ width: `${(test.score / test.total) * 100}%` }} /></div></div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="sp-card">
          <h3>{t("Subject strength")}</h3>
          {c.subjects.length === 0 ? <p className="pp-empty">{t("Subject scores appear after the first test.")}</p> : (
            <>
              <ul className="sp-prog pp-subj">
                {c.subjects.map((s) => (
                  <li key={s.name}><span>{t(s.name)}</span><div className="sp-bar"><i style={{ width: `${s.score}%` }} /></div><strong>{num(s.score)}%</strong></li>
                ))}
              </ul>
              {weakest && weakest.score < 65 && <p className="pp-insight">{t("{subject} needs the most attention ({score}%). A revision course could help.", { subject: t(weakest.name), score: weakest.score })}</p>}
            </>
          )}
        </section>
      </div>
    </div>
  );
}
