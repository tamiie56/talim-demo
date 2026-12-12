import { useCallback, useEffect, useRef, useState } from "react";
import Ring, { RING_SLUGS } from "./Ring.jsx";
import { introWillPlay, markRevealed } from "../lib/intro.js";
import { photos, px } from "../data/photos.js";

const T_MIN = 2600; // ms the intro shows at least (the ring needs ~1.5s to form)
const T_MAX = 4200; // ms at most, even if the photos are still loading
const T_DONE = 1300; // ms the opening takes
const PERSP = 1100; // keep in sync with .ring--intro perspective in CSS
const LIFT = 520; // px the logo steps toward the camera while it flies to the navbar, so no card can cover it
const WALL_URLS = RING_SLUGS.map((s) => px(photos.categories[s], 520));

// Opening: on a dark screen the logo comes into focus while a sphere of photo cards forms around it and turns (the logo sits at the centre of the sphere).
// Then the cards fly out past the camera, the dark fades away and the logo glides up into the navbar,
// while the hero (with its own ring) starts underneath.
export default function Intro() {
  const [phase, setPhase] = useState(introWillPlay ? "load" : "gone"); // load -> open -> gone
  const logo = useRef(null);
  const timers = useRef([]);
  const opened = useRef(false);
  const minDone = useRef(false);
  const photosDone = useRef(false);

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
      const k = (PERSP - LIFT) / PERSP; // the logo sits in the sphere's 3D space: undo the perspective grow from the lift
      const s = (b.width / a.width) * k;
      const dx = (b.left + b.width / 2 - (a.left + a.width / 2)) * k;
      const dy = (b.top + b.height / 2 - (a.top + a.height / 2)) * k;
      el.style.transform = `translate3d(calc(-50% + ${dx}px), calc(-50% + ${dy}px), ${LIFT}px) scale(${s})`;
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
    // open after the minimum time, once the wall photos are in (or the maximum time has passed)
    const tryOpen = () => { if (minDone.current && photosDone.current) open(); };
    timers.current.push(setTimeout(() => { minDone.current = true; tryOpen(); }, T_MIN));
    timers.current.push(setTimeout(open, T_MAX));
    let left = WALL_URLS.length;
    const settle = () => { left -= 1; if (left <= 0) { photosDone.current = true; tryOpen(); } };
    WALL_URLS.forEach((u) => { const im = new Image(); im.onload = settle; im.onerror = settle; im.src = u; });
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
      <div className="intro__bg" />
      <div className="intro__ring">
        {/* the logo is placed inside the ring's 3D space, at the centre of the sphere: cards on the near side pass in front of it, the far side behind it */}
        <Ring variant="intro" burst={phase === "open"} eager links={false}>
          <div className="intro__logo" ref={logo}>
            <img src="/logo-full.png" alt="" />
          </div>
        </Ring>
      </div>
    </div>
  );
}
