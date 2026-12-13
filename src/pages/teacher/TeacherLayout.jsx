import { useEffect, useRef, useState } from "react";
import { Link, Navigate, Outlet, useNavigate } from "react-router-dom";
import Icon from "../../components/Icon.jsx";
import PanelSidebar from "../../components/PanelSidebar.jsx";
import LangSwitch from "../../components/LangSwitch.jsx";
import NotifBell from "../../components/NotifBell.jsx";
import { useSession, logout, homeFor } from "../../lib/session.js";
import { useNotices } from "../../lib/notices.js";
import "../../student.css";
import "../../parent.css";
import "../../teacher.css";
import "../../teacher-premium.css";
import { useI18n } from "../../i18n/index.jsx";

const ITEMS = [
  { to: "/teacher", label: "Dashboard", icon: "grid", end: true },
  { to: "/teacher/courses", label: "My courses", icon: "book" },
  { to: "/teacher/students", label: "Students", icon: "users" },
  { to: "/teacher/announce", label: "Announcements", icon: "edit" },
  { to: "/teacher/earnings", label: "Earnings", icon: "wallet" },
  { to: "/teacher/notices", label: "Notices", icon: "bell" },
  { to: "/teacher/settings", label: "Settings", icon: "settings" },
];

function TopBar({ user }) {
  const { t } = useI18n();
  const navigate = useNavigate();
  const [menu, setMenu] = useState(false);
  const bar = useRef(null);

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
        <Link to="/" className="sp-top__logo" aria-label={t("Talim home")}><img src="/logo-full.png" alt="Talim" /></Link>
        <span className="pp-tag">{t("Teacher")}</span>

        <div className="sp-top__right pp-right">
          <LangSwitch />
          <NotifBell to="/teacher/notices" />
          <div className="sp-drop">
            <button className="sp-me" aria-haspopup="menu" aria-expanded={menu} onClick={() => setMenu((m) => !m)}>
              <span className="sp-me__av">{t(first)[0]}</span>
              <span className="sp-me__name">{t(first)}</span>
            </button>
            {menu && (
              <div className="sp-pop sp-pop--right">
                <div className="sp-pop__who"><strong>{t(user.name)}</strong><small>{t("Teacher account")}</small></div>
                <Link to="/teacher/courses" onClick={() => setMenu(false)}>{t("My courses")}</Link>
                <Link to="/teacher/earnings" onClick={() => setMenu(false)}>{t("Earnings")}</Link>
                <Link to="/teacher/settings" onClick={() => setMenu(false)}>{t("Settings")}</Link>
                <button onClick={out}><Icon name="logout" size={16} /> {t("Log out")}</button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}

export default function TeacherLayout() {
  const user = useSession();
  const navigate = useNavigate();
  const { t } = useI18n();
  const unread = useNotices().filter((n) => n.unread).length;
  if (!user) return <Navigate to="/teacher/login" replace />;
  if (user.role !== "teacher") return <Navigate to={homeFor(user)} replace />;
  const out = () => { logout(); navigate("/"); };

  return (
    <div className="sp pp tp">
      <TopBar user={user} />
      <div className="sp-body">
        <PanelSidebar label={t("Teacher")} items={ITEMS.map((i) => (i.to === "/teacher/notices" ? { ...i, badge: unread } : i))} user={user} role={t("Teacher account")} onLogout={out} />
        <div className="sp-main"><Outlet /></div>
      </div>
      <footer className="sp-foot">
        <span>{t("© 2026 Talim · Demo project")}</span>
        <span><Link to="/courses">{t("All courses")}</Link> · <Link to="/">{t("Main site")}</Link></span>
      </footer>
    </div>
  );
}
