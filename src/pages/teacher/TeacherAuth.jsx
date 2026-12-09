import { useState } from "react";
import { Link } from "react-router-dom";
import Icon from "../../components/Icon.jsx";
import "../../student.css";
import "../../auth.css";
import { useI18n } from "../../i18n/index.jsx";

// /teacher/login and /teacher/signup.
// The teacher panel is not built yet, so these pages only show the form and say so: nothing is saved or signed in.
// When the panel exists: add role "teacher" to lib/auth.js (signUp / logIn) and send the teacher to /teacher from here.
export default function TeacherAuth({ mode }) {
  const { t } = useI18n();
  const signup = mode === "signup";
  const [f, setF] = useState({ name: "", ident: "", subject: "", password: "" });
  const [tried, setTried] = useState(false);
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }));
  const submit = (e) => { e.preventDefault(); setTried(true); }; // nothing is stored

  return (
    <div className="ta">
      <div className="ta__box">
        <img className="lm__logo" src="/logo-full.png" alt="Talim" />
        <span className="ta__tag"><Icon name="cap" size={14} /> {t("Teacher")}</span>
        <h1>{signup ? t("Teacher sign up") : t("Teacher login")}</h1>
        <p className="lm__sub">{signup ? t("Teach on Talim and reach students across Bangladesh.") : t("Log in to your teacher panel.")}</p>

        <div className={`ta__soon ${tried ? "is-hit" : ""}`} role="status">
          <Icon name="construction" size={20} />
          <div>
            <strong>{t("Teacher panel is coming soon")}</strong>
            <small>{t("Teacher accounts are not open yet, so sign-up and login do not work for now. We will open them when the panel is ready.")}</small>
          </div>
        </div>

        <form className="am__form" onSubmit={submit} noValidate>
          {signup && <label>{t("Full name")}<input value={f.name} onChange={set("name")} autoComplete="name" placeholder={t("Full name")} /></label>}
          <label>{t("Email or mobile number")}<input value={f.ident} onChange={set("ident")} autoComplete="username" placeholder="name@email.com / 01XXXXXXXXX" /></label>
          {signup && <label>{t("Subject you teach")}<input value={f.subject} onChange={set("subject")} placeholder={t("e.g. Physics, Math, English")} /></label>}
          <label>{t("Password")}<input type="password" value={f.password} onChange={set("password")} autoComplete={signup ? "new-password" : "current-password"} placeholder={signup ? t("At least 6 characters") : t("Your password")} /></label>
          <button className="btn btn--primary am__submit" type="submit">{signup ? t("Create teacher account") : t("Login")}</button>
        </form>

        <p className="ta__switch">
          {signup
            ? <>{t("Already a teacher here?")} <Link to="/teacher/login">{t("Login")}</Link></>
            : <>{t("New teacher?")} <Link to="/teacher/signup">{t("Sign up")}</Link></>}
        </p>
        <p className="ta__switch"><Link to="/">← {t("Back to Talim")}</Link></p>
      </div>
    </div>
  );
}
