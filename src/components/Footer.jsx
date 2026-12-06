import { Link } from "react-router-dom";
import { site } from "../data/site.js";
import { categories, groups } from "../data/categories.js";

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container footer__inner">
        <div className="footer__brand">
          <div className="footer__logo"><img src="/logo-full.png" alt={site.name} /></div>
          <p className="footer__note">{site.tagline} · Demo project</p>
        </div>
        {groups.map((g) => (
          <nav key={g.id} className="footer__col" aria-label={g.label}>
            <h4>{g.label}</h4>
            {categories.filter((c) => c.group === g.id).map((c) => (
              <Link key={c.slug} to={`/courses?category=${c.slug}`}>{c.en}</Link>
            ))}
          </nav>
        ))}
      </div>
    </footer>
  );
}
