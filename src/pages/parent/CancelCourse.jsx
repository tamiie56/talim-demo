import { useState } from "react";
import Modal from "./Modal.jsx";
import { cancelCourse } from "../../lib/family.js";
import "../../auth.css";
import { useI18n } from "../../i18n/index.jsx";

// Confirm dialog: the parent takes a course out of a child's account
export default function CancelCourse({ child, course, onClose }) {
  const { t } = useI18n();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const first = t(child.name).split(" ")[0];

  const confirm = async () => {
    if (busy) return;
    setBusy(true); setErr("");
    const res = await cancelCourse(child.id, course.id); // real accounts: { ok } or { error }
    setBusy(false);
    if (res?.error) { setErr(res.error); return; }
    onClose();
  };

  return (
    <Modal title={t("Cancel this course?")} onClose={onClose}>
      <div className="pp-order">
        <div><small>{t("Course")}</small><strong>{t(course.title)}</strong></div>
        <div><small>{t("For")}</small><strong>{t(child.name)}</strong></div>
      </div>
      <p className="pp-form__note">{t("{course} will be removed from {name}'s account, and {name} will not be able to open it any more. You can buy it again later.", { course: t(course.title), name: first })}</p>
      <p className="pp-form__note">{t("Demo only: no real money is returned.")}</p>
      {err && <p className="am__err" role="alert">{t(err)}</p>}
      <div className="pp-done__act pp-cancel__act">
        <button className="btn btn--ghost" onClick={onClose} disabled={busy}>{t("Keep course")}</button>
        <button className="btn btn--danger" onClick={confirm} disabled={busy}>{t("Cancel course")}</button>
      </div>
    </Modal>
  );
}
