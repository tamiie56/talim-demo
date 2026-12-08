import { useEffect, useState } from "react";
import { Link, NavLink } from "react-router-dom";
import { site } from "../data/site.js";
import { useSession, homeFor } from "../lib/session.js";
import LoginModal from "./LoginModal.jsx";

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [loginOpen, setLoginOpen] = useState(false);
  const user = useSession();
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
        <Link to="/" className="nav__logo" aria-label={`${site.name} home`} onClick={close}>
          <img src="/logo-full.png" alt={site.name} className="nav__logo-img" />
        </Link>

        <nav className={`nav__links ${open ? "is-open" : ""}`} aria-label="Main">
          {site.nav.map((l) => (
            <NavLink key={l.label} to={l.to} end={l.to === "/"} onClick={close}>{l.label}</NavLink>
          ))}
          {user
            ? <Link to={homeFor(user)} className="btn btn--ghost nav__login-mobile" onClick={close}>My dashboard</Link>
            : <button className="btn btn--ghost nav__login-mobile" onClick={() => { close(); setLoginOpen(true); }}>Login</button>}
          <Link to="/courses" className="btn btn--primary nav__cta-mobile" onClick={close}>Start free</Link>
        </nav>

        <div className="nav__actions">
          {user
            ? <Link to={homeFor(user)} className="btn btn--ghost nav__login">My dashboard</Link>
            : <button className="btn btn--ghost nav__login" onClick={() => setLoginOpen(true)}>Login</button>}
          <Link to="/courses" className="btn btn--primary nav__cta">Start free</Link>
          <button className="nav__toggle" aria-label="Toggle menu" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
            <span /><span />
          </button>
        </div>
      </div>
      <LoginModal open={loginOpen} onClose={() => setLoginOpen(false)} />
    </header>
  );
}
