import { useEffect } from "react";
import { Routes, Route, Navigate, useLocation } from "react-router-dom";
import Intro from "./components/Intro.jsx";
import Navbar from "./components/Navbar.jsx";
import Footer from "./components/Footer.jsx";
import Home from "./pages/Home.jsx";
import Courses from "./pages/Courses.jsx";
import CourseDetail from "./pages/CourseDetail.jsx";
import Legal from "./pages/Legal.jsx";
import StudentLayout from "./pages/student/StudentLayout.jsx";
import Dashboard from "./pages/student/Dashboard.jsx";
import MyCourses from "./pages/student/MyCourses.jsx";
import StudentCourseSpace from "./pages/student/CourseSpace.jsx";
import Report from "./pages/student/Report.jsx";
import Family from "./pages/student/Family.jsx";
import StudentNotices from "./pages/student/Notices.jsx";
import TeacherAuth from "./pages/teacher/TeacherAuth.jsx";
import TeacherLayout from "./pages/teacher/TeacherLayout.jsx";
import TeacherOverview from "./pages/teacher/Overview.jsx";
import TeacherCourses from "./pages/teacher/Courses.jsx";
import TeacherCourseSpace from "./pages/teacher/CourseSpace.jsx";
import TeacherStudents from "./pages/teacher/Students.jsx";
import TeacherStudent from "./pages/teacher/StudentDetail.jsx";
import TeacherAnnounce from "./pages/teacher/Announce.jsx";
import TeacherEarnings from "./pages/teacher/Earnings.jsx";
import TeacherSettings from "./pages/teacher/Settings.jsx";
import { loadCatalog } from "./lib/catalog.js";
import ComingSoon from "./pages/student/ComingSoon.jsx";
import ParentLayout from "./pages/parent/ParentLayout.jsx";
import Overview from "./pages/parent/Overview.jsx";
import Children from "./pages/parent/Children.jsx";
import ChildReport from "./pages/parent/ChildReport.jsx";
import BuyCourses from "./pages/parent/BuyCourses.jsx";
import Payments from "./pages/parent/Payments.jsx";
import Notices from "./pages/parent/Notices.jsx";
import Settings from "./pages/parent/Settings.jsx";
import { useI18n } from "./i18n/index.jsx";

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

function NotFound() {
  const { t } = useI18n();
  return <div className="container page-empty"><h1>{t("Page not found")}</h1></div>;
}

export default function App() {
  const { pathname } = useLocation();
  const panel = pathname.startsWith("/student") || pathname.startsWith("/parent") || (pathname.startsWith("/teacher") && !/^\/teacher\/(login|signup)\/?$/.test(pathname)); // the panels have their own top bar and footer
  useEffect(() => { // the course list includes courses teachers made; keep it fresh
    loadCatalog();
    const id = setInterval(() => { if (document.visibilityState === "visible") loadCatalog(); }, 60000);
    return () => clearInterval(id);
  }, []);
  return (
    <>
      <Intro />
      <ScrollToTop />
      {!panel && <Navbar />}
      <main>
        <div key={panel ? "panel" : pathname} className="page">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/courses" element={<Courses />} />
          <Route path="/courses/:id" element={<CourseDetail />} />
          <Route path="/privacy" element={<Legal kind="privacy" />} />
          <Route path="/terms" element={<Legal kind="terms" />} />
          <Route path="/student" element={<StudentLayout />}>
            <Route index element={<Dashboard />} />
            <Route path="courses" element={<MyCourses />} />
            <Route path="courses/:id" element={<StudentCourseSpace />} />
            <Route path="report" element={<Report />} />
            <Route path="family" element={<Family />} />
            <Route path="notices" element={<StudentNotices />} />
            <Route path="books" element={<ComingSoon title="Free books" text="Free PDFs and e-books for your class will appear here." />} />
            <Route path="subscription" element={<ComingSoon title="Subscription" text="Your plans and payments will appear here once billing is added." />} />
          </Route>
          <Route path="/teacher" element={<TeacherLayout />}>
            <Route index element={<TeacherOverview />} />
            <Route path="courses" element={<TeacherCourses />} />
            <Route path="courses/:id" element={<TeacherCourseSpace />} />
            <Route path="students" element={<TeacherStudents />} />
            <Route path="students/:id" element={<TeacherStudent />} />
            <Route path="announce" element={<TeacherAnnounce />} />
            <Route path="earnings" element={<TeacherEarnings />} />
            <Route path="notices" element={<Notices />} />
            <Route path="settings" element={<TeacherSettings />} />
          </Route>
          <Route path="/teacher/login" element={<TeacherAuth mode="login" />} />
          <Route path="/teacher/signup" element={<TeacherAuth mode="signup" />} />
          <Route path="/parent" element={<ParentLayout />}>
            <Route index element={<Overview />} />
            <Route path="children" element={<Children />} />
            <Route path="children/:id" element={<ChildReport />} />
            <Route path="courses" element={<BuyCourses />} />
            <Route path="payments" element={<Payments />} />
            <Route path="notices" element={<Notices />} />
            <Route path="settings" element={<Settings />} />
          </Route>
          <Route path="*" element={<NotFound />} />
        </Routes>
        </div>
      </main>
      {!panel && <Footer />}
    </>
  );
}
