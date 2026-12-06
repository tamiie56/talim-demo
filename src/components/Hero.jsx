import { Link } from "react-router-dom";
import QuizCard from "./QuizCard.jsx";
import { site } from "../data/site.js";

export default function Hero() {
  return (
    <section className="hero" id="top">
      <span className="hero__blob hero__blob--a" aria-hidden="true" />
      <span className="hero__blob hero__blob--b" aria-hidden="true" />
      <div className="container hero__inner">
        <div className="hero__copy">
          <h1>Understand it once.<br />Score well every time.</h1>
          <p className="hero__sub">
            From Class 1 to university, admission tests and BCS. Recorded lessons, live doubt-solving and daily practice in Bangla and English.
          </p>
          <div className="hero__cta">
            <Link to="/courses" className="btn btn--primary btn--lg">Start learning free</Link>
            <a href="#categories" className="btn btn--ghost btn--lg">Find your level</a>
          </div>
          <p className="hero__proof">{site.stats}</p>
        </div>
        <div className="hero__demo">
          <div className="float float--a" aria-hidden="true">🔥 <b>12-day streak</b></div>
          <div className="float float--b" aria-hidden="true">✅ <b>Mock test: 94%</b></div>
          <div className="float float--c" aria-hidden="true"><i /> <b>Live now: Physics doubts</b></div>
          <QuizCard />
        </div>
      </div>
    </section>
  );
}
