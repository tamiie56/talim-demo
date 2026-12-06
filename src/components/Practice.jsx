import { Link } from "react-router-dom";
import QuizCard from "./QuizCard.jsx";

export default function Practice() {
  return (
    <section className="practice">
      <div className="container practice__grid">
        <div>
          <h2>Practise like it is the real exam</h2>
          <p>
            Every course comes with daily questions, instant answers and a clear explanation, so you learn from each mistake. Try one now.
          </p>
          <Link to="/courses?free=1" className="btn btn--ghost btn--lg">Browse free courses</Link>
        </div>
        <QuizCard />
      </div>
    </section>
  );
}
