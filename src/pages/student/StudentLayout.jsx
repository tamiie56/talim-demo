import { useEffect, useRef, useState } from "react";
import { Link, NavLink, Navigate, Outlet, useNavigate } from "react-router-dom";
import Icon from "../../components/Icon.jsx";
import { useSession, logout, homeFor } from "../../lib/session.js";
import { notices } from "../../data/student.js";
import "../../student.css";

const RAIL = [
  { to: "/student", label: "Dashboard", icon: "grid", tone: "red", mobile: true }, // phones only: the top tabs are hidden there
  { to: "/student/courses", label: "My courses", icon: "book", tone: "amber" },
  { to: "/student/books", label: "Free books", icon: "play", tone: "red" },
  { to: "/student/report", label: "Learning report", icon: "chart", tone: "violet" },
  { to: "/student/subscription", label: "Subscription", icon: "star", tone: "orange" },
  { to: "/", label: "Main site", icon: "home", tone: "green" },
];

const EXPLORE = [
  { to: "/courses", label: "All courses" },
  { to: "/courses?group=job", label: "BCS & Jobs" },
  { to: "/courses?group=admission", label: "Admission" },
  { to: "/courses?free=1", label: "Free courses" },
];

function TopBar({ user }) {
  const navigate = useNavigate();
  const [menu, setMenu] = useState(null); // "explore" | "profile" | null
  const [q, setQ] = useState("");
  const bar = useRef(null);
  const unread = notices.filter((n) => n.unread).length;

  useEffect(() => {
    const away = (e) => { if (bar.current && !bar.current.contains(e.target)) setMenu(null); };
    const esc = (e) => { if (e.key === "Escape") setMenu(null); };
    document.addEventListener("mousedown", away);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", away); document.removeEventListener("keydown", esc); };
  }, []);

  const search = (e) => {
    e.preventDefault();
    navigate(q.trim() ? `/courses?q=${encodeURIComponent(q.trim())}` : "/courses");
  };
  const out = () => { logout(); navigate("/"); };
  const first = user.name.split(" ")[0];

  return (
    <header className="sp-top" ref={bar}>
      <div className="sp-top__in">
        <Link to="/" className="sp-top__logo" aria-label="Talim home"><img src="/logo-full.png" alt="Talim" /></Link>

        <nav className="sp-top__tabs" aria-label="Student">
          <NavLink to="/student" end><Icon name="grid" size={18} /><span>Dashboard</span></NavLink>
          <NavLink to="/student/report"><Icon name="chart" size={18} /><span>Learning report</span></NavLink>
          <div className="sp-drop">
            <button className={`sp-top__tab ${menu === "explore" ? "is-on" : ""}`} aria-expanded={menu === "explore"} onClick={() => setMenu(menu === "explore" ? null : "explore")}>
              <Icon name="compass" size={18} /><span>Explore</span><Icon name="down" size={14} />
            </button>
            {menu === "explore" && (
              <div className="sp-pop sp-pop--left">
                {EXPLORE.map((l) => <Link key={l.label} to={l.to} onClick={() => setMenu(null)}>{l.label}</Link>)}
              </div>
            )}
          </div>
        </nav>

        <form className="sp-top__search" onSubmit={search} role="search">
          <Icon name="search" size={18} />
          <input type="search" placeholder="Search courses or teachers" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search" />
        </form>

        <div className="sp-top__right">
          <Link to="/student" className="sp-top__icon" aria-label={`${unread} new notices`}>
            <Icon name="bell" size={20} />{unread > 0 && <i>{unread}</i>}
          </Link>
          <div className="sp-drop">
            <button className="sp-me" aria-expanded={menu === "profile"} onClick={() => setMenu(menu === "profile" ? null : "profile")}>
              <span className="sp-me__av">{first[0]}</span>
              <span className="sp-me__name">{first}</span>
              <Icon name="down" size={14} />
            </button>
            {menu === "profile" && (
              <div className="sp-pop sp-pop--right">
                <div className="sp-pop__who"><strong>{user.name}</strong><small>Student</small></div>
                <Link to="/student/courses" onClick={() => setMenu(null)}>My courses</Link>
                <Link to="/student/report" onClick={() => setMenu(null)}>Learning report</Link>
                <button onClick={out}><Icon name="logout" size={16} /> Log out</button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}

export default function StudentLayout() {
  const user = useSession();
  if (!user) return <Navigate to="/" replace />; // not logged in: back to the public site
  if (user.role === "parent") return <Navigate to={homeFor(user)} replace />;

  return (
    <div className="sp">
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
