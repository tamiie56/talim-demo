import { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import Photo from "./Photo.jsx";
import { getCategory } from "../data/categories.js";
import { photos } from "../data/photos.js";
import { useI18n } from "../i18n/index.jsx";

// A sphere of photo cards, in the style of the "Sphere" gallery on motion.dev (that one is Motion+ only,
// so this is our own version): the cards are spread evenly over a sphere and lie flat on its surface
// ("outward"), so the one in front faces you and the rest tilt away in 3D. Cards on the far side stay visible but faint.
// It turns by itself a full 360 degrees in every direction: the Earth-like spin about its own axis, plus a slow tumble about an axis that
// keeps drifting, so over time every side comes round to the front (over the top and upside down too). Drag to turn it freely any way
// you like and let go to fling it; it goes on from wherever you left it. It leans to the pointer and stops while you hover a card. In the intro (`burst`) the cards fly out past the camera.
// Like the Earth it turns about a tilted axis. Every card also makes one full 360 degree turn on its own
// axis while it travels round the back of the sphere. Per frame the scene is rotated once; cards only update
// their own spin and opacity.
export const RING_SLUGS = [
  "bcs", "hsc", "admission-medical", "bank", "primary", "ielts", "admission-university", "english",
  "admission-engineering", "university", "madrasa", "govt-job", "junior", "ssc", "skills", "technical",
];

const TAU = Math.PI * 2;
const AUTO_TUMBLE = 0.14; // rad/s of the slow tumble (0.14 = one full flip over the top in about 45 s); 0 = only the Earth-like spin
const TUMBLE_TURN = 0.06; // rad/s at which the tumble axis itself drifts round, so it does not always flip the same way
const IDLE_RESET = 0; // ms without a drag before the sphere eases back upright; 0 = never, it just keeps turning from where it was left

// Rotations as quaternions [w, x, y, z], so the sphere can be turned any way without the limits (and "flipping over" problems) of angles.
const qAxis = (x, y, z, a) => { const h = Math.sin(a / 2); return [Math.cos(a / 2), x * h, y * h, z * h]; };
const qMul = (a, b) => [
  a[0] * b[0] - a[1] * b[1] - a[2] * b[2] - a[3] * b[3],
  a[0] * b[1] + a[1] * b[0] + a[2] * b[3] - a[3] * b[2],
  a[0] * b[2] - a[1] * b[3] + a[2] * b[0] + a[3] * b[1],
  a[0] * b[3] + a[1] * b[2] - a[2] * b[1] + a[3] * b[0],
];
const qNorm = (q) => { const l = Math.hypot(q[0], q[1], q[2], q[3]) || 1; return [q[0] / l, q[1] / l, q[2] / l, q[3] / l]; };
// the 3x3 matrix of a rotation, row by row (the same matrices as CSS rotateX / rotateY / rotateZ)
const qMat = ([w, x, y, z]) => [
  1 - 2 * (y * y + z * z), 2 * (x * y - w * z), 2 * (x * z + w * y),
  2 * (x * y + w * z), 1 - 2 * (x * x + z * z), 2 * (y * z - w * x),
  2 * (x * z - w * y), 2 * (y * z + w * x), 1 - 2 * (x * x + y * y),
];
// moves a rotation the fraction t of the way back to "no rotation", along the shortest way
const qEase = (q, t) => {
  let [w, x, y, z] = q;
  if (w < 0) { w = -w; x = -x; y = -y; z = -z; }
  const sh = Math.hypot(x, y, z);
  if (sh < 1e-5) return [1, 0, 0, 0];
  const a = 2 * Math.atan2(sh, w) * (1 - t);
  const k = Math.sin(a / 2) / sh;
  return [Math.cos(a / 2), x * k, y * k, z * k];
};
const qAngle = (q) => 2 * Math.atan2(Math.hypot(q[1], q[2], q[3]), Math.abs(q[0]));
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

export default function Ring({ variant = "hero", run = true, burst = false, eager = false, links = true }) {
  const { t, cn } = useI18n();
  const hero = variant === "hero";
  const box = useRef(null);
  const scene = useRef(null);
  const els = useRef([]);
  const S = useRef({
    yaw: YAW0, vyaw: 0, qd: [1, 0, 0, 0], wx: 0, wy: 0, vt: 0, ta: 0, idleAt: 0, spins: [], t0: null, b0: null, hover: false, mx: -1, my: -1, hoverCheck: 0, dragging: false, suppressUntil: 0,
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
      // the turn of the whole sphere: its own tilted axis (Earth-like, turning by itself), then what the visitor did with the mouse
      // (s.qd, free in every direction), then a little lean towards the pointer
      const base = qMul(qMul(qAxis(0, 0, 1, TILT), qAxis(1, 0, 0, REST_PITCH)), qAxis(0, 1, 0, yaw));
      const q = qNorm(qMul(qAxis(1, 0, 0, s.py * 0.06), qMul(s.qd, base)));
      const m = qMat(q);
      const moved = Math.abs(R - s.lastR) > 0.05;
      for (let i = 0; i < N; i += 1) {
        const c = els.current[i];
        if (!c) continue;
        const sp_ = SPOTS[i];
        // where the card faces now (its normal after the sphere's turn): vz > 0 means towards us
        const vx = m[0] * sp_.nx + m[1] * sp_.ny + m[2] * sp_.nz;
        const z2 = m[6] * sp_.nx + m[7] * sp_.ny + m[8] * sp_.nz;
        // on the far side (90..270 degrees round from us) the card turns once about its own vertical axis
        const psi = ((Math.atan2(vx, z2) % TAU) + TAU) % TAU;
        const spin = psi > HALF && psi < 3 * HALF ? TAU * smooth((psi - HALF) / Math.PI) : 0;
        if (moved || Math.abs(spin - (s.spins[i] ?? -1)) > 0.0005) {
          c.style.transform = `rotateY(${sp_.theta.toFixed(4)}rad) rotateX(${sp_.phi.toFixed(4)}rad) translateZ(${R.toFixed(1)}px) rotateY(${spin.toFixed(4)}rad)`;
          s.spins[i] = spin;
        }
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
      // matrix3d takes the matrix column by column
      scene.current.style.transform = `matrix3d(${[m[0], m[3], m[6], 0, m[1], m[4], m[7], 0, m[2], m[5], m[8], 0, 0, 0, 0, 1].map((v) => v.toFixed(5)).join(",")})`;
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
        // turn about the screen's own axes: dragging right turns the front to the right, dragging down turns the top towards you. No limit.
        s.qd = qNorm(qMul(qMul(qAxis(1, 0, 0, -dy * k), qAxis(0, 1, 0, dx * k)), s.qd));
        s.wy = clamp((dx * k) / dt, -6, 6);
        s.wx = clamp((-dy * k) / dt, -6, 6);
        s.idleAt = now;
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
    s.idleAt = last;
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
        // the slow tumble (hero only): eases in, stops with the hover like the spin does
        if (hero && AUTO_TUMBLE) {
          s.vt += ((s.hover ? 0 : 1) - s.vt) * Math.min(1, dt * (s.hover ? 5 : 1.5));
          s.ta += TUMBLE_TURN * dt;
          s.qd = qNorm(qMul(qAxis(Math.cos(s.ta), Math.sin(s.ta), 0, AUTO_TUMBLE * s.vt * dt), s.qd));
        }
        // a fling goes on turning, slowing down by itself
        if (Math.abs(s.wx) + Math.abs(s.wy) > 0.002) {
          s.qd = qNorm(qMul(qMul(qAxis(1, 0, 0, s.wx * dt), qAxis(0, 1, 0, s.wy * dt)), s.qd));
          const d = Math.exp(-dt * 2.4);
          s.wx *= d;
          s.wy *= d;
        }
        // left alone for a while: ease back upright
        if (IDLE_RESET && now - s.idleAt > IDLE_RESET && qAngle(s.qd) > 0.002) s.qd = qNorm(qEase(s.qd, Math.min(1, dt * 0.8)));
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
    </div>
  );
}
