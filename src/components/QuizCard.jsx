import { useState } from "react";
import { questions } from "../data/quiz.js";
import { useI18n } from "../i18n/index.jsx";

const pieces = Array.from({ length: 14 }, (_, i) => ({ x: (i - 7) * 22, r: (i * 47) % 360, d: (i % 5) * 60 }));

export default function QuizCard() {
  const { t, isBn } = useI18n();
  const [idx, setIdx] = useState(0);
  const [picked, setPicked] = useState(null);
  const q = questions[idx];
  const answered = picked !== null;
  const right = picked === q.correct;
  const next = () => { setPicked(null); setIdx((i) => (i + 1) % questions.length); };

  return (
    <div className="quiz" role="group" aria-label={t("Try a sample question")}>
      {answered && right && (
        <div className="confetti" aria-hidden="true" key={`c${idx}`}>
          {pieces.map((p, i) => <i key={i} style={{ "--x": `${p.x}px`, "--r": `${p.r}deg`, animationDelay: `${p.d}ms` }} />)}
        </div>
      )}
      <div className="quiz__top">
        <span className="quiz__live"><i aria-hidden="true" /> {t("Sample question {n}/{total}", { n: idx + 1, total: questions.length })}</span>
        <span className="quiz__subject">{t(q.subject)}</span>
      </div>
      <p className="quiz__q" key={idx}>{t(q.text)}</p>
      <div className="quiz__options" key={`o${idx}`}>
        {q.options.map((text, i) => {
          const state = answered && i === q.correct ? "is-correct" : answered && i === picked ? "is-wrong" : "";
          return (
            <button key={text} className={`quiz__opt ${state}`} disabled={answered} onClick={() => setPicked(i)}>
              <span className="quiz__key">{(isBn ? ["ক", "খ", "গ", "ঘ"] : ["A", "B", "C", "D"])[i]}</span>{t(text)}
            </button>
          );
        })}
      </div>
      {answered ? (
        <div className="quiz__result" aria-live="polite">
          <strong>{right ? t("Correct!") : t("Not quite.")}</strong> {t(q.explain)}
          <button className="quiz__again" onClick={next}>{t("Next question")}</button>
        </div>
      ) : (
        <p className="quiz__hint">{t("Pick an answer to see the explanation.")}</p>
      )}
    </div>
  );
}
