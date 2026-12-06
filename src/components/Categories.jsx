const categories = [
  { title: "Class 6–8", desc: "Build strong basics in Math, Science and English.", courses: 24, tone: "mint" },
  { title: "SSC", desc: "Full syllabus, model tests and board-style practice.", courses: 32, tone: "blue" },
  { title: "HSC", desc: "Physics, Chemistry, Biology and Higher Math, chapter by chapter.", courses: 40, tone: "yellow" },
  { title: "Admission", desc: "Medical, Engineering and University prep with mock exams.", courses: 18, tone: "coral" },
];

export default function Categories() {
  return (
    <section className="cats" id="courses">
      <div className="container">
        <div className="section-head">
          <h2>Pick your class, start today</h2>
          <p>Every course has video lessons, notes and practice questions.</p>
        </div>

        <div className="cats__grid">
          {categories.map((c) => (
            <a href="#start" key={c.title} className={`cat cat--${c.tone}`}>
              <h3>{c.title}</h3>
              <p>{c.desc}</p>
              <span className="cat__count">{c.courses} courses</span>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}
