import { useI18n } from "../i18n/index.jsx";

// EN | বাং toggle, used in the public navbar and in the student / parent top bars.
export default function LangSwitch() {
  const { lang, setLang } = useI18n();
  return (
    <div className="lang" role="group" aria-label="Language">
      <button type="button" className={lang === "en" ? "is-on" : ""} aria-pressed={lang === "en"} onClick={() => setLang("en")}>EN</button>
      <button type="button" className={lang === "bn" ? "is-on" : ""} aria-pressed={lang === "bn"} onClick={() => setLang("bn")} lang="bn">বাংলা</button>
    </div>
  );
}
