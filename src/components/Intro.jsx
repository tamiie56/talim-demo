import { useEffect, useRef, useState } from "react";
import Photo from "./Photo.jsx";
import { introWillPlay, markRevealed } from "../lib/intro.js";
import { px } from "../data/photos.js";

const STRIPS = 5;
// Each beat: a big Bangla word, its English meaning, and a photo card that wipes in beside it.
const BEATS = [
  { bn: "শিখুন", en: "Learn", photo: 4778621 },
  { bn: "অনুশীলন", en: "Practice", photo: 3471028 },
  { bn: "সফল হোন", en: "Succeed", photo: 7972537 },
];
// timeline (ms)
const T_BEAT = 300;     // first word appears
const T_STEP = 720;     // time between words
const T_LOCKUP = T_BEAT + T_STEP * BEATS.length; // logo lockup
const T_OUT = T_LOCKUP + 1100;                    // content fades away
const T_LIFT = T_OUT + 380;                       // curtain lifts, hero starts
const T_GONE = T_LIFT + 1500;

// Opening sequence: a red light sweeps across while three Bangla words and photo cards come and go,
// the logo locks up, then five strips lift away (alternating up / down, like the photo wall).
export default function Intro() {
  const [phase, setPhase] = useState(introWillPlay ? "load" : "gone"); // load -> out -> lift -> gone
  const [step, setStep] = useState(-1); // 0..2 words, 3 lockup
  const timers = useRef([]);
  const lifted = useRef(false);

  useEffect(() => {
    if (!introWillPlay) return undefined;
    const root = document.documentElement;
    root.classList.add("is-intro");
    const at = (ms, fn) => timers.current.push(setTimeout(fn, ms));
    BEATS.forEach((b) => { const im = new Image(); im.src = px(b.photo, 700); }); // warm the cache
    BEATS.forEach((_, i) => at(T_BEAT + T_STEP * i, () => setStep(i)));
    at(T_LOCKUP, () => setStep(BEATS.length));
    at(T_OUT, () => setPhase("out"));
    at(T_LIFT, () => { lifted.current = true; markRevealed(); setPhase("lift"); });
    at(T_GONE, () => { setPhase("gone"); root.classList.remove("is-intro"); });
    return () => {
      timers.current.forEach(clearTimeout);
      timers.current = [];
      root.classList.remove("is-intro");
    };
  }, []);

  // click or Escape jumps straight to the curtain lift
  const skip = () => {
    if (phase !== "load" || lifted.current) return;
    timers.current.forEach(clearTimeout);
    timers.current = [];
    lifted.current = true;
    setPhase("out");
    timers.current.push(setTimeout(() => { markRevealed(); setPhase("lift"); }, 300));
    timers.current.push(setTimeout(() => { setPhase("gone"); document.documentElement.classList.remove("is-intro"); }, 1900));
  };
  useEffect(() => {
    if (!introWillPlay) return undefined;
    const onKey = (e) => { if (e.key === "Escape") skip(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  if (phase === "gone") return null;
  const state = (i) => (i === step ? "is-on" : i < step ? "is-off" : "");
  const lockup = step >= BEATS.length;

  return (
    <div className={`intro intro--${phase}`} aria-hidden="true" onClick={skip}>
      <div className="intro__strips">
        {Array.from({ length: STRIPS }, (_, k) => <i key={k} style={{ "--k": k }} />)}
      </div>
      <div className="intro__content">
        <span className="intro__scan" />

        <div className={`intro__words ${lockup ? "is-gone" : ""}`}>
          {BEATS.map((b, i) => (
            <p key={i} className={`iw ${state(i)}`}>
              <span className="iw__mask"><span className="iw__bn">{b.bn}</span></span>
              <span className="iw__mask iw__mask--en"><span className="iw__en">{b.en}</span></span>
            </p>
          ))}
        </div>

        <div className={`intro__cards ${lockup ? "is-gone" : ""}`}>
          {BEATS.map((b, i) => (
            <div key={i} className={`ic ${state(i)}`}>
              <Photo id={b.photo} w={700} eager className="ic__img" />
            </div>
          ))}
        </div>

        {lockup ? (
          <div className="intro__brand">
            <img src="/logo-icon.png" alt="" className="intro__icon" />
            <span className="intro__word">
              {"Talim".split("").map((ch, k) => (
                <span className="intro__ch" key={k}><span style={{ "--k": k }}>{ch}</span></span>
              ))}
            </span>
          </div>
        ) : null}
      </div>
    </div>
  );
}
