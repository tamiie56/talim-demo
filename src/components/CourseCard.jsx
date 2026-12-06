import { Link } from "react-router-dom";
import { getCategory } from "../data/categories.js";
import CategoryArt from "./CategoryArt.jsx";
import { formatPrice } from "../data/courses.js";

export default function CourseCard({ course: c }) {
  const cat = getCategory(c.category);
  return (
    <Link to={`/courses/${c.id}`} className="course">
      <CategoryArt cat={cat} className="course__thumb" />
      <div className="course__body">
        <span className="course__cat">{cat.en}</span>
        <h3>{c.title}</h3>
        <p className="course__teacher">{c.teacher}</p>
        <p className="course__meta">★ {c.rating} · {c.students.toLocaleString("en-IN")} students · {c.lessons} lessons</p>
        <p className="course__price">
          <strong>{formatPrice(c.price)}</strong>
          {c.oldPrice > 0 && <s>{formatPrice(c.oldPrice)}</s>}
        </p>
      </div>
    </Link>
  );
}
