import Photo from "./Photo.jsx";
import { photos } from "../data/photos.js";
import { useI18n } from "../i18n/index.jsx";

// Photo cover for a category. Falls back to a tinted icon tile if the photo can't load.
export default function CategoryArt({ cat, className = "" }) {
  const { t, cn } = useI18n();
  const id = photos.categories[cat.slug];
  const fallback = (
    <>
      <i className="art__dot art__dot--a" />
      <i className="art__dot art__dot--b" />
    </>
  );
  return (
    <div className={`art cat--${cat.tone} ${className}`}>
      {id ? <Photo id={id} w={640} alt={t("{name} students", { name: cn(cat.slug) })} fallback={fallback} /> : fallback}
      <span className="art__range">{t(cat.range)}</span>
    </div>
  );
}
