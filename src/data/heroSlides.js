// Hero slides. Add/remove objects here and the hero updates automatically.
// `sheet` drives the answer sheet shown on the right:
//   roll   - 4 digits filled in the roll number block
//   picks  - the option index (0-3) marked for each of the 8 questions
//   opts   - labels printed on the bubbles
//   score  - text on the checked stamp
export const heroSlides = [
  { lines: ["Every class.", "Every exam.", "One place to learn."],
    sub: "Video lessons, live doubt-solving and daily practice for Class 1 to university, in Bangla and English.",
    cta: { label: "Start learning free", to: "/courses" },
    sheet: { title: "Weekly model test", meta: "Class 1 to University", roll: [2, 0, 4, 7], picks: [1, 3, 0, 2, 2, 1, 3, 0], opts: ["ক", "খ", "গ", "ঘ"], score: "7/8" } },
  { lines: ["Crack BCS", "with a clear plan."],
    sub: "Preliminary, written and viva preparation with model tests and weekly reviews.",
    cta: { label: "Explore BCS courses", to: "/courses?category=bcs" },
    sheet: { title: "BCS Preliminary", meta: "Model test 14", roll: [4, 6, 1, 9], picks: [2, 0, 3, 1, 1, 3, 0, 2], opts: ["ক", "খ", "গ", "ঘ"], score: "8/8" } },
  { lines: ["Get into the", "university you want."],
    sub: "Unit-wise admission prep for Dhaka University, GST, BUET and Medical.",
    cta: { label: "See admission courses", to: "/courses?group=admission" },
    sheet: { title: "Admission test", meta: "Dhaka University, GST, BUET", roll: [7, 3, 8, 5], picks: [0, 2, 1, 3, 0, 2, 3, 1], opts: ["ক", "খ", "গ", "ঘ"], score: "6/8" } },
  { lines: ["Study abroad?", "Start with IELTS."],
    sub: "Practise all four skills with full mock tests and clear feedback.",
    cta: { label: "Join an IELTS course", to: "/courses?category=ielts" },
    sheet: { title: "IELTS Reading", meta: "Mock test 6", roll: [1, 1, 6, 2], picks: [3, 1, 2, 0, 3, 1, 0, 2], opts: ["A", "B", "C", "D"], score: "7/8" } },
];
