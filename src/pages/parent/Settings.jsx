import { useState } from "react";
import { useNavigate } from "react-router-dom";
import Icon from "../../components/Icon.jsx";
import { useSession, updateSession, logout } from "../../lib/session.js";
import { resetFamily } from "../../lib/family.js";

const PREFS = [
  ["weekly", "Weekly report", "Get a summary of every child's week."],
  ["lowActivity", "Low activity alert", "Tell me when a child skips 3 or more study days."],
  ["tests", "Test results", "Tell me when a new test result is published."],
];

export default function Settings() {
  const user = useSession();
  const navigate = useNavigate();
  const [name, setName] = useState(user?.name || "");
  const [phone, setPhone] = useState(user?.phone || "");
  const [saved, setSaved] = useState(false);
  if (!user) return null;
  const prefs = { weekly: true, lowActivity: true, tests: true, ...user.prefs };

  const save = (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    updateSession({ name: name.trim(), phone: phone.trim() });
    setSaved(true);
    setTimeout(() => setSaved(false), 2200);
  };
  const toggle = (key) => updateSession({ prefs: { ...prefs, [key]: !prefs[key] } });

  return (
    <div className="sp-page pp-page">
      <header className="sp-sec"><h1>Settings</h1></header>

      <div className="pp-set">
        <section className="sp-card">
          <h3>Your profile</h3>
          <form className="pp-form" onSubmit={save}>
            <label>Full name<input value={name} onChange={(e) => setName(e.target.value)} required /></label>
            <label>Phone number<input value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" placeholder="01XXX-XXXXXX" /></label>
            <div className="pp-form__row">
              <button className="btn btn--primary" type="submit">Save changes</button>
              {saved && <span className="pp-saved"><Icon name="check" size={16} /> Saved</span>}
            </div>
          </form>
        </section>

        <section className="sp-card">
          <h3>Notifications</h3>
          <ul className="pp-toggles">
            {PREFS.map(([key, title, sub]) => (
              <li key={key}>
                <div><strong>{title}</strong><small>{sub}</small></div>
                <button role="switch" aria-checked={prefs[key]} aria-label={title} className={`pp-switch ${prefs[key] ? "is-on" : ""}`} onClick={() => toggle(key)}><i /></button>
              </li>
            ))}
          </ul>
        </section>

        <section className="sp-card">
          <h3>Account</h3>
          <div className="pp-acct">
            <button className="btn btn--ghost" onClick={() => { logout(); navigate("/"); }}><Icon name="logout" size={16} /> Log out</button>
            <button className="btn btn--ghost" onClick={() => { resetFamily(); }}>Reset demo data</button>
          </div>
          <p className="pp-form__note">Reset demo data removes added children, purchases and read marks, and goes back to the starting data.</p>
        </section>
      </div>
    </div>
  );
}
