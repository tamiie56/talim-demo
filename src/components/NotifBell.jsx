import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import Icon from "./Icon.jsx";
import NoticeModal from "./NoticeModal.jsx";
import { useNotices, markAllRead, markRead, nt, nd } from "../lib/notices.js";
import { useSession } from "../lib/session.js";
import { useI18n } from "../i18n/index.jsx";

// Bell in the top bar: opens a small panel with all notices; "View all" goes to the full Notices page.
export default function NotifBell({ to }) {
  const { t, date } = useI18n();
  const notices = useNotices();
  const unread = notices.filter((n) => n.unread).length;
  const [open, setOpen] = useState(false);
  const box = useRef(null);
  const { pathname } = useLocation();
  const [shown, setShown] = useState(null); // the notice that was clicked, opened in full
  const role = useSession()?.role || "student";
  const openNotice = (n) => { markRead(n); setOpen(false); setShown(n); };

  useEffect(() => { setOpen(false); }, [pathname]);

  useEffect(() => {
    if (!open) return undefined;
    const away = (e) => { if (box.current && !box.current.contains(e.target)) setOpen(false); };
    const esc = (e) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", away);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", away); document.removeEventListener("keydown", esc); };
  }, [open]);

  return (
    <>
    <div className="sp-drop" ref={box}>
      <button type="button" className="sp-top__icon" aria-haspopup="dialog" aria-expanded={open} aria-label={t("{n} new notices", { n: unread })} onClick={() => setOpen((o) => !o)}>
        <Icon name="bell" size={20} />{unread > 0 && <i>{unread}</i>}
      </button>

      {open && (
        <div className="np" role="dialog" aria-label={t("Notices")}>
          <div className="np__head">
            <strong>{t("Notices")}</strong>
            {unread > 0 && <button type="button" onClick={markAllRead}>{t("Mark all as read")}</button>}
          </div>

          <div className="np__list">
            {notices.length === 0 && <p className="np__empty">{t("No notices yet.")}</p>}
            {notices.map((n) => (
              <button type="button" key={n.id} className={`np__item ${n.unread ? "is-new" : ""}`} onClick={() => openNotice(n)}>
                <span className="np__ico"><Icon name="bell" size={16} /></span>
                <div>
                  <h4>{nt(t, n, "title")}</h4>
                  <p>{nt(t, n, "body")}</p>
                  <small>{nd(t, date, n)}</small>
                </div>
              </button>
            ))}
          </div>

          <Link to={to} className="np__all" onClick={() => setOpen(false)}>{t("View all")} <Icon name="right" size={14} /></Link>
        </div>
      )}
    </div>
    {shown && <NoticeModal notice={shown} role={role} onClose={() => setShown(null)} />}
    </>
  );
}
