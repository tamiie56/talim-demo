import { useState } from "react";

const links = [
  { label: "Courses", href: "#courses" },
  { label: "Free classes", href: "#courses" },
  { label: "Teachers", href: "#teachers" },
  { label: "Pricing", href: "#pricing" },
];

export default function Navbar() {
  const [open, setOpen] = useState(false);

  return (
    <header className="nav">
      <div className="container nav__inner">
        <a href="#top" className="nav__logo" aria-label="Talim home">
          <img src="/logo-full.png" alt="Talim" className="nav__logo-img" />
        </a>

        <nav className={`nav__links ${open ? "is-open" : ""}`} aria-label="Main">
          {links.map((l) => (
            <a key={l.label} href={l.href} onClick={() => setOpen(false)}>
              {l.label}
            </a>
          ))}
          <a href="#login" className="btn btn--ghost nav__login-mobile">Log in</a>
        </nav>

        <div className="nav__actions">
          <a href="#login" className="nav__login">Log in</a>
          <a href="#start" className="btn btn--primary">Start free</a>
          <button
            className="nav__toggle"
            aria-label="Toggle menu"
            aria-expanded={open}
            onClick={() => setOpen((o) => !o)}
          >
            <span />
            <span />
          </button>
        </div>
      </div>
    </header>
  );
}
