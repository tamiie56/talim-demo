import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import { loginAsStudent, loginAsParent } from "../lib/session.js";
import Icon from "./Icon.jsx";
import "../student.css";
import { useI18n } from "../i18n/index.jsx";

// "Login" on the public site. For now there is only a demo student login (no password);
// real sign-in / sign-up can replace `go()` later.
export default function LoginModal({ open, onClose }) {
  const navigate = useNavigate();
  const { t } = useI18n();
  const first = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    first.current?.focus();
    return () => { document.removeEventListener("keydown", onKey); document.body.style.overflow = prev; };
  }, [open, onClose]);

  if (!open) return null;

  const go = (as) => {
    if (as === "parent") loginAsParent(); else loginAsStudent();
    onClose();
    navigate(as === "parent" ? "/parent" : "/student");
  };

  return createPortal(
    <div className="lm" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="lm__box" role="dialog" aria-modal="true" aria-labelledby="lm-title">
        <button className="lm__x" onClick={onClose} aria-label={t("Close")}><Icon name="close" size={18} /></button>
        <img className="lm__logo" src="/logo-full.png" alt="Talim" />
        <h2 id="lm-title">{t("Welcome back")}</h2>
        <p className="lm__sub">{t("Choose how you want to continue.")}</p>

        <button ref={first} className="lm__opt" onClick={() => go("student")}>
          <span className="lm__ico"><Icon name="cap" size={24} /></span>
          <span className="lm__txt"><strong>{t("Login as a student")}</strong><small>{t("Open your student panel: courses, progress and model tests.")}</small></span>
          <Icon name="right" size={18} />
        </button>
        <button className="lm__opt" onClick={() => go("parent")}>
          <span className="lm__ico"><Icon name="users" size={24} /></span>
          <span className="lm__txt"><strong>{t("Login as a parent")}</strong><small>{t("Monitor your children, see their reports and buy courses for them.")}</small></span>
          <Icon name="right" size={18} />
        </button>
        <button className="lm__opt is-soon" disabled>
          <span className="lm__ico"><Icon name="user" size={24} /></span>
          <span className="lm__txt"><strong>{t("Login as a teacher")}</strong><small>{t("Coming soon")}</small></span>
        </button>

        <p className="lm__note">{t("Sign-up and real login will be added soon. For now these open demo panels.")}</p>
      </div>
    </div>,
    document.body
  );
}
