import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { site } from "../data/site.js";
import { useSession, homeFor } from "../lib/session.js";
import LoginModal from "./LoginModal.jsx";
import LangSwitch from "./LangSwitch.jsx";
import { useI18n } from "../i18n/index.jsx";

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [loginOpen, setLoginOpen] = useState(false);
  const user = useSession();
  const { t } = useI18n();
  const { pathname, search } = useLocation();
  const group = new URLSearchParams(search).get("group");
  // "All courses", "BCS & Jobs" and "Admission" share /courses, so the filter decides which one is lit
  const isActive = (to) => {
    if (to === "/") return pathname === "/";
    const g = new URLSearchParams(to.split("?")[1] || "").get("group");
    if (g) return pathname === "/courses" && group === g;
    return pathname.startsWith("/courses") && !group;
  };
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 24);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  const close = () => setOpen(false);

  return (
    <header className={`nav ${scrolled ? "is-scrolled" : ""} ${open ? "is-open" : ""}`}>
      <div className="container nav__inner">
        <Link to="/" className="nav__logo" aria-label={t("Talim home")} onClick={close}>
          <img src="/logo-full.png" alt={site.name} className="nav__logo-img" />
        </Link>

        <nav className={`nav__links ${open ? "is-open" : ""}`} aria-label={t("Main")}>
          {site.nav.map((l) => (
            <Link key={l.label} to={l.to} className={isActive(l.to) ? "active" : ""} aria-current={isActive(l.to) ? "page" : undefined} onClick={close}>{t(l.label)}</Link>
          ))}
          {user
            ? <Link to={homeFor(user)} className="btn btn--ghost nav__login-mobile" onClick={close}>{t("My dashboard")}</Link>
            : <button className="btn btn--ghost nav__login-mobile" onClick={() => { close(); setLoginOpen(true); }}>{t("Login")}</button>}
          <Link to="/courses" className="btn btn--primary nav__cta-mobile" onClick={close}>{t("Start free")}</Link>
        </nav>

        <div className="nav__actions">
          <LangSwitch />
          {user
            ? <Link to={homeFor(user)} className="btn btn--ghost nav__login">{t("My dashboard")}</Link>
            : <button className="btn btn--ghost nav__login" onClick={() => setLoginOpen(true)}>{t("Login")}</button>}
          <Link to="/courses" className="btn btn--primary nav__cta">{t("Start free")}</Link>
          <button className="nav__toggle" aria-label={t("Toggle menu")} aria-expanded={open} onClick={() => setOpen((o) => !o)}>
            <span /><span />
          </button>
        </div>
      </div>
      <LoginModal open={loginOpen} onClose={() => setLoginOpen(false)} />
    </header>
  );
}
