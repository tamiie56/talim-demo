import { useEffect, useRef, useState } from "react";
import { Link, Navigate, Outlet, useNavigate } from "react-router-dom";
import Icon from "../../components/Icon.jsx";
import PanelSidebar from "../../components/PanelSidebar.jsx";
import { useSession, logout, homeFor } from "../../lib/session.js";
import { notices } from "../../data/student.js";
import { getCategory } from "../../data/categories.js";
import "../../student.css";

const ITEMS = [
  { to: "/student", label: "Dashboard", icon: "grid", end: true },
  { to: "/student/courses", label: "My courses", icon: "book" },
  { to: "/student/books", label: "Free books", icon: "play" },
  { to: "/student/report", label: "Learning report", icon: "chart" },
  { to: "/student/subscription", label: "Subscription", icon: "star" },
];

const EXPLORE = [
  { to: "/courses", label: "All courses" },
  { to: "/courses?group=job", label: "BCS & Jobs" },
  { to: "/courses?group=admission", label: "Admission" },
  { to: "/courses?free=1", label: "Free courses" },
];

function TopBar({ user }) {
  const navigate = useNavigate();
  const [menu, setMenu] = useState(false);
  const [q, setQ] = useState("");
  const bar = useRef(null);
  const unread = notices.filter((n) => n.unread).length;

  useEffect(() => {
    const away = (e) => { if (bar.current && !bar.current.contains(e.target)) setMenu(false); };
    const esc = (e) => { if (e.key === "Escape") setMenu(false); };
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

        <form className="sp-top__search" onSubmit={search} role="search">
          <Icon name="search" size={18} />
          <input type="search" placeholder="Search courses or teachers" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search" />
        </form>

        <div className="sp-top__right">
          <Link to="/student" className="sp-top__icon" aria-label={`${unread} new notices`}>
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
                <div className="sp-pop__who"><strong>{user.name}</strong><small>Student</small></div>
                <Link to="/student/courses" onClick={() => setMenu(false)}>My courses</Link>
                <Link to="/student/report" onClick={() => setMenu(false)}>Learning report</Link>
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
  const navigate = useNavigate();
  if (!user) return <Navigate to="/" replace />; // not logged in: back to the public site
  if (user.role === "parent") return <Navigate to={homeFor(user)} replace />;
  const out = () => { logout(); navigate("/"); };

  return (
    <div className="sp">
      <TopBar user={user} />
      <div className="sp-body">
        <PanelSidebar label="Student" items={ITEMS} explore={EXPLORE} user={user} role={`Student · ${getCategory(user.classSlug)?.en || ""}`} onLogout={out} />
        <div className="sp-main"><Outlet /></div>
      </div>
      <footer className="sp-foot">
        <span>© 2026 Talim · Demo project</span>
        <span><Link to="/courses">All courses</Link> · <Link to="/">Main site</Link></span>
      </footer>
    </div>
  );
}
