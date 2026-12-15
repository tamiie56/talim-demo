import { useNavigate } from "react-router-dom";
import Icon from "./Icon.jsx";
import Modal from "../pages/parent/Modal.jsx";
import AnnouncementThread from "./AnnouncementThread.jsx";
import { noticeAction, nt, nd } from "../lib/notices.js";
import { useI18n } from "../i18n/index.jsx";

// An opened notice: the whole title and message, the date, and (when it makes sense) a button to the page it is about.
export default function NoticeModal({ notice, role, onClose }) {
  const { t, date } = useI18n();
  const navigate = useNavigate();
  const action = noticeAction(notice, role);
  const go = () => { onClose(); navigate(action.to); };
  return (
    <Modal title={nt(t, notice, "title")} onClose={onClose} wide>
      <p className="nm__date">{nd(t, date, notice)}</p>
      <p className="nm__body">{nt(t, notice, "body")}</p>
      {notice.vars?.announcementId && role !== "parent" && <AnnouncementThread id={notice.vars.announcementId} post={!!notice.vars.kind} />}
      <div className="pp-form__row nm__act">
        {action && <button type="button" className="btn btn--primary" onClick={go}>{t(action.label)} <Icon name="right" size={15} /></button>}
        <button type="button" className="btn btn--ghost" onClick={onClose}>{t("Close")}</button>
      </div>
    </Modal>
  );
}
