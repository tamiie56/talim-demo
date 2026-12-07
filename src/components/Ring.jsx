import { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import Photo from "./Photo.jsx";
import { getCategory } from "../data/categories.js";
import { photos } from "../data/photos.js";

// A tidy 3D ring of photo cards (same idea as the hero on motion.dev): equal-size cards sit evenly on a
// circle and always face you while the ring turns; cards that swing round to the back fade out completely,
// so only an orderly arc is ever visible. The ring leans a little towards the pointer, stops when you
// hover a card, and in the hero it can be dragged and flung. In the intro (`burst`) the cards fly past the camera.
// Plain requestAnimationFrame + direct style updates (this is what Motion does under the hood too), so there
// is no extra dependency and React never re-renders while it spins.
export const RING_SLUGS = [
  "bcs", "hsc", "admission-medical", "bank", "primary",
  "ielts", "admission-university", "english", "admission-engineering", "university",
];
const HERO_COUNT = 8; // hero shows the first 8, the intro all 10

const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const easeOut = (t) => 1 - Math.pow(1 - t, 3);
const easeIn = (t) => t * t * t;
const smooth = (t) => t * t * (3 - 2 * t);
const prefersStill = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export default function Ring({ variant = "hero", run = true, burst = false, eager = false, links = true }) {
  const hero = variant === "hero";
  const slugs = hero ? RING_SLUGS.slice(0, HERO_COUNT) : RING_SLUGS;
  const box = useRef(null);
  const scene = useRef(null);
  const els = useRef([]);
  const S = useRef({ rot: 0.4, vel: 0, t0: null, b0: null, hover: false, dragging: false, suppressUntil: 0, px: 0, py: 0, tx: 0, ty: 0, cw: 140, R: 220, vis: true, still: false, render: null });
  const live = useRef({ run, burst });
  live.current = { run, burst };

  useEffect(() => {
    const el = box.current;
    const s = S.current;
    const N = slugs.length;
    s.still = prefersStill();

    const measure = () => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      const cw = hero ? clamp(w * 0.2, 84, 170) : clamp(Math.min(w * 0.13, h * 0.2), 70, 150);
      const k = (N / TAU) * 1.2; // radius that keeps neighbouring cards from piling up
      s.cw = cw;
      s.R = Math.max(cw * 0.9, Math.min(cw * k, w / 2 - cw * 0.65));
      el.style.setProperty("--w", `${cw.toFixed(1)}px`);
    };

    const render = (now) => {
      const p = s.still ? 1 : s.t0 === null ? 0 : clamp((now - s.t0) / (hero ? 1800 : 1500), 0, 1);
      const b = s.b0 === null ? 0 : clamp((now - s.b0) / 1100, 0, 1);
      const e = easeOut(p);
      const R = s.R * (0.5 + 0.5 * e) * (1 + 1.6 * easeIn(b));
      const rot = s.rot - (1 - e) * 2.4;
      const t = now / 1000;
      for (let i = 0; i < N; i += 1) {
        const c = els.current[i];
        if (!c) continue;
        const a = (i / N) * TAU + rot;
        const sn = Math.sin(a);
        const cs = Math.cos(a);
        const depth = (cs + 1) / 2; // 0 at the back, 1 at the front
        // calm zig-zag + a slight lean, so the arc reads as one orderly shape
        const y = ((i % 2 ? 1 : -1) * 0.12 * (0.3 + 0.7 * e) + sn * 0.14) * s.cw + Math.sin(t * 0.9 + i * 1.7) * s.cw * 0.02;
        const appear = clamp(e * 1.6 - (i / N) * 0.6, 0, 1);
        const seen = smooth(clamp((depth - 0.2) / 0.45, 0, 1)); // back of the ring is hidden
        const o = seen * (0.55 + 0.45 * depth) * appear * (1 - clamp(b * 1.15, 0, 1));
        c.style.transform = `translate3d(${(sn * R).toFixed(1)}px, ${y.toFixed(1)}px, ${(cs * R).toFixed(1)}px)`;
        c.style.opacity = o.toFixed(3);
        c.style.pointerEvents = depth > 0.5 && b === 0 ? "auto" : "none";
      }
      scene.current.style.transform = `rotateX(${(-s.py * 3).toFixed(2)}deg) rotateY(${(s.px * 4).toFixed(2)}deg)`;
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

    // hero only: drag to turn the ring, let go to fling it
    let drag = null;
    const onDown = (ev) => {
      if (ev.pointerType === "mouse" && ev.button !== 0) return;
      drag = { id: ev.pointerId, lx: ev.clientX, lt: performance.now(), moved: 0 };
    };
    const onDrag = (ev) => {
      if (!drag || ev.pointerId !== drag.id) return;
      const dx = ev.clientX - drag.lx;
      drag.moved += Math.abs(dx);
      if (drag.moved > 6 && !s.dragging) {
        s.dragging = true;
        el.classList.add("is-drag");
        try { el.setPointerCapture(ev.pointerId); } catch (err) { /* ignore */ }
      }
      if (s.dragging) {
        const now = performance.now();
        const dr = dx / (s.R * 0.9);
        s.rot += dr;
        s.vel = clamp(dr / (Math.max(1, now - drag.lt) / 1000), -4, 4);
        drag.lt = now;
      }
      drag.lx = ev.clientX;
    };
    const onUp = () => {
      if (!drag) return;
      if (s.dragging) s.suppressUntil = performance.now() + 250; // a drag must not count as a click on a card
      s.dragging = false;
      el.classList.remove("is-drag");
      drag = null;
    };
    const onClick = (ev) => {
      if (performance.now() < s.suppressUntil) { ev.preventDefault(); ev.stopPropagation(); }
    };
    const stop = (ev) => ev.stopPropagation(); // a swipe on the ring must not also change the hero word
    if (hero) {
      el.addEventListener("pointerdown", onDown);
      el.addEventListener("pointermove", onDrag);
      el.addEventListener("pointerup", onUp);
      el.addEventListener("pointercancel", onUp);
      el.addEventListener("click", onClick, true);
      el.addEventListener("touchstart", stop, { passive: true });
      el.addEventListener("touchend", stop, { passive: true });
    }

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
      if (!s.dragging) {
        const base = hero ? 0.14 : 0.5;
        const target = s.hover ? 0 : (base + (hero ? s.px * 0.08 : 0)) * (s.b0 === null ? 1 : 4);
        s.vel += (target - s.vel) * Math.min(1, dt * 2.5);
        s.rot += s.vel * dt;
      }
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
      if (hero) {
        el.removeEventListener("pointerdown", onDown);
        el.removeEventListener("pointermove", onDrag);
        el.removeEventListener("pointerup", onUp);
        el.removeEventListener("pointercancel", onUp);
        el.removeEventListener("click", onClick, true);
        el.removeEventListener("touchstart", stop);
        el.removeEventListener("touchend", stop);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hero]);

  // reduced motion: no loop, just draw the still ring once it may show
  useEffect(() => {
    const s = S.current;
    if (s.still && run && s.render) s.render(performance.now());
  }, [run]);

  return (
    <div ref={box} className={`ring ring--${variant}`}>
      <div ref={scene} className="ring__scene">
        {slugs.map((slug, i) => {
          const c = getCategory(slug);
          if (!c) return null;
          const props = {
            ref: (n) => { els.current[i] = n; },
            className: "rcard",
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
            ? <Link key={slug} to={`/courses?category=${slug}`} tabIndex={-1} draggable={false} {...props}>{inner}</Link>
            : <div key={slug} {...props}>{inner}</div>;
        })}
      </div>
    </div>
  );
}
