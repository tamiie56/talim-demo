import { useCallback, useEffect, useRef, useState } from "react";
import Photo from "./Photo.jsx";
import { introWillPlay, markRevealed } from "../lib/intro.js";
import { heroWall } from "../data/heroSlides.js";
import { getCategory } from "../data/categories.js";
import { photos, px } from "../data/photos.js";

const T_MIN = 2000; // ms the intro shows at least
const T_MAX = 3800; // ms at most, even if the photos are still loading
const T_DONE = 1300; // ms the opening takes

// Same cards as the hero wall, laid out as a wider tilted wall of columns that drift in opposite directions.
const SLUGS = heroWall.flat();
const COLS = Array.from({ length: 9 }, (_, c) => Array.from({ length: 6 }, (_, k) => SLUGS[(c * 4 + k) % SLUGS.length]));
const WALL_URLS = SLUGS.map((s) => px(photos.categories[s], 520));

function IntroWall() {
  return (
    <div className="intro__stage">
      <div className="iwall__tilt">
        {COLS.map((col, c) => (
          <div className="iwall__col" key={c}>
            <div className="iwall__track">
              {[0, 1].map((copy) => (
                <div className="wall__set" key={copy}>
                  {col.map((slug) => {
                    const cat = getCategory(slug);
                    return (
                      <div className="wcard" key={slug}>
                        <Photo id={photos.categories[slug]} w={520} className="wcard__img" eager />
                        <span className="wcard__cap"><strong>{cat?.en}</strong><em>{cat?.range}</em></span>
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
      <div className="intro__shade" />
    </div>
  );
}

// Opening: a dark photo wall drifts behind the logo, which comes into focus on a hairline. The screen then
// splits along that line like two doors (the wall splits with it), and the logo glides up into its place
// in the navbar while the hero and its own wall start underneath.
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
      <div className="intro__door intro__door--top"><IntroWall /></div>
      <div className="intro__door intro__door--bottom"><IntroWall /></div>
      <span className="intro__line" />
      <div className="intro__logo" ref={logo}>
        <img src="/logo-full.png" alt="" />
      </div>
    </div>
  );
}
