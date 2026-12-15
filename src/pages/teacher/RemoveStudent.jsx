import { useState } from "react";
import Modal from "../parent/Modal.jsx";
import { removeStudent } from "../../lib/teacher.js";
import { useI18n } from "../../i18n/index.jsx";
import "../../auth.css";

// The teacher takes one student out of one of their courses
export default function RemoveStudent({ course, student, onClose }) {
  const { t } = useI18n();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const first = t(student.name).split(" ")[0];

  const confirm = async () => {
    if (busy) return;
    setBusy(true); setErr("");
    const res = await removeStudent(course.id, student.id);
    setBusy(false);
    if (res?.error) { setErr(res.error); return; }
    onClose();
  };

  return (
    <Modal title={t("Remove student from course?")} onClose={onClose}>
      <div className="pp-order">
        <div><small>{t("Course")}</small><strong>{t(course.title)}</strong></div>
        <div><small>{t("Student")}</small><strong>{t(student.name)}</strong></div>
      </div>
      <p className="pp-form__note">{t("{name} will lose access to {course}. {name} and their parents get a notice. Past attendance and homework stay saved.", { name: first, course: t(course.title) })}</p>
      {err && <p className="am__err" role="alert">{t(err)}</p>}
      <div className="pp-done__act pp-cancel__act">
        <button className="btn btn--ghost" onClick={onClose} disabled={busy}>{t("Keep student")}</button>
        <button className="btn btn--danger" onClick={confirm} disabled={busy}>{t("Remove from course")}</button>
      </div>
    </Modal>
  );
}
