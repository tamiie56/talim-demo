import Icon from "../../components/Icon.jsx";
import { week, streak, prep, enrolled } from "../../data/student.js";
import { useI18n } from "../../i18n/index.jsx";

export default function Report() {
  const { t, num, dur } = useI18n();
  const total = week.reduce((a, d) => a + d.min, 0);
  const best = Math.max(...week.map((d) => d.min), 1);
  const days = week.filter((d) => d.min > 0).length;
  const tiles = [
    ["clock", dur(total), t("Study time this week")],
    ["calendar", `${num(days)}/${num(7)}`, t("Active days")],
    ["flame", t(streak.days === 1 ? "{n} day" : "{n} days", { n: streak.days }), t("Current streak")],
    ["target", `${num(prep.accuracy)}%`, t("Correct answers")],
  ];
  return (
    <div className="sp-page">
      <header className="sp-sec"><h1>{t("Learning report")}</h1></header>
      <div className="sp-tiles">
        {tiles.map(([ic, v, l]) => (
          <div key={l} className="sp-card sp-tile"><span className="sp-ico"><Icon name={ic} size={20} /></span><strong>{v}</strong><small>{l}</small></div>
        ))}
      </div>

      <section className="sp-card sp-chart">
        <h3>{t("Minutes studied, last 7 days")}</h3>
        <div className="sp-bars">
          {week.map((d, i) => (
            <div key={d.day + i} className="sp-bars__c">
              <em>{num(d.min)}</em>
              <i style={{ height: Math.max(6, (d.min / best) * 150) }} className={d.min >= streak.goalMin ? "is-hit" : ""} />
              <span>{t(d.day)}</span>
            </div>
          ))}
        </div>
        <p className="sp-chart__note">{t("Dark bars reached your daily goal of {n} minutes.", { n: streak.goalMin })}</p>
      </section>

      <section className="sp-card">
        <h3>{t("Progress by course")}</h3>
        <ul className="sp-prog">
          {enrolled.map(({ course, progress }) => (
            <li key={course.id}><span>{t(course.title)}</span><div className="sp-bar"><i style={{ width: `${progress}%` }} /></div><strong>{num(progress)}%</strong></li>
          ))}
        </ul>
      </section>
    </div>
  );
}
