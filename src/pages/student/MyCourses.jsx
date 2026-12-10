import { Link } from "react-router-dom";
import CategoryArt from "../../components/CategoryArt.jsx";
import { getCategory } from "../../data/categories.js";
import { useStudentData } from "../../lib/studentData.js";
import { useI18n } from "../../i18n/index.jsx";

export default function MyCourses() {
  const { t } = useI18n();
  const { enrolled } = useStudentData();
  return (
    <div className="sp-page">
      <header className="sp-sec"><h1>{t("My courses")}</h1></header>
      {enrolled.length === 0 ? (
        <div className="sp-card sp-empty"><p>{t("You have not started any course yet.")}</p><Link to="/courses" className="btn btn--primary">{t("Browse courses")}</Link></div>
      ) : (
        <div className="sp-list">
          {enrolled.map(({ course, progress, last }) => (
            <article key={course.id} className="sp-card sp-row">
              <Link to={`/courses/${course.id}`} className="sp-row__thumb" aria-label={t(course.title)}><CategoryArt cat={getCategory(course.category)} /></Link>
              <div className="sp-row__body">
                <h3><Link to={`/courses/${course.id}`}>{t(course.title)}</Link></h3>
                <p className="sp-course__sub">{t("{teacher} · {n} lessons", { teacher: t(course.teacher), n: course.lessons })}</p>
                <p className="sp-course__sub">{t("Last: {where}", { where: t(last) })}</p>
                <div className="sp-bar"><i style={{ width: `${progress}%` }} /></div>
                <div className="sp-course__foot"><span>{t("{n}% complete", { n: progress })}</span>{String(course.id).startsWith("tc_") ? <Link to={`/student/courses/${course.id}`} className="btn btn--primary sp-btn-sm">{t("Classes and homework")}</Link> : <Link to={`/courses/${course.id}`} className="btn btn--primary sp-btn-sm">{t("Continue")}</Link>}</div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
