import Icon from "../../components/Icon.jsx";
import NoticeList from "../../components/NoticeList.jsx";
import { useNotices, markAllRead } from "../../lib/notices.js";
import { useI18n } from "../../i18n/index.jsx";

// Used by the parent panel and by the teacher panel (/teacher/notices)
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

      {notices.length === 0 && <div className="sp-card sp-empty"><p>{t("No notices yet.")}</p></div>}
      <NoticeList notices={notices} />
    </div>
  );
}
