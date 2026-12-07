import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Photo from "./Photo.jsx";
import { heroSlides as slides, heroWall } from "../data/heroSlides.js";
import { getCategory } from "../data/categories.js";
import { photos, px } from "../data/photos.js";
import { site } from "../data/site.js";
import { useIntroGate } from "../lib/intro.js";

const N = slides.length;
const DELAY = 5200; // ms per word (keep in sync with --slide-time in CSS)
const reduced = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function WallCard({ slug }) {
  const c = getCategory(slug);
  if (!c) return null;
  return (
    <Link to={`/courses?category=${slug}`} className="wcard" tabIndex={-1}>
      <Photo id={photos.categories[slug]} w={520} className="wcard__img" />
      <span className="wcard__cap">
        <strong>{c.en}</strong>
        <em>{c.range}</em>
      </span>
    </Link>
  );
}

export default function Hero() {
  const [idx, setIdx] = useState(0);
  const [prev, setPrev] = useState(null);
  const [ready, setReady] = useState(false);
  const [paused, setPaused] = useState(false);
  const [q, setQ] = useState("");
  const root = useRef(null);
  const current = useRef(0);
  const touchX = useRef(null);
  const navigate = useNavigate();
  const open = useIntroGate(); // waits for the opening animation

  const go = useCallback((n) => {
    const next = (n + N) % N;
    if (next === current.current) return;
    setPrev(current.current);
    current.current = next;
    setIdx(next);
  }, []);

  useEffect(() => {
    if (!open) return undefined;
    const id = requestAnimationFrame(() => setReady(true));
    return () => cancelAnimationFrame(id);
  }, [open]);

  useEffect(() => {
    if (prev === null) return undefined;
    const t = setTimeout(() => setPrev(null), 1100);
    return () => clearTimeout(t);
  }, [prev]);

  useEffect(() => {
    if (!ready || paused || reduced()) return undefined;
    const t = setTimeout(() => go(idx + 1), DELAY);
    return () => clearTimeout(t);
  }, [idx, paused, ready, go]);

  // the wall leans a little against the pointer
  const onMove = (e) => {
    const el = root.current;
    if (!el || reduced() || e.pointerType === "touch") return;
    const r = el.getBoundingClientRect();
    el.style.setProperty("--px", (((e.clientX - r.left) / r.width - 0.5) * 2).toFixed(3));
    el.style.setProperty("--py", (((e.clientY - r.top) / r.height - 0.5) * 2).toFixed(3));
  };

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
    <section ref={root} className={`hero ${ready ? "is-ready" : ""}`} id="top" onPointerMove={onMove}
      onTouchStart={(e) => { touchX.current = e.touches[0].clientX; }} onTouchEnd={onTouchEnd}>
      <div className="wall" aria-hidden="true">
        <div className="wall__tilt">
          {heroWall.map((col, c) => (
            <div className={`wall__col wall__col--${c}`} key={c}>
              <div className="wall__track">
                {[0, 1].map((copy) => (
                  <div className="wall__set" key={copy}>
                    {col.map((slug) => <WallCard key={slug} slug={slug} />)}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="container hero__inner">
        <div className="hero__copy" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
          <p className="hero__title" role="heading" aria-level={1}>
            <span className="hline"><span>Get ready for</span></span>
            <span className="roll">
              {slides.map((s, i) => (
                <span key={i} className={`roll__w ${ready && i === idx ? "is-active" : ""} ${i === prev ? "is-leaving" : ""}`}
                  style={{ "--bg": `url(${px(s.photo, 900)})` }} aria-hidden={i !== idx}>{s.word}</span>
              ))}
            </span>
          </p>

          <div className="hero__stage">
            {slides.map((s, i) => (
              <div key={i} className={`astext ${ready && i === idx ? "is-active" : ""}`} aria-hidden={i !== idx}>
                <p className="astext__sub">{s.sub}</p>
                <Link to={s.cta.to} tabIndex={i === idx ? 0 : -1} className="btn btn--primary btn--lg astext__cta">{s.cta.label}</Link>
              </div>
            ))}
          </div>

          <form className="hero__search" onSubmit={search} role="search">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></svg>
            <input type="search" value={q} onChange={(e) => setQ(e.target.value)}
              placeholder="Search a class, exam or subject" aria-label="Search courses" />
            <button type="submit" aria-label="Search">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
            </button>
          </form>

          <div className="paths" role="group" aria-label="Popular paths">
            {slides.map((s, i) => (
              <button key={i} type="button" className={`path ${i === idx ? "is-current" : ""}`} aria-current={i === idx} onClick={() => go(i)}>
                {s.tab}
                <span className="path__line"><i key={`${idx}-${paused}`} className={i === idx ? (paused ? "is-full" : "is-run") : ""} /></span>
              </button>
            ))}
          </div>
          <p className="hero__proof">{site.stats}</p>
        </div>
      </div>
    </section>
  );
}
