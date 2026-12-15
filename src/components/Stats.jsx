import { site } from "../data/site.js";
import CountUp from "./CountUp.jsx";
import Icon from "./Icon.jsx";
import Photo from "./Photo.jsx";
import { useI18n } from "../i18n/index.jsx";

const TONES = ["teal", "orange", "yellow", "blue", "brand"];

// First letter of the (translated) name, skipping a leading "Dr." / "ড."
const initialOf = (name) => Array.from(name.replace(/^(Dr\.|ড\.)\s*/, ""))[0] || "";

function Avatar({ person, name, i }) {
  const letter = (
    <span className="stats__initial" aria-hidden="true">{initialOf(name)}</span>
  );
  return (
    <span className={`stats__avatar stats__avatar--${TONES[i % TONES.length]}`}>
      {person.photo ? <Photo id={person.photo} w={160} alt="" fallback={letter} /> : letter}
    </span>
  );
}

export default function Stats() {
  const { t, num } = useI18n();
  const [students, ...small] = site.numbers;

  return (
    <section className="stats" aria-label={t("Talim in numbers")}>
      <div className="container stats__wrap">
        <h2 className="stats__title">{t("Talim in numbers")}</h2>

        <div className="stats__grid">
          {/* big milestone */}
          <div className="stats__card stats__hero">
            <span className="stats__chip">{t("Top milestone")}</span>
            <strong className="stats__big stats__big--teal">
              <CountUp value={students.value} suffix={students.suffix} />
            </strong>
            <p className="stats__herolabel">{t(students.label)}</p>
            <p className="stats__sub">{t("Students across Bangladesh")}</p>
            <div className="stats__stack" aria-hidden="true">
              {TONES.slice(0, 4).map((c, i) => (
                <span key={c} className={`stats__avatar stats__avatar--${c}`}>
                  {site.crowd?.[i]
                    ? <Photo id={site.crowd[i]} w={80} alt="" fallback={<Icon name="user" size={18} />} />
                    : <Icon name="user" size={18} />}
                </span>
              ))}
              <span className="stats__more"><b>{t("+12k")}</b><i>{t("now")}</i></span>
            </div>
          </div>

          {/* three small figures */}
          {small.map((s, i) => (
            <div key={s.label} className={`stats__card stats__tile stats__tile--${["orange", "yellow", "blue"][i]}`}>
              <Icon name={s.icon} size={30} className="stats__icon" />
              <strong className="stats__big">
                <CountUp value={s.value} suffix={s.suffix} decimals={s.decimals || 0} />
              </strong>
              <span className="stats__label">{t(s.label)}</span>
              {s.icon === "star" && (
                <span className="stats__stars" role="img" aria-label={t("Average rating")}>
                  {[0, 1, 2, 3, 4].map((n) => <Icon key={n} name="star" size={16} />)}
                </span>
              )}
            </div>
          ))}

          {/* leaderboards */}
          <div className="stats__card stats__boards">
            <div className="stats__board">
              <h3 className="stats__boardtitle">{t("Top students of the month")}</h3>
              <ul className="stats__people stats__people--5">
                {site.topStudents.map((p, i) => {
                  const name = t(p.name);
                  return (
                    <li key={p.name}>
                      <Avatar person={p} name={name} i={i} />
                      <b>{name}</b>
                      <small>
                        {p.rank
                          ? `${t("Rank #{n}", { n: p.rank })}${p.hours ? ` (${t("{n} hrs", { n: p.hours })})` : ""}`
                          : t(p.tag)}
                      </small>
                    </li>
                  );
                })}
              </ul>
            </div>

            <div className="stats__board">
              <h3 className="stats__boardtitle">{t("Top tutors of the month")}</h3>
              <ul className="stats__people stats__people--4">
                {site.topTutors.map((p, i) => {
                  const name = t(p.name);
                  return (
                    <li key={p.name}>
                      <Avatar person={p} name={name} i={i + 1} />
                      <b>{name}</b>
                      <small>
                        {t(p.subject)} · {num(p.rating, 1)}
                        <Icon name="star" size={11} className="stats__rate" />
                      </small>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
