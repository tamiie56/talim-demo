import { Link } from "react-router-dom";
import CategoryArt from "../../components/CategoryArt.jsx";
import { getCategory } from "../../data/categories.js";
import { enrolled } from "../../data/student.js";

export default function MyCourses() {
  return (
    <div className="sp-page">
      <header className="sp-sec"><h1>My courses</h1></header>
      {enrolled.length === 0 ? (
        <div className="sp-card sp-empty"><p>You have not started any course yet.</p><Link to="/courses" className="btn btn--primary">Browse courses</Link></div>
      ) : (
        <div className="sp-list">
          {enrolled.map(({ course, progress, last }) => (
            <article key={course.id} className="sp-card sp-row">
              <Link to={`/courses/${course.id}`} className="sp-row__thumb" aria-label={course.title}><CategoryArt cat={getCategory(course.category)} /></Link>
              <div className="sp-row__body">
                <h3><Link to={`/courses/${course.id}`}>{course.title}</Link></h3>
                <p className="sp-course__sub">{course.teacher} · {course.lessons} lessons</p>
                <p className="sp-course__sub">Last: {last}</p>
                <div className="sp-bar"><i style={{ width: `${progress}%` }} /></div>
                <div className="sp-course__foot"><span>{progress}% complete</span><Link to={`/courses/${course.id}`} className="btn btn--primary sp-btn-sm">Continue</Link></div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
