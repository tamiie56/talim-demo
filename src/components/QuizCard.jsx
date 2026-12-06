import { useState } from "react";
import { questions } from "../data/quiz.js";

export default function QuizCard() {
  const [idx, setIdx] = useState(0);
  const [picked, setPicked] = useState(null);
  const q = questions[idx];
  const answered = picked !== null;
  const next = () => { setPicked(null); setIdx((i) => (i + 1) % questions.length); };

  return (
    <div className="quiz" role="group" aria-label="Try a sample question">
      <div className="quiz__top">
        <span className="quiz__live"><i aria-hidden="true" /> Sample question {idx + 1}/{questions.length}</span>
        <span className="quiz__subject">{q.subject}</span>
      </div>
      <p className="quiz__q">{q.text}</p>
      <div className="quiz__options">
        {q.options.map((text, i) => {
          const state = answered && i === q.correct ? "is-correct" : answered && i === picked ? "is-wrong" : "";
          return (
            <button key={text} className={`quiz__opt ${state}`} disabled={answered} onClick={() => setPicked(i)}>
              <span className="quiz__key">{String.fromCharCode(65 + i)}</span>{text}
            </button>
          );
        })}
      </div>
      {answered ? (
        <div className="quiz__result" aria-live="polite">
          <strong>{picked === q.correct ? "Correct." : "Not quite."}</strong> {q.explain}
          <button className="quiz__again" onClick={next}>Next question</button>
        </div>
      ) : (
        <p className="quiz__hint">Pick an answer to see the explanation.</p>
      )}
    </div>
  );
}
