import { useEffect } from "react";
import { createPortal } from "react-dom";
import Icon from "../../components/Icon.jsx";

// Small centred dialog (uses the same look as the login modal)
export default function Modal({ title, onClose, children }) {
  useEffect(() => {
    const onKey = (e) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", onKey); document.body.style.overflow = prev; };
  }, [onClose]);

  return createPortal(
    <div className="lm" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="lm__box pp-modal" role="dialog" aria-modal="true" aria-label={title}>
        <button className="lm__x" onClick={onClose} aria-label="Close"><Icon name="close" size={18} /></button>
        <h2>{title}</h2>
        {children}
      </div>
    </div>,
    document.body
  );
}
