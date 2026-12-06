import { useState } from "react";
import { Link } from "react-router-dom";
import Reveal from "./Reveal.jsx";
import CategoryArt from "./CategoryArt.jsx";
import { categories, groups } from "../data/categories.js";
import { courses } from "../data/courses.js";

export default function Categories() {
  const [group, setGroup] = useState("all");
  const list = group === "all" ? categories : categories.filter((c) => c.group === group);

  return (
    <section className="cats" id="categories">
      <div className="container">
        <div className="section-head">
          <h2>Pick your level, start today</h2>
          <p>Every course has video lessons, notes and practice questions.</p>
        </div>

        <div className="chips" role="tablist" aria-label="Category groups">
          {[{ id: "all", label: "All" }, ...groups].map((g) => (
            <button key={g.id} role="tab" aria-selected={group === g.id}
              className={`chip ${group === g.id ? "is-active" : ""}`} onClick={() => setGroup(g.id)}>
              {g.label}
            </button>
          ))}
        </div>

        <div className="cats__grid">
          {list.map((c, i) => (
            <Reveal key={c.slug} delay={(i % 4) * 70}>
              <Link to={`/courses?category=${c.slug}`} className="cat">
                <CategoryArt cat={c} className="cat__photo" />
                <div className="cat__body">
                  <h3>{c.bn}</h3>
                  <p>{c.desc}</p>
                  <span className="cat__count">{courses.filter((x) => x.category === c.slug).length} courses</span>
                </div>
              </Link>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
