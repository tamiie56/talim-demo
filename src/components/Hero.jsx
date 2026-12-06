import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Photo from "./Photo.jsx";
import { site } from "../data/site.js";
import { photos } from "../data/photos.js";
import { getCategory } from "../data/categories.js";

const quick = ["ssc", "hsc", "bcs", "admission-medical", "admission-engineering", "ielts"];

export default function Hero() {
  const root = useRef(null);
  const [q, setQ] = useState("");
  const navigate = useNavigate();

  // Photos drift at different speeds while scrolling (parallax).
  useEffect(() => {
    const el = root.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return undefined;
    const items = el.querySelectorAll("[data-speed]");
    const onScroll = () => {
      const y = Math.min(window.scrollY, 500);
      items.forEach((n) => { n.style.transform = `translateY(${y * Number(n.dataset.speed)}px)`; });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const search = (e) => {
    e.preventDefault();
    navigate(q.trim() ? `/courses?q=${encodeURIComponent(q.trim())}` : "/courses");
  };

  return (
    <section className="hero" id="top" ref={root}>
      <div className="container hero__inner">
        <div className="hero__copy">
          <h1>Every class.<br />Every exam.<br />One place to learn.</h1>
          <p className="hero__sub">
            Video lessons, live doubt-solving and daily practice for Class 1 to university, admission tests and BCS, in Bangla and English.
          </p>

          <form className="hero__search" onSubmit={search} role="search">
            <input type="search" value={q} onChange={(e) => setQ(e.target.value)}
              placeholder="Search a class, exam or subject" aria-label="Search courses" />
            <button className="btn btn--primary" type="submit">Search</button>
          </form>

          <div className="hero__quick">
            <span>Popular:</span>
            {quick.map((slug) => (
              <Link key={slug} to={`/courses?category=${slug}`}>{getCategory(slug).en}</Link>
            ))}
          </div>
          <p className="hero__proof">{site.stats}</p>
        </div>

        <div className="collage" aria-hidden="true">
          <div className="collage__item collage__item--main">
            <div className="collage__inner" data-speed="0.05"><Photo id={photos.hero} w={1000} /></div>
          </div>
          <div className="collage__item collage__item--a">
            <div className="collage__inner" data-speed="-0.04"><Photo id={7973203} w={700} /></div>
          </div>
          <div className="collage__item collage__item--b">
            <div className="collage__inner" data-speed="0.05"><Photo id={8419207} w={700} /></div>
          </div>
        </div>
      </div>
    </section>
  );
}
