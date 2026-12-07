import { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import Photo from "./Photo.jsx";
import { getCategory } from "../data/categories.js";
import { photos } from "../data/photos.js";

// A 3D ring of photo cards: every card keeps facing you while the ring turns, cards at the back
// fade out and the ring leans a little towards the pointer. Used by the hero (variant "hero")
// and the opening (variant "intro", which also supports `burst`: the cards fly past the camera).
export const RING_SLUGS = [
  "bcs", "hsc", "admission-medical", "bank", "primary", "ielts",
  "admission-university", "english", "admission-engineering", "university", "madrasa", "govt-job",
];

const RATIOS = [1.3, 1, 1.18, 1.36, 1.08, 1.24]; // card height / width, repeated around the ring
const YS = [-0.42, 0.18, -0.12, 0.46, -0.3, 0.08, 0.4, -0.46, 0.02, -0.22, 0.34, -0.06]; // vertical stagger
const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const easeOut = (t) => 1 - Math.pow(1 - t, 3);
const easeIn = (t) => t * t * t;
const prefersStill = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export default function Ring({ variant = "hero", run = true, burst = false, eager = false, links = true }) {
  const box = useRef(null);
  const scene = useRef(null);
  const els = useRef([]);
  const S = useRef({ rot: 0.35, vel: 0, t0: null, b0: null, hover: false, px: 0, py: 0, tx: 0, ty: 0, cw: 200, R: 260, vis: true, still: false, render: null });
  const live = useRef({ run, burst });
  live.current = { run, burst };
  const hero = variant === "hero";

  useEffect(() => {
    const el = box.current;
    const s = S.current;
    const N = RING_SLUGS.length;
    s.still = prefersStill();

    const measure = () => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      const cw = hero ? clamp(w * 0.25, 110, 230) : clamp(Math.min(w * 0.15, h * 0.22), 84, 170);
      s.cw = cw;
      s.R = Math.max(cw * 0.8, Math.min(cw * (hero ? 1.5 : 1.9), w / 2 - cw * 0.7));
      el.style.setProperty("--w", `${cw.toFixed(1)}px`);
    };

    const render = (now) => {
      const p = s.still ? 1 : s.t0 === null ? 0 : clamp((now - s.t0) / (hero ? 1800 : 1500), 0, 1);
      const b = s.b0 === null ? 0 : clamp((now - s.b0) / 1100, 0, 1);
      const e = easeOut(p);
      const eb = easeIn(b);
      const R = s.R * (0.5 + 0.5 * e) * (1 + 1.6 * eb);
      const rot = s.rot - (1 - e) * 2.4;
      const t = now / 1000;
      for (let i = 0; i < N; i += 1) {
        const c = els.current[i];
        if (!c) continue;
        const a = (i / N) * TAU + rot;
        const sn = Math.sin(a);
        const cs = Math.cos(a);
        const depth = (cs + 1) / 2; // 0 at the back, 1 at the front
        const y = YS[i % YS.length] * s.cw * (0.35 + 0.65 * e) + sn * s.cw * 0.1 + Math.sin(t * 0.9 + i * 1.7) * s.cw * 0.025;
        const appear = clamp(e * 1.6 - (i / N) * 0.6, 0, 1);
        const o = (0.2 + 0.8 * Math.pow(depth, 1.3)) * appear * (1 - clamp(b * 1.15, 0, 1));
        c.style.transform = `translate3d(${(sn * R).toFixed(1)}px, ${y.toFixed(1)}px, ${(cs * R).toFixed(1)}px)`;
        c.style.opacity = o.toFixed(3);
        c.style.pointerEvents = depth > 0.45 && b === 0 ? "auto" : "none";
      }
      scene.current.style.transform = `rotateX(${(-s.py * 4).toFixed(2)}deg) rotateY(${(s.px * 6).toFixed(2)}deg)`;
    };
    s.render = render;

    const ro = new ResizeObserver(() => { measure(); if (s.still) render(performance.now()); });
    ro.observe(el);
    measure();

    const io = new IntersectionObserver(([en]) => { s.vis = en.isIntersecting; }, { threshold: 0 });
    io.observe(el);

    const onMove = (ev) => {
      if (ev.pointerType === "touch") return;
      const r = el.getBoundingClientRect();
      s.tx = clamp((ev.clientX - (r.left + r.width / 2)) / (r.width / 2), -1, 1);
      s.ty = clamp((ev.clientY - (r.top + r.height / 2)) / (r.height / 2), -1, 1);
    };
    window.addEventListener("pointermove", onMove, { passive: true });

    let raf = 0;
    let last = performance.now();
    const frame = (now) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const L = live.current;
      if (!L.run || !s.vis) return;
      if (s.t0 === null) s.t0 = now;
      if (L.burst && s.b0 === null) s.b0 = now;
      const base = hero ? 0.12 : 0.5;
      const target = s.hover ? 0 : (base + (hero ? s.px * 0.12 : 0)) * (1 + (s.b0 === null ? 0 : 3));
      s.vel += (target - s.vel) * Math.min(1, dt * 3);
      s.rot += s.vel * dt;
      s.px += (s.tx - s.px) * Math.min(1, dt * 4);
      s.py += (s.ty - s.py) * Math.min(1, dt * 4);
      render(now);
    };
    if (!s.still) raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      window.removeEventListener("pointermove", onMove);
    };
  }, [hero]);

  // reduced motion: no loop, just draw the still ring once it may show
  useEffect(() => {
    const s = S.current;
    if (s.still && run && s.render) s.render(performance.now());
  }, [run]);

  return (
    <div ref={box} className={`ring ring--${variant}`}>
      <div ref={scene} className="ring__scene">
        {RING_SLUGS.map((slug, i) => {
          const c = getCategory(slug);
          if (!c) return null;
          const props = {
            ref: (n) => { els.current[i] = n; },
            className: "rcard",
            style: { "--r": RATIOS[i % RATIOS.length] },
            onPointerEnter: () => { S.current.hover = true; },
            onPointerLeave: () => { S.current.hover = false; },
          };
          const inner = (
            <>
              <Photo id={photos.categories[slug]} w={520} className="rcard__img" eager={eager} />
              <span className="rcard__cap"><strong>{c.en}</strong><em>{c.range}</em></span>
            </>
          );
          return links
            ? <Link key={slug} to={`/courses?category=${slug}`} tabIndex={-1} {...props}>{inner}</Link>
            : <div key={slug} {...props}>{inner}</div>;
        })}
      </div>
    </div>
  );
}
