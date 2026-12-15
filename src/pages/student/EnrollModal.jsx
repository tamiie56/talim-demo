import { useState } from "react";
import { Link } from "react-router-dom";
import Icon from "../../components/Icon.jsx";
import Modal from "../parent/Modal.jsx";
import { enrollNow } from "../../lib/enroll.js";
import { useSession } from "../../lib/session.js";
import { useI18n } from "../../i18n/index.jsx";
import "../../parent.css";
import "../../auth.css";

const METHODS = ["bKash", "Nagad", "Card"];

// A student joins a course on their own (no parent account needed)
export default function EnrollModal({ course, onClose }) {
  const { t, price } = useI18n();
  const user = useSession();
  const [method, setMethod] = useState("bKash");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [err, setErr] = useState("");
  const free = course.price === 0;

  const pay = async () => {
    if (busy) return;
    setBusy(true); setErr("");
    const res = await enrollNow(course.id);
    setBusy(false);
    if (res?.error) { setErr(res.error); return; }
    setDone(true);
  };

  if (user?.demo) {
    return (
      <Modal title={t("Real account needed")} onClose={onClose}>
        <p className="pp-form__note">{t("The demo student account cannot join courses. Create a student account or log in with one, then try again.")}</p>
        <div className="pp-done__act pp-cancel__act"><button className="btn btn--primary" onClick={onClose}>{t("Close")}</button></div>
      </Modal>
    );
  }
  if (done) {
    return (
      <Modal title={t("You joined the course")} onClose={onClose}>
        <div className="pp-done">
          <span className="sp-ico tone-green sp-ico--lg"><Icon name="check" size={28} /></span>
          <p>{t("{course} is now in your courses.", { course: t(course.title) })}</p>
          <div className="pp-done__act">
            <button className="btn btn--ghost" onClick={onClose}>{t("Keep browsing")}</button>
            <Link to="/student/courses" className="btn btn--primary" onClick={onClose}>{t("My courses")}</Link>
          </div>
        </div>
      </Modal>
    );
  }
  return (
    <Modal title={free ? t("Enroll for free") : t("Confirm purchase")} onClose={onClose}>
      <div className="pp-order">
        <div><small>{t("Course")}</small><strong>{t(course.title)}</strong></div>
        <div><small>{t("Total")}</small><strong>{price(course.price)}</strong></div>
      </div>
      {!free && (
        <fieldset className="pp-pay">
          <legend>{t("Pay with")}</legend>
          {METHODS.map((m) => (
            <label key={m} className={method === m ? "is-on" : ""}><input type="radio" name="m" checked={method === m} onChange={() => setMethod(m)} />{m}</label>
          ))}
        </fieldset>
      )}
      <p className="pp-form__note">{t("Demo only: no real payment is taken.")}</p>
      {err && <p className="am__err" role="alert">{t(err)}</p>}
      <button className="btn btn--primary pp-wide" onClick={pay} disabled={busy}>{free ? t("Enroll") : t("Pay {amount}", { amount: price(course.price) })}</button>
    </Modal>
  );
}
