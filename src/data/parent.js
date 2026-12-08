import { courses } from "./courses.js";
import { demoStudent, enrolled as tamimCourses, week as tamimWeek, streak as tamimStreak, prep as tamimPrep } from "./student.js";

// Demo data for the parent panel. Replace with real API data once the backend exists.
export const demoParent = { name: "Reganto Hossain", phone: "01700-000000" };

const byTitle = (t) => courses.find((c) => c.title === t);
const toCourses = (rows) => rows.map(([title, progress, last]) => ({ course: byTitle(title), progress, last })).filter((e) => e.course);

// children already linked to this parent account (the first one is the demo student)
export const baseChildren = [
  {
    id: "c1",
    name: demoStudent.name,
    classSlug: demoStudent.classSlug,
    school: "Dhaka College",
    lastActive: "Today, 9:40 PM",
    enrolled: tamimCourses,
    week: tamimWeek,
    streak: tamimStreak,
    prep: tamimPrep,
    goalMin: 30,
    subjects: [
      { name: "Physics", score: 72 }, { name: "Chemistry", score: 58 }, { name: "Higher Math", score: 61 }, { name: "ICT", score: 84 },
    ],
    tests: [
      { name: "Weekly model test 12", date: "Dec 6", score: 34, total: 50 },
      { name: "Physics Ch. 2 quiz", date: "Dec 2", score: 18, total: 25 },
      { name: "ICT Ch. 3 quiz", date: "Nov 28", score: 22, total: 25 },
      { name: "Chemistry Ch. 1 quiz", date: "Nov 24", score: 12, total: 25 },
    ],
  },
  {
    id: "c2",
    name: "Nusrat Reganto",
    classSlug: "ssc",
    school: "Motijheel Govt. Girls' High School",
    lastActive: "Yesterday, 7:15 PM",
    enrolled: toCourses([["SSC General Math Mastery", 55, "Chapter 5 · Algebraic expressions"], ["SSC ICT Quick Course", 30, "Chapter 2 · Communication"]]),
    week: [
      { day: "Wed", min: 25 }, { day: "Thu", min: 0 }, { day: "Fri", min: 0 }, { day: "Sat", min: 45 },
      { day: "Sun", min: 30 }, { day: "Mon", min: 0 }, { day: "Tue", min: 35 },
    ],
    streak: { days: 1, goalMin: 30 },
    prep: { subjects: 5, chapters: [9, 28], questions: [210, 900], accuracy: 71, progress: 23 },
    goalMin: 30,
    subjects: [{ name: "Math", score: 76 }, { name: "ICT", score: 80 }, { name: "Physics", score: 55 }],
    tests: [
      { name: "Weekly model test 12", date: "Dec 6", score: 38, total: 50 },
      { name: "Math Ch. 4 quiz", date: "Dec 1", score: 19, total: 25 },
      { name: "ICT Ch. 1 quiz", date: "Nov 26", score: 21, total: 25 },
    ],
  },
];

export const parentNotices = [
  { id: 1, title: "Weekly progress report is ready", body: "Your children's reports for the week of Dec 1 – Dec 7 are ready to view.", date: "December 8, 2026", unread: true },
  { id: 2, title: "Nusrat missed 3 study days", body: "Nusrat did not study on Thursday, Friday and Monday. You can adjust her daily goal from her report.", date: "December 8, 2026", unread: true },
  { id: 3, title: "Weekly model test results", body: "Results of the weekly model test were published on Saturday morning.", date: "December 6, 2026", unread: false },
];
