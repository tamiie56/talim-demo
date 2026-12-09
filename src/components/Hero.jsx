import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Ring from "./Ring.jsx";
import { heroSlides as slides } from "../data/heroSlides.js";
import { px } from "../data/photos.js";
import { site } from "../data/site.js";
import { useIntroGate } from "../lib/intro.js";
import { useI18n } from "../i18n/index.jsx";

const N = slides.length;
const DELAY = 5200; // ms per word (keep in sync with --slide-time in CSS)
const reduced = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export default function Hero() {
  const [idx, setIdx] = useState(0);
  const [prev, setPrev] = useState(null);
  const [ready, setReady] = useState(false);
  const [paused, setPaused] = useState(false);
  const [q, setQ] = useState("");
  const current = useRef(0);
  const touchX = useRef(null);
  const navigate = useNavigate();
  const { t } = useI18n();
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
    <section className={`hero ${ready ? "is-ready" : ""}`} id="top"
      onTouchStart={(e) => { touchX.current = e.touches[0].clientX; }} onTouchEnd={onTouchEnd}>
      <div className="wall" aria-hidden="true">
        <Ring variant="hero" run={ready} />
      </div>

      <div className="container hero__inner">
        <div className="hero__copy" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
          <p className="hero__title" role="heading" aria-level={1}>
            <span className="hline"><span>{t("Get ready for")}</span></span>
            <span className="roll">
              {slides.map((s, i) => (
                <span key={i} className={`roll__w ${ready && i === idx ? "is-active" : ""} ${i === prev ? "is-leaving" : ""}`}
                  style={{ "--bg": `url(${px(s.photo, 900)})` }} aria-hidden={i !== idx}>{t(s.word)}</span>
              ))}
            </span>
          </p>

          <div className="hero__stage">
            {slides.map((s, i) => (
              <div key={i} className={`astext ${ready && i === idx ? "is-active" : ""}`} aria-hidden={i !== idx}>
                <p className="astext__sub">{t(s.sub)}</p>
                <Link to={s.cta.to} tabIndex={i === idx ? 0 : -1} className="btn btn--primary btn--lg astext__cta">{t(s.cta.label)}</Link>
              </div>
            ))}
          </div>

          <form className="hero__search" onSubmit={search} role="search">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></svg>
            <input type="search" value={q} onChange={(e) => setQ(e.target.value)}
              placeholder={t("Search a class, exam or subject")} aria-label={t("Search courses")} />
            <button type="submit" aria-label={t("Search")}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
            </button>
          </form>

          <div className="paths" role="group" aria-label={t("Popular paths")}>
            {slides.map((s, i) => (
              <button key={i} type="button" className={`path ${i === idx ? "is-current" : ""}`} aria-current={i === idx} onClick={() => go(i)}>
                {t(s.tab)}
                <span className="path__line"><i key={`${idx}-${paused}`} className={i === idx ? (paused ? "is-full" : "is-run") : ""} /></span>
              </button>
            ))}
          </div>
          <p className="hero__proof">{t(site.stats)}</p>
        </div>
      </div>
    </section>
  );
}
