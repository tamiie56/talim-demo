import { Link, NavLink } from "react-router-dom";
import Icon from "./Icon.jsx";

// Left sidebar shared by the student and parent panels (the only place with panel navigation).
// items: [{ to, label, icon, end? }]   explore: optional [{ to, label }]
export default function PanelSidebar({ label, items, explore, user, role, onLogout }) {
  return (
    <aside className="sb" aria-label={label}>
      <nav className="sb__nav">
        <p className="sb__h">Menu</p>
        {items.map((i) => (
          <NavLink key={i.to} to={i.to} end={i.end} className="sb__i">
            <span className="sb__ic"><Icon name={i.icon} size={19} /></span>
            <span className="sb__tx">{i.label}</span>
          </NavLink>
        ))}
        {explore && (
          <div className="sb__explore">
            <p className="sb__h">Explore</p>
            {explore.map((l) => (
              <Link key={l.label} to={l.to} className="sb__l">{l.label}<Icon name="right" size={14} /></Link>
            ))}
          </div>
        )}
      </nav>

      <div className="sb__foot">
        <Link to="/" className="sb__i"><span className="sb__ic"><Icon name="home" size={19} /></span><span className="sb__tx">Main site</span></Link>
        <div className="sb__me">
          <span className="sb__av">{user.name[0]}</span>
          <span className="sb__who"><strong>{user.name}</strong><small>{role}</small></span>
          <button className="sb__out" onClick={onLogout} aria-label="Log out" title="Log out"><Icon name="logout" size={18} /></button>
        </div>
      </div>
    </aside>
  );
}
