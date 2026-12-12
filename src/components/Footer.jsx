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

      <div className="footer__bar">
        <div className="container footer__bar-in">
          <nav className="footer__legal" aria-label={t("Legal")}>
            {site.legal.map((l, i) => (
              <span key={l.to}>{i > 0 && <i aria-hidden="true">/</i>}<Link to={l.to}>{t(l.label)}</Link></span>
            ))}
          </nav>
          <p className="footer__copy">{t("© 2026 Reserved by Talim.")}</p>
          {/* the developer credit always stays in English, whatever language the site is in */}
          <p className="footer__dev" lang="en">
            System Design & Developed By :{" "}
            {site.developer.url
              ? <a href={site.developer.url} target="_blank" rel="noreferrer"><strong>{site.developer.name}</strong></a>
              : <strong>{site.developer.name}</strong>}
          </p>
        </div>
      </div>
    </footer>
  );
}
