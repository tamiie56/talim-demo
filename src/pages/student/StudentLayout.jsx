import { useEffect, useRef, useState } from "react";
import { Link, Navigate, Outlet, useNavigate } from "react-router-dom";
import Icon from "../../components/Icon.jsx";
import PanelSidebar from "../../components/PanelSidebar.jsx";
import LangSwitch from "../../components/LangSwitch.jsx";
import NotifBell from "../../components/NotifBell.jsx";
import { useSession, logout, homeFor } from "../../lib/session.js";
import { useNotices } from "../../lib/notices.js";
import { useStudentLinks } from "../../lib/links.js";
import { touchActive } from "../../lib/db.js";
import "../../student.css";
import "../../student-themes.css";
import { themeFor } from "../../data/themes.js";
import ThemeArt from "../../components/ThemeArt.jsx";
import "../../auth.css";
import { useI18n } from "../../i18n/index.jsx";

const ITEMS = [
  { to: "/student", label: "Dashboard", icon: "grid", end: true },
  { to: "/student/courses", label: "My courses", icon: "book" },
  { to: "/student/books", label: "Free books", icon: "play" },
  { to: "/student/report", label: "Learning report", icon: "chart" },
  { to: "/student/family", label: "Family", icon: "users" },
  { to: "/student/notices", label: "Notices", icon: "bell" },
  { to: "/student/subscription", label: "Subscription", icon: "star" },
];

const EXPLORE = [
  { to: "/courses", label: "All courses" },
  { to: "/courses?group=job", label: "BCS & Jobs" },
  { to: "/courses?group=admission", label: "Admission" },
  { to: "/courses?free=1", label: "Free courses" },
];

function TopBar({ user }) {
  const { t } = useI18n();
  const navigate = useNavigate();
  const [menu, setMenu] = useState(false);
  const [q, setQ] = useState("");
  const bar = useRef(null);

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
        <Link to="/" className="sp-top__logo" aria-label={t("Talim home")}><img src="/logo-full.png" alt="Talim" /></Link>

        <form className="sp-top__search" onSubmit={search} role="search">
          <Icon name="search" size={18} />
          <input type="search" placeholder={t("Search courses or teachers")} value={q} onChange={(e) => setQ(e.target.value)} aria-label={t("Search")} />
        </form>

        <div className="sp-top__right">
          <LangSwitch />
          <NotifBell to="/student/notices" />
          <div className="sp-drop">
            <button className="sp-me" aria-haspopup="menu" aria-expanded={menu} onClick={() => setMenu((m) => !m)}>
              <span className="sp-me__av">{t(first)[0]}</span>
              <span className="sp-me__name">{t(first)}</span>
            </button>
            {menu && (
              <div className="sp-pop sp-pop--right">
                <div className="sp-pop__who"><strong>{t(user.name)}</strong><small>{t("Student")}</small></div>
                <Link to="/student/courses" onClick={() => setMenu(false)}>{t("My courses")}</Link>
                <Link to="/student/report" onClick={() => setMenu(false)}>{t("Learning report")}</Link>
                <button onClick={out}><Icon name="logout" size={16} /> {t("Log out")}</button>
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
  const { t, cn } = useI18n();
  const pending = useStudentLinks(user?.id).requests.length;
  const unread = useNotices().filter((n) => n.unread).length;
  const userId = user && !user.demo ? user.id : null;
  useEffect(() => { if (userId) touchActive(); }, [userId]); // lets the parent see "last active"
  const theme = themeFor(user);
  useEffect(() => { // heading font of this class' theme, loaded only when needed
    if (!theme.fontHref) return undefined;
    const link = document.createElement("link");
    link.rel = "stylesheet"; link.href = theme.fontHref;
    document.head.appendChild(link);
    return () => link.remove();
  }, [theme.fontHref]);
  if (!user) return <Navigate to="/" replace />; // not logged in: back to the public site
  if (user.role !== "student") return <Navigate to={homeFor(user)} replace />;
  const out = () => { logout(); navigate("/"); };

  return (
    <div className="sp" data-theme={theme.id} data-family={theme.family} data-pat={theme.pattern} style={theme.vars}>
      <TopBar user={user} />
      <div className="sp-body">
        <div className="sp-backdrop" aria-hidden="true"><ThemeArt id={theme.id} mode="backdrop" /></div>
        <PanelSidebar label={t("Student")} items={ITEMS.map((i) => (i.to === "/student/family" ? { ...i, badge: pending } : i.to === "/student/notices" ? { ...i, badge: unread } : i))} explore={EXPLORE} user={user} role={t("Student · {class}", { class: cn(user.classSlug) })} onLogout={out} extra={<div className="sb__art"><ThemeArt id={theme.id} mode="mini" /><p className="sb__quote">{t(theme.quote)}</p></div>} />
        <div className="sp-main"><Outlet /></div>
      </div>
      <footer className="sp-foot">
        <span>{t("© 2026 Talim · Demo project")}</span>
        <span><Link to="/courses">{t("All courses")}</Link> · <Link to="/">{t("Main site")}</Link></span>
      </footer>
    </div>
  );
}
