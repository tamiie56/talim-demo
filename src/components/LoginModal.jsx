import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Link, useNavigate } from "react-router-dom";
import { loginAsStudent, loginAsParent, homeFor } from "../lib/session.js";
import { signUp, logIn } from "../lib/auth.js";
import { STREAMS, hasStreams } from "../data/themes.js";
import { categories } from "../data/categories.js";
import Icon from "./Icon.jsx";
import "../student.css";
import "../auth.css";
import { useI18n } from "../i18n/index.jsx";

// Login and sign-up for students and parents (accounts are stored by lib/auth.js).
const blank = { name: "", ident: "", password: "", classSlug: "ssc", stream: "science", school: "" };

export default function LoginModal({ open, onClose }) {
  const navigate = useNavigate();
  const { t, cn, cr } = useI18n();
  const [mode, setMode] = useState("login"); // "login" | "signup"
  const [role, setRole] = useState("student");
  const [f, setF] = useState(blank);
  const [show, setShow] = useState(false);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  // start from a clean form every time the modal opens (only on open: Navbar passes a new onClose on every render)
  useEffect(() => {
    if (open) { setMode("login"); setRole("student"); setF(blank); setShow(false); setErr(""); setBusy(false); }
  }, [open]);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", onKey); document.body.style.overflow = prev; };
  }, [open, onClose]);

  if (!open) return null;

  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }));
  const switchMode = (m) => { setMode(m); setErr(""); };
  const submit = async (e) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true); setErr("");
    const res = mode === "login" ? await logIn({ ...f, role }) : await signUp({ ...f, role });
    setBusy(false);
    if (res.error) { setErr(res.error); return; }
    onClose();
    navigate(homeFor(res.user));
  };
  const demo = (as) => {
    if (as === "parent") loginAsParent(); else loginAsStudent();
    onClose();
    navigate(as === "parent" ? "/parent" : "/student");
  };
  const signup = mode === "signup";

  return createPortal(
    <div className="lm" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="lm__box am" role="dialog" aria-modal="true" aria-labelledby="lm-title">
        <button className="lm__x" onClick={onClose} aria-label={t("Close")}><Icon name="close" size={18} /></button>
        <img className="lm__logo" src="/logo-full.png" alt="Talim" />
        <h2 id="lm-title">{signup ? t("Create your account") : t("Welcome back")}</h2>
        <p className="lm__sub" style={{ marginBottom: 0 }}>{signup ? t("Sign up as a student or as a parent.") : role === "parent" ? t("Log in to your parent account.") : t("Log in to your student account.")}</p>

        <div className="am__tabs" role="tablist">
          <button role="tab" aria-selected={!signup} className={!signup ? "is-on" : ""} onClick={() => switchMode("login")}>{t("Login")}</button>
          <button role="tab" aria-selected={signup} className={signup ? "is-on" : ""} onClick={() => switchMode("signup")}>{t("Sign up")}</button>
        </div>

        <form className="am__form" onSubmit={submit} key={mode} noValidate>
          <div className="am__roles" role="group" aria-label={t("I am a")}>
              <button type="button" className={`am__role ${role === "student" ? "is-on" : ""}`} aria-pressed={role === "student"} onClick={() => setRole("student")}>
                <span className="lm__ico"><Icon name="cap" size={20} /></span>
                <strong>{t("Student")}</strong>
                <small>{t("Learn, practise and take model tests.")}</small>
              </button>
              <button type="button" className={`am__role ${role === "parent" ? "is-on" : ""}`} aria-pressed={role === "parent"} onClick={() => setRole("parent")}>
                <span className="lm__ico"><Icon name="users" size={20} /></span>
                <strong>{t("Parent")}</strong>
                <small>{t("Monitor your children and buy courses.")}</small>
              </button>
          </div>
          <p className="am__teacher">
            {t("Are you a teacher?")}{" "}
            <Link to={signup ? "/teacher/signup" : "/teacher/login"} onClick={onClose}>{signup ? t("Sign up as a teacher") : t("Login as a teacher")}</Link>
          </p>

          {signup && <label>{t("Full name")}<input autoFocus value={f.name} onChange={set("name")} autoComplete="name" placeholder={t("Full name")} /></label>}
          <label>{t("Email or mobile number")}<input autoFocus={!signup} value={f.ident} onChange={set("ident")} autoComplete="username" inputMode="email" placeholder="name@email.com / 01XXXXXXXXX" /></label>
          <label>{t("Password")}
            <span className="am__pw">
              <input type={show ? "text" : "password"} value={f.password} onChange={set("password")} autoComplete={signup ? "new-password" : "current-password"} placeholder={signup ? t("At least 6 characters") : t("Your password")} />
              <button type="button" onClick={() => setShow((s) => !s)} aria-pressed={show}>{show ? t("Hide") : t("Show")}</button>
            </span>
          </label>

          {signup && role === "student" && (
            <>
              <label>{t("Class")}
                <select value={f.classSlug} onChange={set("classSlug")}>
                  {categories.map((c) => <option key={c.slug} value={c.slug}>{cn(c.slug)} ({cr(c.slug)})</option>)}
                </select>
              </label>
              {hasStreams(f.classSlug) && (
                <label>{t("Your group")}
                  <select value={f.stream} onChange={set("stream")}>
                    {STREAMS.map((x) => <option key={x.id} value={x.id}>{t(x.label)}</option>)}
                  </select>
                </label>
              )}
              <label>{t("School or college")} <small>{t("(optional)")}</small><input value={f.school} onChange={set("school")} placeholder={t("School or college")} /></label>
            </>
          )}

          {err && <p className="am__err" role="alert">{t(err)}</p>}
          <button className="btn btn--primary am__submit" type="submit" disabled={busy}>{signup ? t("Create account") : t("Login")}</button>
        </form>

        <div className="am__demo">
          <span>{t("Just looking around?")}</span>
          <button type="button" onClick={() => demo("student")}>{t("Student demo")}</button>
          <button type="button" onClick={() => demo("parent")}>{t("Parent demo")}</button>
        </div>
      </div>
    </div>,
    document.body
  );
}
