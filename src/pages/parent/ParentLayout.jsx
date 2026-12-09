import { useEffect, useRef, useState } from "react";
import { Link, Navigate, Outlet, useNavigate } from "react-router-dom";
import Icon from "../../components/Icon.jsx";
import PanelSidebar from "../../components/PanelSidebar.jsx";
import LangSwitch from "../../components/LangSwitch.jsx";
import { useSession, logout } from "../../lib/session.js";
import { useNotices } from "../../lib/notices.js";
import "../../student.css";
import "../../parent.css";
import { useI18n } from "../../i18n/index.jsx";

const ITEMS = [
  { to: "/parent", label: "Dashboard", icon: "grid", end: true },
  { to: "/parent/children", label: "My children", icon: "users" },
  { to: "/parent/courses", label: "Buy courses", icon: "bag" },
  { to: "/parent/payments", label: "Payments", icon: "wallet" },
  { to: "/parent/notices", label: "Notices", icon: "bell" },
  { to: "/parent/settings", label: "Settings", icon: "settings" },
];

function TopBar({ user, unread }) {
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
        <span className="pp-tag">{t("Parent")}</span>

        <div className="sp-top__right pp-right">
          <LangSwitch />
          <Link to="/parent/notices" className="sp-top__icon" aria-label={t("{n} new notices", { n: unread })}>
            <Icon name="bell" size={20} />{unread > 0 && <i>{unread}</i>}
          </Link>
          <div className="sp-drop">
            <button className="sp-me" aria-expanded={menu} onClick={() => setMenu((m) => !m)}>
              <span className="sp-me__av">{t(first)[0]}</span>
              <span className="sp-me__name">{t(first)}</span>
              <Icon name="down" size={14} />
            </button>
            {menu && (
              <div className="sp-pop sp-pop--right">
                <div className="sp-pop__who"><strong>{t(user.name)}</strong><small>{t("Parent account")}</small></div>
                <Link to="/parent/children" onClick={() => setMenu(false)}>{t("My children")}</Link>
                <Link to="/parent/payments" onClick={() => setMenu(false)}>{t("Payments")}</Link>
                <Link to="/parent/settings" onClick={() => setMenu(false)}>{t("Settings")}</Link>
                <button onClick={out}><Icon name="logout" size={16} /> {t("Log out")}</button>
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
  const navigate = useNavigate();
  const { t } = useI18n();
  const unread = useNotices().filter((n) => n.unread).length;
  if (!user) return <Navigate to="/" replace />;
  if (user.role !== "parent") return <Navigate to="/student" replace />;
  const out = () => { logout(); navigate("/"); };

  return (
    <div className="sp pp">
      <TopBar user={user} unread={unread} />
      <div className="sp-body">
        <PanelSidebar label={t("Parent")} items={ITEMS.map((i) => (i.to === "/parent/notices" ? { ...i, badge: unread } : i))} user={user} role={t("Parent account")} onLogout={out} />
        <div className="sp-main"><Outlet /></div>
      </div>
      <footer className="sp-foot">
        <span>{t("© 2026 Talim · Demo project")}</span>
        <span><Link to="/courses">{t("All courses")}</Link> · <Link to="/">{t("Main site")}</Link></span>
      </footer>
    </div>
  );
}
