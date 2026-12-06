import Hero from "../components/Hero.jsx";
import Categories from "../components/Categories.jsx";
import Marquee from "../components/Marquee.jsx";
import CtaBanner from "../components/CtaBanner.jsx";
import Stats from "../components/Stats.jsx";
import FeaturedCourses from "../components/FeaturedCourses.jsx";

export default function Home() {
  return (
    <>
      <Hero />
      <Marquee />
      <Categories />
      <FeaturedCourses />
      <CtaBanner />
      <Stats />
    </>
  );
}
