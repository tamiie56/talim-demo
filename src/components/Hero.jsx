import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Photo from "./Photo.jsx";
import { heroSlides as slides } from "../data/heroSlides.js";

const N = slides.length;
const DELAY = 6500; // ms per slide (keep in sync with --slide-time in CSS)
const pad = (n) => String(n).padStart(2, "0");

export default function Hero() {
  const [idx, setIdx] = useState(0);
  const [prev, setPrev] = useState(null);
  const [paused, setPaused] = useState(false);
  const [q, setQ] = useState("");
  const current = useRef(0);
  const touchX = useRef(null);
  const navigate = useNavigate();

  const go = useCallback((n) => {
    const next = (n + N) % N;
    if (next === current.current) return;
    setPrev(current.current);
    current.current = next;
    setIdx(next);
  }, []);

  // remove the "leaving" slide once its transition has finished
  useEffect(() => {
    if (prev === null) return undefined;
    const t = setTimeout(() => setPrev(null), 1300);
    return () => clearTimeout(t);
  }, [prev]);

  // autoplay
  useEffect(() => {
    if (paused || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return undefined;
    const t = setTimeout(() => go(idx + 1), DELAY);
    return () => clearTimeout(t);
  }, [idx, paused, go]);

  const search = (e) => {
    e.preventDefault();
    navigate(q.trim() ? `/courses?q=${encodeURIComponent(q.trim())}` : "/courses");
  };
  const onTouchEnd = (e) => {
    if (touchX.current === null) return;
    const dx = e.changedTouches[0].clientX - touchX.current;
    touchX.current = null;
    if (Math.abs(dx) > 50) go(idx + (dx < 0 ? 1 : -1));
  };

  return (
    <section className="hero" id="top"
      onTouchStart={(e) => { touchX.current = e.touches[0].clientX; }} onTouchEnd={onTouchEnd}>
      <div className="hero__media" aria-hidden="true">
        {slides.map((s, i) => (
          <div key={i} className={`hmedia ${i === idx ? "is-active" : ""} ${i === prev ? "is-prev" : ""}`}>
            <Photo id={s.photo} w={1400} eager className="hmedia__img" />
          </div>
        ))}
        <div className="hero__shade" />
      </div>

      <div className="container hero__content"
        onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
        <div className="hero__stage">
          {slides.map((s, i) => (
            <div key={i} className={`stext ${i === idx ? "is-active" : ""}`} aria-hidden={i !== idx}>
              <p className="stext__title" role="heading" aria-level={i === 0 ? 1 : 2}>
                {s.lines.map((l, j) => (
                  <span className="line" key={j}><span style={{ transitionDelay: `${0.5 + j * 0.12}s` }}>{l}</span></span>
                ))}
              </p>
              <p className="stext__sub" style={{ transitionDelay: "1s" }}>{s.sub}</p>
              <Link to={s.cta.to} tabIndex={i === idx ? 0 : -1} className="btn btn--primary btn--lg stext__cta" style={{ transitionDelay: "1.15s" }}>
                {s.cta.label}
              </Link>
            </div>
          ))}
        </div>

        <form className="hero__search" onSubmit={search} role="search">
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)}
            placeholder="Search a class, exam or subject" aria-label="Search courses" />
          <button className="btn btn--primary" type="submit">Search</button>
        </form>

        <div className="hero__controls">
          <div className="hero__bars">
            {slides.map((_, i) => (
              <button key={i} className="hbar" aria-label={`Go to slide ${i + 1}`} onClick={() => go(i)}>
                <span className="hbar__track">
                  <i key={`${idx}-${paused}`} className={i === idx ? (paused ? "is-full" : "is-run") : ""} />
                </span>
              </button>
            ))}
          </div>
          <span className="hero__count">{pad(idx + 1)} / {pad(N)}</span>
          <div className="hero__arrows">
            <button aria-label="Previous slide" onClick={() => go(idx - 1)}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M15 6l-6 6 6 6" /></svg>
            </button>
            <button aria-label="Next slide" onClick={() => go(idx + 1)}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 6l6 6-6 6" /></svg>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
