import { Link } from "react-router-dom";
import { useI18n } from "../i18n/index.jsx";

const TITLES = { privacy: "Privacy Policy", terms: "Terms & Condition", refund: "Refund Policy" };

// Placeholder pages for the footer links. Replace the text with the real policy before launch.
export default function Legal({ kind }) {
  const { t } = useI18n();
  return (
    <section className="container page-empty">
      <h1>{t(TITLES[kind])}</h1>
      <p>{t("This page is a placeholder. The final text will be added before the site goes live.")}</p>
      <Link to="/" className="btn btn--primary">{t("Back to home")}</Link>
    </section>
  );
}
