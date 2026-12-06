// Illustrated thumbnail for a category: big icon, floating shapes and a level pill.
export default function CategoryArt({ cat, className = "" }) {
  return (
    <div className={`art cat--${cat.tone} ${className}`}>
      <i className="art__dot art__dot--a" />
      <i className="art__dot art__dot--b" />
      <i className="art__dot art__dot--c" />
      <span className="art__icon" aria-hidden="true">{cat.icon}</span>
      <span className="art__range">{cat.range}</span>
    </div>
  );
}
