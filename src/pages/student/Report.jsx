import Icon from "../../components/Icon.jsx";
import { week, streak, prep, enrolled } from "../../data/student.js";

export default function Report() {
  const total = week.reduce((a, d) => a + d.min, 0);
  const best = Math.max(...week.map((d) => d.min), 1);
  const days = week.filter((d) => d.min > 0).length;
  const tiles = [
    ["clock", `${Math.floor(total / 60)}h ${total % 60}m`, "Study time this week"],
    ["calendar", `${days}/7`, "Active days"],
    ["flame", `${streak.days} days`, "Current streak"],
    ["target", `${prep.accuracy}%`, "Correct answers"],
  ];
  return (
    <div className="sp-page">
      <header className="sp-sec"><h1>Learning report</h1></header>
      <div className="sp-tiles">
        {tiles.map(([ic, v, l]) => (
          <div key={l} className="sp-card sp-tile"><span className="sp-ico"><Icon name={ic} size={20} /></span><strong>{v}</strong><small>{l}</small></div>
        ))}
      </div>

      <section className="sp-card sp-chart">
        <h3>Minutes studied, last 7 days</h3>
        <div className="sp-bars">
          {week.map((d, i) => (
            <div key={d.day + i} className="sp-bars__c">
              <em>{d.min}</em>
              <i style={{ height: Math.max(6, (d.min / best) * 150) }} className={d.min >= streak.goalMin ? "is-hit" : ""} />
              <span>{d.day}</span>
            </div>
          ))}
        </div>
        <p className="sp-chart__note">Dark bars reached your daily goal of {streak.goalMin} minutes.</p>
      </section>

      <section className="sp-card">
        <h3>Progress by course</h3>
        <ul className="sp-prog">
          {enrolled.map(({ course, progress }) => (
            <li key={course.id}><span>{course.title}</span><div className="sp-bar"><i style={{ width: `${progress}%` }} /></div><strong>{progress}%</strong></li>
          ))}
        </ul>
      </section>
    </div>
  );
}
