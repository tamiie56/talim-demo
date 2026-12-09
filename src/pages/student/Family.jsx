import { useState } from "react";
import Icon from "../../components/Icon.jsx";
import { Avatar } from "../parent/shared.jsx";
import { useSession } from "../../lib/session.js";
import { useStudentLinks, respondRequest, unlink } from "../../lib/links.js";
import "../../parent.css";
import "../../auth.css";
import { useI18n } from "../../i18n/index.jsx";

// Student's side of the parent connection: share the Student ID, answer parent requests, see or remove linked parents.
export default function Family() {
  const user = useSession();
  const { t, date } = useI18n();
  const { requests, parents } = useStudentLinks(user?.id);
  const [copied, setCopied] = useState(false);
  const [confirm, setConfirm] = useState(null); // parent id waiting for "are you sure?"
  if (!user) return null;

  if (user.demo) {
    return (
      <div className="sp-page">
        <header className="sp-sec"><h1>{t("Family")}</h1></header>
        <div className="sp-card sp-empty"><p>{t("This is a demo account, so it has no Student ID. Sign up as a student to get your own ID and link a parent.")}</p></div>
      </div>
    );
  }

  const copy = async () => {
    try { await navigator.clipboard.writeText(user.code); } catch (e) {
      const ta = document.createElement("textarea"); // older browsers / plain http
      ta.value = user.code; document.body.appendChild(ta); ta.select();
      try { document.execCommand("copy"); } catch (err) { /* the code is selectable, so it can still be copied by hand */ }
      ta.remove();
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="sp-page pp">
      <header className="sp-sec"><h1>{t("Family")}</h1></header>

      <section className="sp-card fm-id">
        <h3>{t("Your Student ID")}</h3>
        <p>{t("Give this ID to your parent. They add it in their parent panel and send you a request, and you decide whether to accept.")}</p>
        <div className="fm-code">
          <strong aria-label={t("Your Student ID")}>{user.code}</strong>
          <button className="btn btn--ghost sp-btn-sm" onClick={copy}><Icon name={copied ? "check" : "layers"} size={16} /> {copied ? t("Copied") : t("Copy ID")}</button>
        </div>
      </section>

      <section className="sp-card" style={{ marginTop: 16 }}>
        <h3>{t("Parent requests")}</h3>
        {requests.length === 0 ? <p className="pp-empty">{t("No request waiting.")}</p> : (
          <div className="fm-list">
            {requests.map((r) => (
              <div key={r.id} className="fm-row">
                <Avatar name={r.parent.name} />
                <div className="fm-row__txt"><strong>{r.parent.name}</strong><small>{t("Wants to link as your parent · {when}", { when: date(r.iso) })}</small></div>
                <div className="fm-row__act">
                  <button className="btn btn--primary sp-btn-sm" onClick={() => respondRequest(r.id, true)}>{t("Approve")}</button>
                  <button className="btn btn--ghost sp-btn-sm" onClick={() => respondRequest(r.id, false)}>{t("Decline")}</button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="sp-card" style={{ marginTop: 16 }}>
        <h3>{t("Linked parents")}</h3>
        <p className="pp-empty" style={{ marginTop: 4 }}>{t("Linked parents can see your study time, course progress and test results, and can buy courses for you.")}</p>
        {parents.length === 0 ? <p className="pp-empty">{t("No parent linked yet.")}</p> : (
          <div className="fm-list">
            {parents.map((l) => (
              <div key={l.id} className="fm-row">
                <Avatar name={l.parent.name} />
                <div className="fm-row__txt"><strong>{l.parent.name}</strong><small>{t("Linked since {when}", { when: date(l.iso) })}</small></div>
                <div className="fm-row__act">
                  {confirm === l.parent.id ? (
                    <>
                      <span className="fm-confirm">{t("Remove this parent?")}</span>
                      <button className="btn btn--danger sp-btn-sm" onClick={() => { unlink(l.parent.id, user.id, "student"); setConfirm(null); }}>{t("Remove")}</button>
                      <button className="btn btn--ghost sp-btn-sm" onClick={() => setConfirm(null)}>{t("Cancel")}</button>
                    </>
                  ) : (
                    <button className="btn btn--ghost sp-btn-sm" onClick={() => setConfirm(l.parent.id)}>{t("Unlink")}</button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
