import { useState } from "react";
import { px } from "../data/photos.js";

// Lazy image that fades in. If it fails to load, shows `fallback` instead.
export default function Photo({ id, alt = "", w = 800, className = "", fallback = null, eager = false }) {
  const [state, setState] = useState("loading");
  if (state === "error") return fallback;
  return (
    <img
      className={`photo ${state === "loaded" ? "is-loaded" : ""} ${className}`}
      src={px(id, w)}
      alt={alt}
      loading={eager ? "eager" : "lazy"}
      onLoad={() => setState("loaded")}
      onError={() => setState("error")}
    />
  );
}
