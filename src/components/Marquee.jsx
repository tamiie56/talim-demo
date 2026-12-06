import { site } from "../data/site.js";

export default function Marquee() {
  const items = [...site.marquee, ...site.marquee];
  return (
    <div className="marquee" aria-label="Exams we prepare you for">
      <div className="marquee__track">
        {items.map((t, i) => (
          <span key={i} className="marquee__item"><i aria-hidden="true" />{t}</span>
        ))}
      </div>
    </div>
  );
}
