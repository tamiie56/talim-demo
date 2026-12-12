import { site } from "../data/site.js";
import CountUp from "./CountUp.jsx";
import { useI18n } from "../i18n/index.jsx";

export default function Stats() {
  const { t } = useI18n();
  return (
    <section className="stats" aria-label={t("Talim in numbers")}>
      <div className="container stats__wrap">
        <h2 className="stats__title" aria-hidden="true">{t("Talim in numbers")}</h2>
        <div className="stats__grid">
          {site.numbers.map((s) => (
            <div key={s.label} className="stats__item">
              <strong><CountUp value={s.value} suffix={s.suffix} decimals={s.decimals || 0} /></strong>
              <span>{t(s.label)}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
