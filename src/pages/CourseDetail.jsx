import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useSession } from "../lib/session.js";
import { useDb } from "../lib/db.js";
import LoginModal from "../components/LoginModal.jsx";
import EnrollModal from "./student/EnrollModal.jsx";
import { useCourses, useCatalogReady } from "../lib/catalog.js";
import { useI18n } from "../i18n/index.jsx";
import { getCategory } from "../data/categories.js";
import CategoryArt from "../components/CategoryArt.jsx";
import CourseCard from "../components/CourseCard.jsx";

export default function CourseDetail() {
  const { id } = useParams();
  const { t, num, price, cn } = useI18n();
  const courses = useCourses();
  const ready = useCatalogReady();
  const user = useSession();
  const db = useDb();
  const [loginOpen, setLoginOpen] = useState(false);
  const [enrolling, setEnrolling] = useState(false);
  const c = courses.find((x) => x.id === id);
  if (!c && !ready) return null; // a teacher's course is not in the list until the server has answered
  if (!c) return <div className="container page-empty"><h1>{t("Course not found")}</h1><Link to="/courses" className="btn btn--primary">{t("Browse courses")}</Link></div>;

  const joined = user?.role === "student" && !user.demo && db.purchases.some((p) => p.studentId === user.id && p.courseId === c.id);
  const cat = getCategory(c.category);
  const related = courses.filter((x) => x.category === c.category && x.id !== c.id).slice(0, 3);
  const points = ["Video lessons you can replay anytime", "Chapter-wise notes (PDF)", "Practice questions with explanations", "Live doubt-solving sessions", "Certificate on completion"].map((p) => t(p));

  return (
    <section className="detail">
      <div className="container detail__grid">
        <div>
          <Link to={`/courses?category=${cat.slug}`} className="detail__back">← {cn(cat.slug)}</Link>
          <h1>{t(c.title)}</h1>
          <p className="detail__lead">{c.rating > 0 ? t("Taught by {teacher}. ★ {rating} · {students} students · {lessons} lessons · {hours} hours", { teacher: t(c.teacher), rating: num(c.rating, 1), students: num(c.students), lessons: c.lessons, hours: c.hours }) : t("Taught by {teacher}. New · {students} students · {lessons} lessons · {hours} hours", { teacher: t(c.teacher), students: num(c.students), lessons: c.lessons, hours: c.hours })}</p>
          {c.description && <p className="detail__lead">{c.description}</p>}
          <h2>{t("What you get")}</h2>
          <ul className="detail__list">{points.map((p) => <li key={p}>{p}</li>)}</ul>
        </div>
        <aside className="buy">
          <CategoryArt cat={cat} className="buy__thumb" />
          <p className="course__price"><strong>{price(c.price)}</strong>{c.oldPrice > 0 && <s>{price(c.oldPrice)}</s>}</p>
          {user?.role === "parent"
            ? <Link to="/parent/courses" className="btn btn--primary btn--lg buy__btn">{t("Buy for your child")}</Link>
            : user?.role === "teacher" ? null
            : joined
              ? <Link to="/student/courses" className="btn btn--primary btn--lg buy__btn">{t("Go to my courses")}</Link>
              : <button className="btn btn--primary btn--lg buy__btn" onClick={() => (user ? setEnrolling(true) : setLoginOpen(true))}>{c.price === 0 ? t("Start for free") : t("Enroll now")}</button>}
        </aside>
      </div>
      {enrolling && <EnrollModal course={c} onClose={() => setEnrolling(false)} />}
      <LoginModal open={loginOpen} onClose={() => setLoginOpen(false)} />
      {related.length > 0 && (
        <div className="container detail__related">
          <h2>{t("More in {name}", { name: cn(cat.slug) })}</h2>
          <div className="course-grid">{related.map((r) => <CourseCard key={r.id} course={r} />)}</div>
        </div>
      )}
    </section>
  );
}
