import { Link } from "react-router-dom";
import { site } from "../data/site.js";
import { categories, groups } from "../data/categories.js";
import { useI18n } from "../i18n/index.jsx";

export default function Footer() {
  const { t, cn } = useI18n();
  return (
    <footer className="footer">
      <div className="container footer__inner">
        <div className="footer__brand">
          <div className="footer__logo"><img src="/logo-full.png" alt={site.name} /></div>
          <p className="footer__note">{t(site.tagline)} · {t("Demo project")}</p>
        </div>
        {groups.map((g) => (
          <nav key={g.id} className="footer__col" aria-label={t(g.label)}>
            <h4>{t(g.label)}</h4>
            {categories.filter((c) => c.group === g.id).map((c) => (
              <Link key={c.slug} to={`/courses?category=${c.slug}`}>{cn(c.slug)}</Link>
            ))}
          </nav>
        ))}
      </div>
    </footer>
  );
}
