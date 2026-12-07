import { useEffect } from "react";
import { Routes, Route, useLocation } from "react-router-dom";
import Intro from "./components/Intro.jsx";
import Navbar from "./components/Navbar.jsx";
import Footer from "./components/Footer.jsx";
import Home from "./pages/Home.jsx";
import Courses from "./pages/Courses.jsx";
import CourseDetail from "./pages/CourseDetail.jsx";

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

export default function App() {
  const { pathname } = useLocation();
  return (
    <>
      <Intro />
      <ScrollToTop />
      <Navbar />
      <main>
        <div key={pathname} className="page">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/courses" element={<Courses />} />
          <Route path="/courses/:id" element={<CourseDetail />} />
          <Route path="*" element={<div className="container page-empty"><h1>Page not found</h1></div>} />
        </Routes>
        </div>
      </main>
      <Footer />
    </>
  );
}
