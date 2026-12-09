import { useEffect, useRef, useState } from "react";
import { useI18n } from "../i18n/index.jsx";

export default function CountUp({ value, suffix = "", decimals = 0, duration = 1600 }) {
  const { num, digitize } = useI18n();
  const ref = useRef(null);
  const [n, setN] = useState(0);

  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    let raf;
    const run = () => {
      const t0 = performance.now();
      const tick = (t) => {
        const p = Math.min((t - t0) / duration, 1);
        setN(value * (1 - Math.pow(1 - p, 3)));
        if (p < 1) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    };
    if (!("IntersectionObserver" in window)) { setN(value); return undefined; }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { run(); io.disconnect(); } }, { threshold: 0.4 });
    io.observe(el);
    return () => { io.disconnect(); cancelAnimationFrame(raf); };
  }, [value, duration]);

  const text = decimals ? num(n, decimals) : num(Math.round(n));
  return <span ref={ref}>{text}{digitize(suffix)}</span>;
}
