import { site } from "../data/site.js";
import CountUp from "./CountUp.jsx";
import Icon from "./Icon.jsx";
import { useI18n } from "../i18n/index.jsx";

const ICONS = ["users", "play", "compass", "star"]; // one per entry in site.numbers

export default function Stats() {
  const { t } = useI18n();
  return (
    <section className="stats" aria-label={t("Talim in numbers")}>
      <div className="container stats__grid">
        {site.numbers.map((s, i) => (
          <div key={s.label} className="stats__item">
            <span className="stats__ico" aria-hidden="true"><Icon name={ICONS[i % ICONS.length]} size={24} /></span>
            <strong><CountUp value={s.value} suffix={s.suffix} decimals={s.decimals || 0} /></strong>
            <span>{t(s.label)}</span>
          </div>
        ))}
      </div>
    </section>
  );
}
