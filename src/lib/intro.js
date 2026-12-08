import { useEffect, useState } from "react";

// The intro plays on every full page load (refresh included), not on in-app navigation.
const EVT = "talim:intro-reveal";

export const introWillPlay =
  typeof window !== "undefined" &&
  !window.matchMedia("(prefers-reduced-motion: reduce)").matches &&
  !window.location.pathname.startsWith("/student") &&
  !window.location.pathname.startsWith("/parent"); // no intro when refreshing inside the student or parent panel
let revealed = !introWillPlay;

// called by <Intro /> the moment the doors start opening
export function markRevealed() {
  revealed = true;
  window.dispatchEvent(new Event(EVT));
}

// pages with entrance animations wait for this before starting them
export function useIntroGate() {
  const [open, setOpen] = useState(revealed);
  useEffect(() => {
    if (revealed) { setOpen(true); return undefined; }
    const on = () => setOpen(true);
    window.addEventListener(EVT, on);
    return () => window.removeEventListener(EVT, on);
  }, []);
  return open;
}
