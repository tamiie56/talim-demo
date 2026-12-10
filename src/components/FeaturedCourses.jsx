import { Link } from "react-router-dom";
import { useCourses } from "../lib/catalog.js";
import Reveal from "./Reveal.jsx";
import CourseCard from "./CourseCard.jsx";
import { useI18n } from "../i18n/index.jsx";

export default function FeaturedCourses() {
  const { t } = useI18n();
  const courses = useCourses();
  const top = [...courses].sort((a, b) => b.students - a.students).slice(0, 6);
  return (
    <section className="featured">
      <div className="container">
        <div className="section-head section-head--row">
          <div>
            <h2>{t("Most popular courses")}</h2>
            <p>{t("Chosen by thousands of students this month.")}</p>
          </div>
          <Link to="/courses" className="btn btn--ghost">{t("See all courses")}</Link>
        </div>
        <div className="course-grid">{top.map((c, i) => <Reveal key={c.id} delay={i * 80}><CourseCard course={c} /></Reveal>)}</div>
      </div>
    </section>
  );
}
