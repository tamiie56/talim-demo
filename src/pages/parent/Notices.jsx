import Icon from "../../components/Icon.jsx";
import { useNotices, markAllRead } from "../../lib/family.js";
import { useI18n } from "../../i18n/index.jsx";

export default function Notices() {
  const { t } = useI18n();
  const notices = useNotices();
  const unread = notices.filter((n) => n.unread).length;

  return (
    <div className="sp-page pp-page">
      <header className="sp-sec">
        <h1>{t("Notices")}</h1>
        {unread > 0 && <button className="btn btn--ghost sp-btn-sm" onClick={markAllRead}><Icon name="check" size={16} /> {t("Mark all as read")}</button>}
      </header>

      <div className="sp-list">
        {notices.map((n) => (
          <article key={n.id} className={`sp-card pp-notice ${n.unread ? "is-new" : ""}`}>
            <span className="sp-ico"><Icon name="bell" size={20} /></span>
            <div>
              <h3>{t(n.title)}{n.unread && <span className="sp-badge">{t("New")}</span>}</h3>
              <p>{t(n.body)}</p>
              <small>{t(n.date)}</small>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
