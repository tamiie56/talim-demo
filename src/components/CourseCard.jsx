import { Link } from "react-router-dom";
import { getCategory } from "../data/categories.js";
import CategoryArt from "./CategoryArt.jsx";
import { useI18n } from "../i18n/index.jsx";

export default function CourseCard({ course: c }) {
  const { t, num, price, cn } = useI18n();
  const cat = getCategory(c.category);
  return (
    <Link to={`/courses/${c.id}`} className="course">
      <CategoryArt cat={cat} className="course__thumb" />
      <div className="course__body">
        <span className="course__cat">{cn(cat.slug)}</span>
        <h3>{t(c.title)}</h3>
        <p className="course__teacher">{t(c.teacher)}</p>
        <p className="course__meta">{c.rating > 0 ? t("★ {rating} · {students} students · {lessons} lessons", { rating: num(c.rating, 1), students: num(c.students), lessons: c.lessons }) : t("New · {students} students · {lessons} lessons", { students: num(c.students), lessons: c.lessons })}</p>
        <p className="course__price">
          <strong>{price(c.price)}</strong>
          {c.oldPrice > 0 && <s>{price(c.oldPrice)}</s>}
        </p>
      </div>
    </Link>
  );
}
