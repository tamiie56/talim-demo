import { useState } from "react";
import { Link } from "react-router-dom";
import Reveal from "./Reveal.jsx";
import CategoryArt from "./CategoryArt.jsx";
import { categories, groups } from "../data/categories.js";
import { useCourses } from "../lib/catalog.js";
import { useI18n } from "../i18n/index.jsx";

export default function Categories() {
  const { t, cn } = useI18n();
  const courses = useCourses();
  const [group, setGroup] = useState("all");
  const list = group === "all" ? categories : categories.filter((c) => c.group === group);

  return (
    <section className="cats" id="categories">
      <div className="container">
        <div className="section-head">
          <h2>{t("Pick your level, start today")}</h2>
          <p>{t("Every course has video lessons, notes and practice questions.")}</p>
        </div>

        <div className="chips" role="tablist" aria-label={t("Category groups")}>
          {[{ id: "all", label: "All" }, ...groups].map((g) => (
            <button key={g.id} role="tab" aria-selected={group === g.id}
              className={`chip ${group === g.id ? "is-active" : ""}`} onClick={() => setGroup(g.id)}>
              {t(g.label)}
            </button>
          ))}
        </div>

        <div className="cats__grid">
          {list.map((c, i) => (
            <Reveal key={c.slug} delay={(i % 4) * 70}>
              <Link to={`/courses?category=${c.slug}`} className="cat">
                <CategoryArt cat={c} className="cat__photo" />
                <div className="cat__body">
                  <h3>{cn(c.slug)}</h3>
                  <p>{t(c.desc)}</p>
                  <span className="cat__count">{t("{n} courses", { n: courses.filter((x) => x.category === c.slug).length })}</span>
                </div>
              </Link>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
