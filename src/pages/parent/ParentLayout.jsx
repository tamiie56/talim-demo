import { useEffect, useRef, useState } from "react";
import { Link, NavLink, Navigate, Outlet, useNavigate } from "react-router-dom";
import Icon from "../../components/Icon.jsx";
import { useSession, logout } from "../../lib/session.js";
import { parentNotices } from "../../data/parent.js";
import "../../student.css";
import "../../parent.css";

const RAIL = [
  { to: "/parent", label: "Overview", icon: "grid", tone: "red", mobile: true },
  { to: "/parent/children", label: "My children", icon: "users", tone: "amber" },
  { to: "/parent/courses", label: "Buy courses", icon: "bag", tone: "violet" },
  { to: "/parent/payments", label: "Payments", icon: "wallet", tone: "orange" },
  { to: "/", label: "Main site", icon: "home", tone: "green" },
];

function TopBar({ user }) {
  const navigate = useNavigate();
  const [menu, setMenu] = useState(false);
  const bar = useRef(null);
  const unread = parentNotices.filter((n) => n.unread).length;

  useEffect(() => {
    const away = (e) => { if (bar.current && !bar.current.contains(e.target)) setMenu(false); };
    const esc = (e) => { if (e.key === "Escape") setMenu(false); };
    document.addEventListener("mousedown", away);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", away); document.removeEventListener("keydown", esc); };
  }, []);

  const out = () => { logout(); navigate("/"); };
  const first = user.name.split(" ")[0];

  return (
    <header className="sp-top" ref={bar}>
      <div className="sp-top__in">
        <Link to="/" className="sp-top__logo" aria-label="Talim home"><img src="/logo-full.png" alt="Talim" /></Link>
        <span className="pp-tag">Parent</span>

        <nav className="sp-top__tabs" aria-label="Parent">
          <NavLink to="/parent" end><Icon name="grid" size={18} /><span>Overview</span></NavLink>
          <NavLink to="/parent/children"><Icon name="users" size={18} /><span>My children</span></NavLink>
          <NavLink to="/parent/courses"><Icon name="bag" size={18} /><span>Buy courses</span></NavLink>
          <NavLink to="/parent/payments"><Icon name="wallet" size={18} /><span>Payments</span></NavLink>
        </nav>

        <div className="sp-top__right pp-right">
          <Link to="/parent#notices" className="sp-top__icon" aria-label={`${unread} new notices`}>
            <Icon name="bell" size={20} />{unread > 0 && <i>{unread}</i>}
          </Link>
          <div className="sp-drop">
            <button className="sp-me" aria-expanded={menu} onClick={() => setMenu((m) => !m)}>
              <span className="sp-me__av">{first[0]}</span>
              <span className="sp-me__name">{first}</span>
              <Icon name="down" size={14} />
            </button>
            {menu && (
              <div className="sp-pop sp-pop--right">
                <div className="sp-pop__who"><strong>{user.name}</strong><small>Parent account</small></div>
                <Link to="/parent/children" onClick={() => setMenu(false)}>My children</Link>
                <Link to="/parent/payments" onClick={() => setMenu(false)}>Payments</Link>
                <button onClick={out}><Icon name="logout" size={16} /> Log out</button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}

export default function ParentLayout() {
  const user = useSession();
  if (!user) return <Navigate to="/" replace />;
  if (user.role !== "parent") return <Navigate to="/student" replace />;

  return (
    <div className="sp pp">
      <TopBar user={user} />
      <div className="sp-body">
        <aside className="sp-rail" aria-label="Shortcuts">
          {RAIL.map((r) => (
            <NavLink key={r.label} to={r.to} end className={`sp-rail__i tone-${r.tone} ${r.mobile ? "is-mobile" : ""}`}>
              <span className="sp-rail__ic"><Icon name={r.icon} size={20} /></span>
              <span className="sp-rail__tx">{r.label}</span>
            </NavLink>
          ))}
        </aside>
        <div className="sp-main"><Outlet /></div>
      </div>
      <footer className="sp-foot">
        <span>© 2026 Talim · Demo project</span>
        <span><Link to="/courses">All courses</Link> · <Link to="/">Main site</Link></span>
      </footer>
    </div>
  );
}
