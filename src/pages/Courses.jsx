import { useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import { categories, groups } from "../data/categories.js";
import { useCourses } from "../lib/catalog.js";
import CourseCard from "../components/CourseCard.jsx";
import { useI18n } from "../i18n/index.jsx";

export default function Courses() {
  const { t, cn } = useI18n();
  const courses = useCourses();
  const [params, setParams] = useSearchParams();
  const category = params.get("category") || "";
  const group = params.get("group") || "";
  const q = params.get("q") || "";
  const sort = params.get("sort") || "popular";
  const freeOnly = params.get("free") === "1";

  const set = (key, value) => {
    const next = new URLSearchParams(params);
    value ? next.set(key, value) : next.delete(key);
    if (key === "group") next.delete("category");
    setParams(next, { replace: true });
  };

  const groupTitles = { job: "BCS & Jobs", admission: "Admission" };
  const title = category ? cn(category)
    : group ? t(groupTitles[group] || groups.find((g) => g.id === group)?.label || "All courses")
    : freeOnly ? t("Free courses") : t("All courses");

  const visibleCats = group ? categories.filter((c) => c.group === group) : categories;

  const results = useMemo(() => {
    const groupSlugs = group ? categories.filter((c) => c.group === group).map((c) => c.slug) : null;
    const list = courses.filter((c) =>
      (!category || c.category === category) &&
      (!groupSlugs || groupSlugs.includes(c.category)) &&
      (!freeOnly || c.price === 0) &&
      (!q || `${c.title} ${c.teacher} ${t(c.title)} ${t(c.teacher)}`.toLowerCase().includes(q.toLowerCase()))
    );
    const by = {
      popular: (a, b) => b.students - a.students,
      rating: (a, b) => b.rating - a.rating,
      low: (a, b) => a.price - b.price,
      high: (a, b) => b.price - a.price,
    }[sort];
    return list.sort(by);
  }, [category, group, q, sort, freeOnly, t]);

  return (
    <section className="listing">
      <div className="container">
        <h1 className="listing__title">{title}</h1>

        <div className="filters">
          <input className="field" type="search" placeholder={t("Search course or teacher")} value={q}
            onChange={(e) => set("q", e.target.value)} aria-label={t("Search courses")} />
          <select className="field" value={group} onChange={(e) => set("group", e.target.value)} aria-label={t("Group")}>
            <option value="">{t("All groups")}</option>
            {groups.map((g) => <option key={g.id} value={g.id}>{t(g.label)}</option>)}
          </select>
          <select className="field" value={sort} onChange={(e) => set("sort", e.target.value)} aria-label={t("Sort by")}>
            <option value="popular">{t("Most popular")}</option>
            <option value="rating">{t("Top rated")}</option>
            <option value="low">{t("Price: low to high")}</option>
            <option value="high">{t("Price: high to low")}</option>
          </select>
          <label className="check">
            <input type="checkbox" checked={freeOnly} onChange={(e) => set("free", e.target.checked ? "1" : "")} /> {t("Free only")}
          </label>
        </div>

        <div className="chips chips--scroll">
          <button className={`chip ${!category ? "is-active" : ""}`} onClick={() => set("category", "")}>{t("All levels")}</button>
          {visibleCats.map((c) => (
            <button key={c.slug} className={`chip ${category === c.slug ? "is-active" : ""}`} onClick={() => set("category", c.slug)}>
              {cn(c.slug)}
            </button>
          ))}
        </div>

        <p className="listing__count">{t(results.length === 1 ? "{n} course" : "{n} courses", { n: results.length })}</p>

        {results.length ? (
          <div className="course-grid">{results.map((c) => <CourseCard key={c.id} course={c} />)}</div>
        ) : (
          <div className="page-empty">
            <h2>{t("No courses match")}</h2>
            <p>{t("Try a different level or clear the search.")}</p>
            <button className="btn btn--primary" onClick={() => setParams({})}>{t("Clear filters")}</button>
          </div>
        )}
      </div>
    </section>
  );
}
