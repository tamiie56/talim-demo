import Photo from "./Photo.jsx";
import { photos } from "../data/photos.js";

// Photo cover for a category. Falls back to a tinted icon tile if the photo can't load.
export default function CategoryArt({ cat, className = "" }) {
  const id = photos.categories[cat.slug];
  const fallback = (
    <>
      <i className="art__dot art__dot--a" />
      <i className="art__dot art__dot--b" />
      <span className="art__icon" aria-hidden="true">{cat.icon}</span>
    </>
  );
  return (
    <div className={`art cat--${cat.tone} ${className}`}>
      {id ? <Photo id={id} w={640} alt={`${cat.en} students`} fallback={fallback} /> : fallback}
      <span className="art__range">{cat.range}</span>
    </div>
  );
}
