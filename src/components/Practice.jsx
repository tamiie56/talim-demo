import { Link } from "react-router-dom";
import QuizCard from "./QuizCard.jsx";
import { useI18n } from "../i18n/index.jsx";

export default function Practice() {
  const { t } = useI18n();
  return (
    <section className="practice">
      <div className="container practice__grid">
        <div>
          <h2>{t("Practise like it is the real exam")}</h2>
          <p>
            {t("Every course comes with daily questions, instant answers and a clear explanation, so you learn from each mistake. Try one now.")}
          </p>
          <Link to="/courses?free=1" className="btn btn--ghost btn--lg">{t("Browse free courses")}</Link>
        </div>
        <QuizCard />
      </div>
    </section>
  );
}
