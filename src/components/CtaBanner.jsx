import { Link } from "react-router-dom";
import Photo from "./Photo.jsx";
import { photos } from "../data/photos.js";
import { useI18n } from "../i18n/index.jsx";

export default function CtaBanner() {
  const { t } = useI18n();
  return (
    <section className="cta">
      <div className="cta__bg" aria-hidden="true">
        <Photo id={photos.cta} w={1600} className="cta__img" />
      </div>
      <div className="container cta__inner">
        <h2>{t("Your next exam starts with one free class.")}</h2>
        <p>{t("Join thousands of students learning on Talim. No card needed.")}</p>
        <Link to="/courses?free=1" className="btn btn--primary btn--lg">{t("Try a free course")}</Link>
      </div>
    </section>
  );
}
