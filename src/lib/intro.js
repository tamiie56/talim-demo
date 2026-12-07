import { useEffect, useState } from "react";

// The intro plays once per browser tab session. Add ?intro to the URL to force it again.
const KEY = "talim-intro-seen";
const EVT = "talim:intro-reveal";

function decide() {
  if (typeof window === "undefined") return false;
  if (new URLSearchParams(window.location.search).has("intro")) return true;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  try { if (window.sessionStorage.getItem(KEY)) return false; } catch { /* storage blocked: just play */ }
  return true;
}

export const introWillPlay = decide();
let revealed = !introWillPlay;

// called by <Intro /> the moment the curtain starts lifting
export function markRevealed() {
  revealed = true;
  try { window.sessionStorage.setItem(KEY, "1"); } catch { /* ignore */ }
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
