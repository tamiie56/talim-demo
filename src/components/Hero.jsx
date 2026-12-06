import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { heroSlides as slides } from "../data/heroSlides.js";

const N = slides.length;
const DELAY = 7500; // ms per slide (keep in sync with --slide-time in CSS)
const ROWS = 8;
const pad = (n) => String(n).padStart(2, "0");
const bn = (n) => String(n).replace(/\d/g, (d) => "০১২৩৪৫৬৭৮৯"[d]);
const reduced = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// position of an element inside `root`, ignoring any CSS transforms
function offsetIn(el, root) {
  let x = 0, y = 0;
  while (el && el !== root) { x += el.offsetLeft; y += el.offsetTop; el = el.offsetParent; }
  return { x, y };
}

// Pencil scribble that stays inside a bubble: a zig-zag of diagonal strokes, slightly uneven like a hand.
const SCRIBBLE = (() => {
  const R = 8.4, C = 12, pts = [];
  const ts = [-7, -4.6, -2.2, 0.2, 2.6, 5, 7];
  ts.forEach((t, i) => {
    const h = Math.sqrt(Math.max(R * R - t * t, 1)) - (i % 3 === 1 ? 0.7 : 0);
    const px = C + t * 0.7071, py = C + t * 0.7071;
    const a = [px + h * 0.7071, py - h * 0.7071];
    const b = [px - h * 0.7071, py + h * 0.7071];
    pts.push(i % 2 === 0 ? [a, b] : [b, a]);
  });
  return pts.map(([m, n], i) => `${i ? "L" : "M"}${m[0].toFixed(1)} ${m[1].toFixed(1)} L${n[0].toFixed(1)} ${n[1].toFixed(1)}`).join(" ");
})();

function Bubble({ on, label, text, small, onClick, refCb }) {
  const Tag = onClick ? "button" : "span";
  const props = onClick ? { type: "button", onClick, tabIndex: -1, "aria-label": label } : {};
  return (
    <Tag ref={refCb} className={`bub ${small ? "bub--s" : ""} ${on ? "is-on" : ""}`} {...props}>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <circle className="bub__ring" cx="12" cy="12" r="10.5" />
        <path className="bub__mark" d={SCRIBBLE} pathLength="1" />
      </svg>
      {text ? <span className="bub__txt">{text}</span> : null}
    </Tag>
  );
}

const OUT = { x: 360, y: -70 }; // where the pencil rests when it is not writing

// One printed answer sheet. The active sheet gets filled in by a pencil; the others show the finished sheet.
function Sheet({ data, active }) {
  const { title, meta, roll, picks, opts, score } = data;
  const rootRef = useRef(null);
  const targets = useRef([]);
  const quick = reduced();
  const [rollOn, setRollOn] = useState(!active || quick);
  const [at, setAt] = useState(!active || quick ? ROWS : 0); // row the pencil is on
  const [done, setDone] = useState(!active || quick ? ROWS : 0); // rows already marked
  const [fin, setFin] = useState(!active || quick);
  const [user, setUser] = useState({}); // bubbles the visitor ticks themselves
  const [pen, setPen] = useState(OUT);

  useEffect(() => {
    if (!active || quick) return undefined;
    const t = [setTimeout(() => setRollOn(true), 650)];
    for (let i = 1; i <= ROWS; i += 1) {
      const T = 1400 + (i - 1) * 520;
      t.push(setTimeout(() => setAt(i), T), setTimeout(() => setDone(i), T + 330));
    }
    t.push(setTimeout(() => setFin(true), 1400 + (ROWS - 1) * 520 + 800));
    return () => t.forEach(clearTimeout);
  }, [active, quick]);

  // move the pencil tip onto the bubble it is about to mark (or away when finished)
  useEffect(() => {
    if (!active || quick || !rootRef.current) return;
    if (fin) { setPen(OUT); return; }
    const el = targets.current[Math.max(at, 1) - 1];
    if (!el) return;
    const o = offsetIn(el, rootRef.current);
    setPen({ x: o.x + el.offsetWidth / 2, y: o.y + el.offsetHeight / 2 });
  }, [active, quick, at, fin]);

  const toggle = (k) => setUser((u) => ({ ...u, [k]: !u[k] }));

  return (
    <div className="sheet" ref={rootRef}>
      <header className="sheet__head">
        <img src="/logo-icon.png" alt="" width="34" height="34" />
        <div>
          <strong>{title}</strong>
          <span>{meta}</span>
        </div>
      </header>

      <div className="sheet__body">
        <div className="sheet__side">
          <div className="roll">
            <p className="roll__label">Roll no.</p>
            <div className="roll__cols">
              {roll.map((d, c) => (
                <div className="roll__col" key={c}>
                  <span className="roll__box">{rollOn ? bn(d) : ""}</span>
                  {Array.from({ length: 10 }, (_, n) => (
                    <Bubble key={n} small on={rollOn && n === d} />
                  ))}
                </div>
              ))}
            </div>
          </div>
          <div className={`stamp ${fin ? "is-on" : ""}`}>
            <small>Checked</small>
            <strong>{score}</strong>
          </div>
        </div>

        <ol className="answers">
          {Array.from({ length: ROWS }, (_, r) => (
            <li className="arow" key={r}>
              <span className="arow__n">{bn(r + 1)}</span>
              {opts.map((o, k) => {
                const key = `${r}-${k}`;
                return (
                  <Bubble key={k} text={o} label={`Question ${r + 1}, option ${o}`}
                    on={(picks[r] === k && done > r) || !!user[key]}
                    refCb={picks[r] === k ? (el) => { targets.current[r] = el; } : undefined}
                    onClick={() => toggle(key)} />
                );
              })}
            </li>
          ))}
        </ol>
      </div>

      {active && !quick ? (
        <div className={`pencil ${fin ? "" : "is-on"}`}
          style={{ transform: `translate(${pen.x - 8}px, ${pen.y - 170}px) rotate(${fin ? 62 : 30}deg)` }} aria-hidden="true">
          <svg key={done} viewBox="0 0 16 170" width="16" height="170">
            <path d="M0 2a8 2 0 0 1 16 0v20H0z" fill="#e8c6c8" />
            <path d="M0 22h16v10H0z" fill="#b9bcc4" />
            <path d="M0 32h16v110H0z" fill="#e5262d" />
            <path d="M4 32h3v110H4z" fill="#fff" opacity=".22" />
            <path d="M0 142h16l-8 28z" fill="#e6c79d" />
            <path d="M5.4 160.5h5.2L8 170z" fill="#17181c" />
          </svg>
        </div>
      ) : null}
    </div>
  );
}

