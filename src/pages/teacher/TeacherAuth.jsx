import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import Icon from "../../components/Icon.jsx";
import { signUp, logIn } from "../../lib/auth.js";
import { useSession, homeFor } from "../../lib/session.js";
import "../../student.css";
import "../../auth.css";
import { useI18n } from "../../i18n/index.jsx";

// /teacher/login and /teacher/signup: real teacher accounts (saved on the server like student and parent accounts).
export default function TeacherAuth({ mode }) {
  const { t } = useI18n();
  const navigate = useNavigate();
  const user = useSession();
  const signup = mode === "signup";
  const [f, setF] = useState({ name: "", ident: "", subject: "", password: "" });
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }));
  if (user) return <Navigate to={homeFor(user)} replace />;

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setErr("");
    const res = signup ? await signUp({ role: "teacher", ...f }) : await logIn({ ident: f.ident, password: f.password, role: "teacher" });
    setBusy(false);
    if (res.error) { setErr(res.error); return; }
    navigate("/teacher", { replace: true });
  };

  return (
    <div className="ta">
      <div className="ta__box">
        <img className="lm__logo" src="/logo-full.png" alt="Talim" />
        <span className="ta__tag"><Icon name="cap" size={14} /> {t("Teacher")}</span>
        <h1>{signup ? t("Teacher sign up") : t("Teacher login")}</h1>
        <p className="lm__sub">{signup ? t("Teach on Talim and reach students across Bangladesh.") : t("Log in to your teacher panel.")}</p>

        <form className="am__form" onSubmit={submit} noValidate>
          {signup && <label>{t("Full name")}<input value={f.name} onChange={set("name")} autoComplete="name" placeholder={t("Full name")} /></label>}
          <label>{t("Email or mobile number")}<input value={f.ident} onChange={set("ident")} autoComplete="username" placeholder="name@email.com / 01XXXXXXXXX" /></label>
          {signup && <label>{t("Subject you teach")}<input value={f.subject} onChange={set("subject")} placeholder={t("e.g. Physics, Math, English")} /></label>}
          <label>{t("Password")}<input type="password" value={f.password} onChange={set("password")} autoComplete={signup ? "new-password" : "current-password"} placeholder={signup ? t("At least 6 characters") : t("Your password")} /></label>
          {err && <p className="am__err" role="alert">{t(err)}</p>}
          <button className="btn btn--primary am__submit" type="submit" disabled={busy}>{signup ? t("Create teacher account") : t("Login")}</button>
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
