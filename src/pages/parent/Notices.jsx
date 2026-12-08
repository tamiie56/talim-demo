import Icon from "../../components/Icon.jsx";
import { useNotices, markAllRead } from "../../lib/family.js";

export default function Notices() {
  const notices = useNotices();
  const unread = notices.filter((n) => n.unread).length;

  return (
    <div className="sp-page pp-page">
      <header className="sp-sec">
        <h1>Notices</h1>
        {unread > 0 && <button className="btn btn--ghost sp-btn-sm" onClick={markAllRead}><Icon name="check" size={16} /> Mark all as read</button>}
      </header>

      <div className="sp-list">
        {notices.map((n) => (
          <article key={n.id} className={`sp-card pp-notice ${n.unread ? "is-new" : ""}`}>
            <span className="sp-ico"><Icon name="bell" size={20} /></span>
            <div>
              <h3>{n.title}{n.unread && <span className="sp-badge">New</span>}</h3>
              <p>{n.body}</p>
              <small>{n.date}</small>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