export default function Hero() {
  const [idx, setIdx] = useState(0);
  const [prev, setPrev] = useState(null);
  const [paused, setPaused] = useState(false);
  const [q, setQ] = useState("");
  const current = useRef(0);
  const touchX = useRef(null);
  const deskRef = useRef(null);
  const navigate = useNavigate();

  const go = useCallback((n) => {
    const next = (n + N) % N;
    if (next === current.current) return;
    setPrev(current.current);
    current.current = next;
    setIdx(next);
  }, []);

  // clear the "leaving" sheet once its animation has finished
  useEffect(() => {
    if (prev === null) return undefined;
    const t = setTimeout(() => setPrev(null), 1100);
    return () => clearTimeout(t);
  }, [prev]);

  // autoplay
  useEffect(() => {
    if (paused || reduced()) return undefined;
    const t = setTimeout(() => go(idx + 1), DELAY);
    return () => clearTimeout(t);
  }, [idx, paused, go]);

  // the pile of sheets leans slightly towards the pointer
  const onMove = (e) => {
    const el = deskRef.current;
    if (!el || reduced() || e.pointerType === "touch") return;
    const r = el.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width - 0.5;
    const py = (e.clientY - r.top) / r.height - 0.5;
    el.style.setProperty("--ry", `${(px * 9).toFixed(2)}deg`);
    el.style.setProperty("--rx", `${(-py * 7).toFixed(2)}deg`);
    el.style.setProperty("--sx", `${(px * 100).toFixed(1)}%`);
  };
  const onLeave = () => {
    const el = deskRef.current;
    if (!el) return;
    el.style.setProperty("--ry", "0deg");
    el.style.setProperty("--rx", "0deg");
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
      <div className="container hero__grid">
        <div className="hero__copy" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
          <div className="hero__stage">
            {slides.map((s, i) => (
              <div key={i} className={`stext ${i === idx ? "is-active" : ""}`} aria-hidden={i !== idx}>
                <p className="stext__title" role="heading" aria-level={i === 0 ? 1 : 2}>
                  {s.lines.map((l, j) => (
                    <span className="line" key={j}><span style={{ transitionDelay: `${0.35 + j * 0.12}s` }}>{l}</span></span>
                  ))}
                </p>
                <p className="stext__sub" style={{ transitionDelay: "0.9s" }}>{s.sub}</p>
                <Link to={s.cta.to} tabIndex={i === idx ? 0 : -1} className="btn btn--primary btn--lg stext__cta" style={{ transitionDelay: "1.05s" }}>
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
            <div className="ticks" role="group" aria-label="Slides">
              {slides.map((_, i) => (
                <button key={i} className={`tick ${i === idx ? "is-current" : ""}`} aria-label={`Go to slide ${i + 1}`} aria-current={i === idx} onClick={() => go(i)}>
                  <i key={`${idx}-${paused}`} className={i === idx ? (paused ? "is-full" : "is-run") : ""} />
                </button>
              ))}
            </div>
            <span className="hero__count">{pad(idx + 1)} / {pad(N)}</span>
            <div className="hero__arrows">
              <button aria-label="Previous slide" onClick={() => go(idx - 1)}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M15 6l-6 6 6 6" /></svg>
              </button>
              <button aria-label="Next slide" onClick={() => go(idx + 1)}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 6l6 6-6 6" /></svg>
              </button>
            </div>
          </div>
        </div>

        <div className="desk" aria-hidden="true" onPointerMove={onMove} onPointerLeave={onLeave}
          onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
          <div className="desk__pile" ref={deskRef}>
            {slides.map((s, i) => {
              const depth = (i - idx + N) % N;
              return (
                <div key={i} className={`paper d${depth} ${i === prev ? "is-leaving" : ""}`} >
                  <Sheet key={i === idx ? "live" : "done"} data={s.sheet} active={i === idx} />
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
