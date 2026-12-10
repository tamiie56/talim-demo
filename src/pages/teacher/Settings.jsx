import { useState } from "react";
import { useNavigate } from "react-router-dom";
import Icon from "../../components/Icon.jsx";
import { useSession, updateSession, logout } from "../../lib/session.js";
import { useI18n } from "../../i18n/index.jsx";

export default function Settings() {
  const user = useSession();
  const { t } = useI18n();
  const navigate = useNavigate();
  const [name, setName] = useState(user?.name || "");
  const [subject, setSubject] = useState(user?.subject || "");
  const [phone, setPhone] = useState(user?.phone || "");
  const [saved, setSaved] = useState(false);
  if (!user) return null;

  const save = (e) => {
    e.preventDefault();
    if (name.trim().length < 2 || subject.trim().length < 2) return;
    updateSession({ name: name.trim(), subject: subject.trim(), phone: phone.trim() });
    setSaved(true);
    setTimeout(() => setSaved(false), 2200);
  };

  return (
    <div className="sp-page pp-page">
      <header className="sp-sec"><h1>{t("Settings")}</h1></header>
      <div className="pp-set">
        <section className="sp-card">
          <h3>{t("Your profile")}</h3>
          <form className="pp-form" onSubmit={save}>
            <label>{t("Full name")}<input value={name} onChange={(e) => setName(e.target.value)} required /></label>
            <label>{t("Login (email or phone)")}<input value={user.ident || ""} disabled /></label>
            <label>{t("Subject you teach")}<input value={subject} onChange={(e) => setSubject(e.target.value)} required /></label>
            <label>{t("Phone number")}<input value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" placeholder="01XXX-XXXXXX" /></label>
            <div className="pp-form__row">
              <button className="btn btn--primary" type="submit">{t("Save changes")}</button>
              {saved && <span className="pp-saved"><Icon name="check" size={16} /> {t("Saved")}</span>}
            </div>
          </form>
        </section>
        <section className="sp-card">
          <h3>{t("Account")}</h3>
          <div className="pp-acct"><button className="btn btn--ghost" onClick={() => { logout(); navigate("/"); }}><Icon name="logout" size={16} /> {t("Log out")}</button></div>
        </section>
      </div>
    </div>
  );
}
