import QuizCard from "./QuizCard.jsx";

export default function Hero() {
  return (
    <section className="hero" id="top">
      <div className="container hero__inner">
        <div className="hero__copy">
          <h1>
            Understand it once.
            <br />
            Score well every time.
          </h1>
          <p className="hero__sub">
            Recorded lessons, live doubt-solving and daily practice for Class 6
            to HSC and university admission — in Bangla and English.
          </p>
          <div className="hero__cta">
            <a href="#start" className="btn btn--primary btn--lg">Start learning free</a>
            <a href="#courses" className="btn btn--ghost btn--lg">Browse courses</a>
          </div>
          <p className="hero__proof">
            Join 2,00,000+ students already practising every day.
          </p>
        </div>

        <div className="hero__demo">
          <QuizCard />
        </div>
      </div>
    </section>
  );
}
