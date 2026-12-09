import { site } from "../data/site.js";
import { useI18n } from "../i18n/index.jsx";

export default function Marquee() {
  const { t } = useI18n();
  const items = [...site.marquee, ...site.marquee];
  return (
    <div className="marquee" aria-label={t("Exams we prepare you for")}>
      <div className="marquee__track">
        {items.map((item, i) => (
          <span key={i} className="marquee__item"><i aria-hidden="true" />{t(item)}</span>
        ))}
      </div>
    </div>
  );
}
