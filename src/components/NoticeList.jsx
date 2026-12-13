import { useState } from "react";
import Icon from "./Icon.jsx";
import NoticeModal from "./NoticeModal.jsx";
import { markRead, nt, nd } from "../lib/notices.js";
import { useSession } from "../lib/session.js";
import { useI18n } from "../i18n/index.jsx";

// The list on the Notices page (student, parent and teacher): click a notice to read it in full and mark it as read.
export default function NoticeList({ notices }) {
  const { t, date } = useI18n();
  const role = useSession()?.role || "student";
  const [shown, setShown] = useState(null);
  const open = (n) => { markRead(n); setShown(n); };

  return (
    <>
      <div className="sp-list">
        {notices.map((n) => (
          <button type="button" key={n.id} className={`sp-card pp-notice pp-notice--btn ${n.unread ? "is-new" : ""}`} onClick={() => open(n)}>
            <span className="sp-ico"><Icon name="bell" size={20} /></span>
            <div>
              <h3>{nt(t, n, "title")}{n.unread && <span className="sp-badge">{t("New")}</span>}</h3>
              <p>{nt(t, n, "body")}</p>
              <small>{nd(t, date, n)}</small>
            </div>
            <Icon name="right" size={16} />
          </button>
        ))}
      </div>
      {shown && <NoticeModal notice={shown} role={role} onClose={() => setShown(null)} />}
    </>
  );
}
