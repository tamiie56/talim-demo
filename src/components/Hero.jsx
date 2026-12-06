import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Photo from "./Photo.jsx";
import { heroSlides as slides } from "../data/heroSlides.js";
import { site } from "../data/site.js";

const N = slides.length;
const DELAY = 7500; // ms per slide (keep in sync with --slide-time in CSS)
const reduced = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export default function Hero() {
  const [idx, setIdx] = useState(0);
  const [paused, setPaused] = useState(false);
  const [q, setQ] = useState("");
  const stripRef = useRef(null);
  const touchX = useRef(null);
  const navigate = useNavigate();

  const go = useCallback((n) => setIdx((n + N) % N), []);

  // autoplay
  useEffect(() => {
    if (paused || reduced()) return undefined;
    const t = setTimeout(() => go(idx + 1), DELAY);
    return () => clearTimeout(t);
  }, [idx, paused, go]);

  // the photo inside the open panel drifts a little against the pointer
  const onMove = (e) => {
    const el = stripRef.current;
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
    <section className="hero" id="top"
      onTouchStart={(e) => { touchX.current = e.touches[0].clientX; }} onTouchEnd={onTouchEnd}>
      <div className="container">
        <div className="hero__top" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
          <div className="hero__stage">
            {slides.map((s, i) => (
              <p key={i} className={`stext__title ${i === idx ? "is-active" : ""}`} role="heading" aria-level={i === 0 ? 1 : 2} aria-hidden={i !== idx}>
                {s.lines.map((l, j) => (
                  <span className="line" key={j}><span style={{ transitionDelay: `${0.25 + j * 0.1}s` }}>{l}</span></span>
                ))}
              </p>
            ))}
          </div>

          <div className="hero__aside">
            <div className="hero__stage">
              {slides.map((s, i) => (
                <div key={i} className={`astext ${i === idx ? "is-active" : ""}`} aria-hidden={i !== idx}>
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
            <p className="hero__proof">{site.stats}</p>
          </div>
        </div>

        <div className="panels" ref={stripRef} onPointerMove={onMove}
          onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
          {slides.map((s, i) => {
            const on = i === idx;
            return (
              <div key={i} className={`pnl ${on ? "is-active" : ""}`} style={{ "--i": i }}>
                <div className="pnl__media"><Photo id={s.photo} w={1200} eager className="pnl__img" /></div>
                <div className="pnl__shade" />
                {!on ? <button type="button" className="pnl__hit" onClick={() => go(i)} aria-label={`Show ${s.panel.name}`} /> : null}
                <span className="pnl__tab" aria-hidden={on}>{s.panel.name}</span>
                <div className="pnl__body" aria-hidden={!on}>
                  <strong>{s.panel.name}</strong>
                  <span>{s.panel.meta}</span>
                </div>
                {on ? (
                  <>
                    <Link to={s.cta.to} className="pnl__go" aria-label={s.cta.label}>
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M7 17L17 7M8 7h9v9" /></svg>
                    </Link>
                    <span className="pnl__track"><i key={`${idx}-${paused}`} className={paused ? "is-full" : "is-run"} /></span>
                  </>
                ) : null}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
