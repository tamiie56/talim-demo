import { Link, NavLink } from "react-router-dom";
import Icon from "./Icon.jsx";
import { useI18n } from "../i18n/index.jsx";

// Left sidebar shared by the student and parent panels (the only place with panel navigation).
// items: [{ to, label, icon, end?, badge? }]   explore: optional [{ to, label }]
export default function PanelSidebar({ label, items, explore, user, role, onLogout, extra }) {
  const { t } = useI18n();
  return (
    <aside className="sb" aria-label={label}>
      <nav className="sb__nav">
        <p className="sb__h">{t("Menu")}</p>
        {items.map((i) => (
          <NavLink key={i.to} to={i.to} end={i.end} className="sb__i">
            <span className="sb__ic"><Icon name={i.icon} size={19} /></span>
            <span className="sb__tx">{t(i.label)}</span>
            {i.badge > 0 && <em className="sb__badge" aria-label={t("{n} new", { n: i.badge })}>{i.badge}</em>}
          </NavLink>
        ))}
        {explore && (
          <div className="sb__explore">
            <p className="sb__h">{t("Explore")}</p>
            {explore.map((l) => (
              <Link key={l.label} to={l.to} className="sb__l">{t(l.label)}<Icon name="right" size={14} /></Link>
            ))}
          </div>
        )}
      </nav>

      {extra}

      <div className="sb__foot">
        <Link to="/" className="sb__i"><span className="sb__ic"><Icon name="home" size={19} /></span><span className="sb__tx">{t("Main site")}</span></Link>
        <div className="sb__me">
          <span className="sb__av">{t(user.name)[0]}</span>
          <span className="sb__who"><strong>{t(user.name)}</strong><small>{role}</small></span>
          <button className="sb__out" onClick={onLogout} aria-label={t("Log out")} title={t("Log out")}><Icon name="logout" size={18} /></button>
        </div>
      </div>
    </aside>
  );
}
