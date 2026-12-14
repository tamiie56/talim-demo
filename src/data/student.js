import { courses } from "./courses.js";

// Demo data for the student panel. Replace with real API data once the backend exists.
export const demoStudent = { name: "Tamim Reganto", classSlug: "hsc", stream: "science", school: "" };

const byTitle = (t) => courses.find((c) => c.title === t);

// courses the student has started: [course title, progress %, where they stopped]
export const enrolled = [
  ["HSC Physics 1st Paper", 42, "Chapter 3 · Vector and scalar"],
  ["HSC Chemistry 2nd Paper", 18, "Chapter 1 · Qualitative chemistry"],
  ["HSC ICT Full Course", 76, "Chapter 4 · Number systems"],
].map(([title, progress, last]) => ({ course: byTitle(title), progress, last })).filter((e) => e.course);

export const notices = [
  { id: 1, title: "Join your course group!", body: "Every subject has a dedicated Facebook group for doubt solving. Join it from the course page.", date: "December 7, 2026", unread: true },
  { id: 2, title: "Weekly model test is live", body: "This week's HSC model test opens tonight at 8 PM. Results come out on Saturday morning.", date: "December 5, 2026", unread: true },
  { id: 3, title: "New lessons added", body: "Four new lessons were added to HSC Physics 1st Paper: Vector and scalar.", date: "December 3, 2026", unread: true },
];

// last 7 days, oldest first: minutes studied
export const week = [
  { day: "Wed", min: 35 }, { day: "Thu", min: 50 }, { day: "Fri", min: 0 }, { day: "Sat", min: 65 },
  { day: "Sun", min: 40 }, { day: "Mon", min: 55 }, { day: "Tue", min: 20 },
];

export const streak = { days: 3, goalMin: 30 };

export const prep = { subjects: 6, chapters: [4, 32], questions: [120, 1200], accuracy: 64, progress: 10 };

export const lessonsThisWeek = 14;
