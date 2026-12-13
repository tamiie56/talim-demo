import { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import Photo from "./Photo.jsx";
import { getCategory } from "../data/categories.js";
import { photos } from "../data/photos.js";
import { useI18n } from "../i18n/index.jsx";

// A sphere of photo cards, in the style of the "Sphere" gallery on motion.dev (that one is Motion+ only,
// so this is our own version): the cards are spread evenly over a sphere and lie flat on its surface
// ("outward"), so the one in front faces you and the rest tilt away in 3D. Cards on the far side stay visible but faint.
// Drag to spin it in any direction and let go to fling it; it also turns by itself, leans to the pointer
// and stops while you hover a card. In the intro (`burst`) the cards fly out past the camera.
// Like the Earth it turns about a tilted axis. Every card also makes one full 360 degree turn on its own
// axis while it travels round the back of the sphere. Per frame the scene is rotated once; cards only update
// their own spin and opacity.
export const RING_SLUGS = [
  "bcs", "hsc", "admission-medical", "bank", "primary", "ielts", "admission-university", "english",
  "admission-engineering", "university", "madrasa", "govt-job", "junior", "ssc", "skills", "technical",
];

const TAU = Math.PI * 2;
const REST_PITCH = 0.22; // we look slightly down on it, like at a globe
const TILT = 0.41; // 23.5 degrees: the sphere turns about a tilted axis, like the Earth
const HALF = Math.PI / 2;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const easeOut = (t) => 1 - Math.pow(1 - t, 3);
const easeIn = (t) => t * t * t;
const smooth = (t) => t * t * (3 - 2 * t);
const prefersStill = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Where every card sits: like parallels on a globe. Three rows (45 degrees north, the equator, 45 degrees south),
// the rows staggered like bricks. The whole sphere turns about its tilted axis, so each row slides sideways
// together along its own parallel, which is what makes it read as a spinning Earth.
const RINGS = [[45, 5, 0.5], [0, 6, 0], [-45, 5, 0.5]]; // [latitude, cards in the row, row offset]
const N = RING_SLUGS.length;
const SPOTS = [];
RINGS.forEach(([lat, count, off]) => {
  for (let j = 0; j < count; j += 1) {
    const phi = (lat * Math.PI) / 180;
    const theta = ((j + off) / count) * TAU;
    SPOTS.push({ phi, theta, nx: Math.cos(phi) * Math.sin(theta), ny: -Math.sin(phi), nz: Math.cos(phi) * Math.cos(theta) });
  }
});
const FRONT = SPOTS.findIndex((sp) => sp.phi === 0);
const YAW0 = -SPOTS[FRONT].theta; // starts with an equator card facing you

export default function Ring({ variant = "hero", run = true, burst = false, eager = false, links = true, children = null }) {
  const { t, cn } = useI18n();
  const hero = variant === "hero";
  const box = useRef(null);
  const scene = useRef(null);
  const els = useRef([]);
  const S = useRef({
    yaw: YAW0, pitch: REST_PITCH, vyaw: 0, vpitch: 0, spins: [], t0: null, b0: null, hover: false, mx: -1, my: -1, hoverCheck: 0, dragging: false, suppressUntil: 0,
    px: 0, py: 0, tx: 0, ty: 0, cw: 150, R: 220, lastR: -1, vis: true, still: false, render: null,
  });
  const live = useRef({ run, burst });
  live.current = { run, burst };

  useEffect(() => {
    const el = box.current;
    const s = S.current;
    s.still = prefersStill();
    s.lastR = -1;

    const measure = () => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      const cw = hero ? clamp(Math.min(w * 0.215, h * 0.2), 80, 190) : clamp(Math.min(w * 0.14, h * 0.2), 70, 150);
      s.cw = cw;
      s.R = cw * 1.7; // measured: cards in view never overlap at this spacing
      el.style.setProperty("--w", `${cw.toFixed(1)}px`);
      s.lastR = -1; // force the cards to be placed again
    };

    const render = (now) => {
      const p = s.still ? 1 : s.t0 === null ? 0 : clamp((now - s.t0) / (hero ? 1800 : 1500), 0, 1);
      const b = s.b0 === null ? 0 : clamp((now - s.b0) / 1100, 0, 1);
      const e = easeOut(p);
      const R = s.R * (0.45 + 0.55 * e) * (1 + 1.8 * easeIn(b));
      const yaw = s.yaw - (1 - e) * 2.2;
      const pitch = s.pitch + s.py * 0.06;
      const cy = Math.cos(yaw);
      const sy = Math.sin(yaw);
      const cp = Math.cos(pitch);
      const sp = Math.sin(pitch);
      const moved = Math.abs(R - s.lastR) > 0.05;
      for (let i = 0; i < N; i += 1) {
        const c = els.current[i];
        if (!c) continue;
        const sp_ = SPOTS[i];
        // behind the sphere (longitude 90..270 degrees from us) the card turns once about its own vertical axis
        const psi = (((sp_.theta + yaw) % TAU) + TAU) % TAU;
        const spin = psi > HALF && psi < 3 * HALF ? TAU * smooth((psi - HALF) / Math.PI) : 0;
        if (moved || Math.abs(spin - (s.spins[i] ?? -1)) > 0.0005) {
          c.style.transform = `rotateY(${sp_.theta.toFixed(4)}rad) rotateX(${sp_.phi.toFixed(4)}rad) translateZ(${R.toFixed(1)}px) rotateY(${spin.toFixed(4)}rad)`;
          s.spins[i] = spin;
        }
        // normal after the scene's rotateY(yaw) then rotateX(pitch) (rotateZ leaves z alone): z tells whether the card faces us
        const z1 = -sp_.nx * sy + sp_.nz * cy;
        const z2 = sp_.ny * sp + z1 * cp; // y after the yaw turn is just ny
        const appear = clamp(e * 1.6 - (i / N) * 0.6, 0, 1);
        // front cards are solid, cards on the far side stay visible but faint (seen from behind, like the original);
        // a card turning edge-on fades out instead of showing as a thin shard
        const side = 0.22 + 0.78 * smooth(clamp((z2 + 0.1) / 0.5, 0, 1));
        const sliver = smooth(clamp(Math.abs(z2) / 0.16, 0, 1));
        const o = side * sliver * appear * (1 - clamp(b * 1.15, 0, 1));
        c.style.opacity = o.toFixed(3);
        c.style.pointerEvents = z2 > 0.35 && b === 0 ? "auto" : "none";
      }
      s.lastR = R;
      scene.current.style.transform = `rotateZ(${TILT}rad) rotateX(${pitch.toFixed(4)}rad) rotateY(${yaw.toFixed(4)}rad)`;
    };
    s.render = render;

    const ro = new ResizeObserver(() => { measure(); if (s.still) render(performance.now()); });
    ro.observe(el);
    measure();

    const io = new IntersectionObserver(([en]) => { s.vis = en.isIntersecting; }, { threshold: 0 });
    io.observe(el);

    const overCard = (t) => !!(t && t.closest && el.contains(t) && t.closest(".rcard"));
    const onMove = (ev) => {
      if (ev.pointerType === "touch") return;
      s.mx = ev.clientX;
      s.my = ev.clientY;
      s.hover = hero && overCard(ev.target);
      const r = el.getBoundingClientRect();
      s.tx = clamp((ev.clientX - (r.left + r.width / 2)) / (r.width / 2), -1, 1);
      s.ty = clamp((ev.clientY - (r.top + r.height / 2)) / (r.height / 2), -1, 1);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    const unhover = () => { s.hover = false; };
    document.documentElement.addEventListener("mouseleave", unhover);
    window.addEventListener("blur", unhover);

    // hero only: drag to spin the sphere any way, let go to fling it
    let drag = null;
    const onDown = (ev) => {
      if (ev.pointerType === "mouse" && ev.button !== 0) return;
      drag = { id: ev.pointerId, lx: ev.clientX, ly: ev.clientY, lt: performance.now(), moved: 0 };
    };
    const onDrag = (ev) => {
      if (!drag || ev.pointerId !== drag.id) return;
      const dx = ev.clientX - drag.lx;
      const dy = ev.clientY - drag.ly;
      drag.moved += Math.abs(dx) + Math.abs(dy);
      if (drag.moved > 6 && !s.dragging) {
        s.dragging = true;
        el.classList.add("is-drag");
        try { el.setPointerCapture(ev.pointerId); } catch (err) { /* ignore */ }
      }
      if (s.dragging) {
        const now = performance.now();
        const dt = Math.max(1, now - drag.lt) / 1000;
        const k = 0.95 / s.R;
        s.yaw += dx * k;
        s.pitch = clamp(s.pitch - dy * k, -1.2, 1.2);
        s.vyaw = clamp((dx * k) / dt, -5, 5);
        s.vpitch = clamp((-dy * k) / dt, -5, 5);
        drag.lt = now;
      }
      drag.lx = ev.clientX;
      drag.ly = ev.clientY;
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
    const stop = (ev) => ev.stopPropagation(); // a swipe on the sphere must not also change the hero word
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
      // a card can turn away under a still pointer, so re-check now and then that it is really over one
      if (s.hover && now - s.hoverCheck > 120) {
        s.hoverCheck = now;
        if (!s.dragging && !overCard(document.elementFromPoint(s.mx, s.my))) s.hover = false;
      }
      if (s.t0 === null) s.t0 = now;
      if (L.burst && s.b0 === null) s.b0 = now;
      if (!s.dragging) {
        const base = hero ? 0.3 : 0.4;
        const target = s.hover ? 0 : base * (s.b0 === null ? 1 : 4); // always the same direction, west to east
        // stops quickly under the pointer, picks up again gently when it leaves
        s.vyaw += (target - s.vyaw) * Math.min(1, dt * (s.hover ? 5 : 1.8));
        s.yaw += s.vyaw * dt;
        s.pitch = clamp(s.pitch + s.vpitch * dt, -1.2, 1.2);
        s.vpitch *= Math.exp(-dt * 3);
        s.pitch += (REST_PITCH - s.pitch) * Math.min(1, dt * 0.9); // slowly settles back upright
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
      document.documentElement.removeEventListener("mouseleave", unhover);
      window.removeEventListener("blur", unhover);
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
  }, [hero]);

  // reduced motion: no loop, just draw the still sphere once it may show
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
          };
          const inner = (
            <>
              <Photo id={photos.categories[slug]} w={520} className="rcard__img" eager={eager} />
              <span className="rcard__cap"><strong>{cn(slug)}</strong><em>{t(c.range)}</em></span>
            </>
          );
          return links
            ? <Link key={slug} to={`/courses?category=${slug}`} tabIndex={-1} draggable={false} {...props}>{inner}</Link>
            : <div key={slug} {...props}>{inner}</div>;
        })}
      </div>
      {children}
    </div>
  );
}
