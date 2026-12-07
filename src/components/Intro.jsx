import { useEffect, useRef, useState } from "react";
import { introWillPlay, markRevealed } from "../lib/intro.js";

const STRIPS = 5;
const COUNT_MS = 2000; // how long the counter runs
const START_MS = 250;
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

// Opening sequence: wordmark rises, counter runs to 100, then five strips lift away
// (alternating up / down, like the photo wall) and the hero starts underneath.
export default function Intro() {
  const [phase, setPhase] = useState(introWillPlay ? "load" : "gone"); // load -> out -> lift -> gone
  const num = useRef(null);
  const bar = useRef(null);

  useEffect(() => {
    if (!introWillPlay) return undefined;
    const root = document.documentElement;
    root.classList.add("is-intro");
    let raf = 0;
    let t0 = 0;
    const timers = [];

    const finish = () => {
      setPhase("out");
      timers.push(setTimeout(() => { markRevealed(); setPhase("lift"); }, 450));
      timers.push(setTimeout(() => { setPhase("gone"); root.classList.remove("is-intro"); }, 450 + 1500));
    };
    const tick = (now) => {
      if (!t0) t0 = now;
      const t = Math.min(Math.max((now - t0 - START_MS) / COUNT_MS, 0), 1);
      const e = ease(t);
      if (num.current) num.current.textContent = String(Math.round(e * 100)).padStart(2, "0");
      if (bar.current) bar.current.style.transform = `scaleX(${e})`;
      if (t < 1) raf = requestAnimationFrame(tick); else finish();
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      timers.forEach(clearTimeout);
      root.classList.remove("is-intro");
    };
  }, []);

  if (phase === "gone") return null;
  return (
    <div className={`intro intro--${phase}`} aria-hidden="true">
      <div className="intro__strips">
        {Array.from({ length: STRIPS }, (_, k) => <i key={k} style={{ "--k": k }} />)}
      </div>
      <div className="intro__content">
        <div className="intro__brand">
          <img src="/logo-icon.png" alt="" className="intro__icon" />
          <span className="intro__word">
            {"Talim".split("").map((ch, k) => (
              <span className="intro__ch" key={k}><span style={{ "--k": k }}>{ch}</span></span>
            ))}
          </span>
        </div>
        <div className="intro__count"><span ref={num}>00</span></div>
        <div className="intro__bar"><i ref={bar} /></div>
      </div>
    </div>
  );
}
