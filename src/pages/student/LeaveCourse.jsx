import { useState } from "react";
import Modal from "../parent/Modal.jsx";
import { leaveCourse, askParentToCancel } from "../../lib/enroll.js";
import { useI18n } from "../../i18n/index.jsx";
import "../../parent.css";
import "../../auth.css";

// mode "leave": the student bought it themselves (or the parent is no longer linked), so it is cancelled at once
// mode "ask":   a linked parent bought it, so the parent gets a request and decides
export default function LeaveCourse({ course, mode, onClose }) {
  const { t } = useI18n();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const ask = mode === "ask";

  const confirm = async () => {
    if (busy) return;
    setBusy(true); setErr("");
    const res = await (ask ? askParentToCancel(course.id) : leaveCourse(course.id));
    setBusy(false);
    if (res?.error) { setErr(res.error); return; }
    onClose();
  };

  return (
    <Modal title={ask ? t("Ask your parent to cancel?") : t("Cancel this course?")} onClose={onClose}>
      <div className="pp-order"><div><small>{t("Course")}</small><strong>{t(course.title)}</strong></div></div>
      <p className="pp-form__note">
        {ask
          ? t("Your parent bought {course}, so they decide. We will send them a request, and the course stays in your account until they approve.", { course: t(course.title) })
          : t("{course} will be removed from your account and you will not be able to open it any more. You can join it again later.", { course: t(course.title) })}
      </p>
      {!ask && <p className="pp-form__note">{t("Demo only: no real money is returned.")}</p>}
      {err && <p className="am__err" role="alert">{t(err)}</p>}
      <div className="pp-done__act pp-cancel__act">
        <button className="btn btn--ghost" onClick={onClose} disabled={busy}>{t("Keep course")}</button>
        <button className={`btn ${ask ? "btn--primary" : "btn--danger"}`} onClick={confirm} disabled={busy}>{ask ? t("Send request") : t("Cancel course")}</button>
      </div>
    </Modal>
  );
}
