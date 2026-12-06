import { useState } from "react";

const question = {
  subject: "Physics · Class 10",
  text: "A ball is thrown straight up. At its highest point, what is its acceleration?",
  options: [
    { id: "a", text: "Zero" },
    { id: "b", text: "9.8 m/s² downward" },
    { id: "c", text: "9.8 m/s² upward" },
    { id: "d", text: "Equal to its initial velocity" },
  ],
  correct: "b",
  explain:
    "Velocity is zero at the top, but gravity still pulls. Acceleration stays 9.8 m/s² downward the whole flight.",
};

export default function QuizCard() {
  const [picked, setPicked] = useState(null);
  const answered = picked !== null;

  return (
    <div className="quiz" role="group" aria-label="Try a sample question">
      <div className="quiz__top">
        <span className="quiz__live">
          <i aria-hidden="true" /> Sample question
        </span>
        <span className="quiz__subject">{question.subject}</span>
      </div>

      <p className="quiz__q">{question.text}</p>

      <div className="quiz__options">
        {question.options.map((o) => {
          let state = "";
          if (answered && o.id === question.correct) state = "is-correct";
          else if (answered && o.id === picked) state = "is-wrong";
          return (
            <button
              key={o.id}
              className={`quiz__opt ${state}`}
              disabled={answered}
              onClick={() => setPicked(o.id)}
            >
              <span className="quiz__key">{o.id.toUpperCase()}</span>
              {o.text}
            </button>
          );
        })}
      </div>

      {answered ? (
        <div className="quiz__result" aria-live="polite">
          <strong>
            {picked === question.correct ? "Correct." : "Not quite."}
          </strong>{" "}
          {question.explain}
          <button className="quiz__again" onClick={() => setPicked(null)}>
            Try again
          </button>
        </div>
      ) : (
        <p className="quiz__hint">Pick an answer to see the explanation.</p>
      )}
    </div>
  );
}
