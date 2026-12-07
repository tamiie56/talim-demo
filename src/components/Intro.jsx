import { useCallback, useEffect, useRef, useState } from "react";
import { introWillPlay, markRevealed } from "../lib/intro.js";

const T_OPEN = 2000; // ms until the doors open
const T_DONE = 1300; // ms the opening takes

// Opening: the logo comes into focus on a hairline, the screen splits along that line like two doors,
// and the logo glides up into its place in the navbar while the hero starts underneath.
export default function Intro() {
  const [phase, setPhase] = useState(introWillPlay ? "load" : "gone"); // load -> open -> gone
  const logo = useRef(null);
  const timers = useRef([]);
  const opened = useRef(false);

  const open = useCallback(() => {
    if (opened.current) return;
    opened.current = true;
    timers.current.forEach(clearTimeout);
    timers.current = [];
    markRevealed();
    setPhase("open");

    // fly the logo onto the navbar logo (same image, so the hand-off is seamless)
    const el = logo.current;
    const target = document.querySelector(".nav__logo-img");
    if (el && target) {
      const a = el.getBoundingClientRect();
      const b = target.getBoundingClientRect();
      const s = b.width / a.width;
      const dx = b.left + b.width / 2 - (a.left + a.width / 2);
      const dy = b.top + b.height / 2 - (a.top + a.height / 2);
      el.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(${s})`;
    } else if (el) {
      el.style.opacity = "0";
    }
    timers.current.push(setTimeout(() => {
      setPhase("gone");
      document.documentElement.classList.remove("is-intro");
    }, T_DONE));
  }, []);

  useEffect(() => {
    if (!introWillPlay) return undefined;
    document.documentElement.classList.add("is-intro");
    timers.current.push(setTimeout(open, T_OPEN));
    const onKey = (e) => { if (e.key === "Escape") open(); };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      timers.current.forEach(clearTimeout);
      timers.current = [];
      document.documentElement.classList.remove("is-intro");
    };
  }, [open]);

  if (phase === "gone") return null;
  return (
    <div className={`intro intro--${phase}`} aria-hidden="true" onClick={open}>
      <div className="intro__door intro__door--top" />
      <div className="intro__door intro__door--bottom" />
      <span className="intro__line" />
      <div className="intro__logo" ref={logo}>
        <img src="/logo-full.png" alt="" />
      </div>
    </div>
  );
}
