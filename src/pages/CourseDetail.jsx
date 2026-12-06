import { Link, useParams } from "react-router-dom";
import { courses, formatPrice } from "../data/courses.js";
import { getCategory } from "../data/categories.js";
import CategoryArt from "../components/CategoryArt.jsx";
import CourseCard from "../components/CourseCard.jsx";

export default function CourseDetail() {
  const { id } = useParams();
  const c = courses.find((x) => x.id === id);
  if (!c) return <div className="container page-empty"><h1>Course not found</h1><Link to="/courses" className="btn btn--primary">Browse courses</Link></div>;

  const cat = getCategory(c.category);
  const related = courses.filter((x) => x.category === c.category && x.id !== c.id).slice(0, 3);
  const points = ["Video lessons you can replay anytime", "Chapter-wise notes (PDF)", "Practice questions with explanations", "Live doubt-solving sessions", "Certificate on completion"];

  return (
    <section className="detail">
      <div className="container detail__grid">
        <div>
          <Link to={`/courses?category=${cat.slug}`} className="detail__back">← {cat.en}</Link>
          <h1>{c.title}</h1>
          <p className="detail__lead">Taught by {c.teacher}. ★ {c.rating} · {c.students.toLocaleString("en-IN")} students · {c.lessons} lessons · {c.hours} hours</p>
          <h2>What you get</h2>
          <ul className="detail__list">{points.map((p) => <li key={p}>{p}</li>)}</ul>
        </div>
        <aside className="buy">
          <CategoryArt cat={cat} className="buy__thumb" />
          <p className="course__price"><strong>{formatPrice(c.price)}</strong>{c.oldPrice > 0 && <s>{formatPrice(c.oldPrice)}</s>}</p>
          <button className="btn btn--primary btn--lg buy__btn">{c.price === 0 ? "Start for free" : "Enroll now"}</button>
        </aside>
      </div>
      {related.length > 0 && (
        <div className="container detail__related">
          <h2>More in {cat.en}</h2>
          <div className="course-grid">{related.map((r) => <CourseCard key={r.id} course={r} />)}</div>
        </div>
      )}
    </section>
  );
}
