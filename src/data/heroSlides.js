// Hero words. Add/remove objects here and the headline, tabs and CTA update automatically.
//   word  - the big rolling word after "Get ready for"
//   tab   - short label under the search box
//   photo - Pexels id that fills the letters of the word
export const heroSlides = [
  { tab: "Every exam", word: "every exam.", photo: 4778621,
    sub: "Video lessons, live doubt-solving and daily practice for Class 1 to university, in Bangla and English.",
    cta: { label: "Start learning free", to: "/courses" } },
  { tab: "BCS", word: "BCS.", photo: 3471028,
    sub: "Preliminary, written and viva preparation with model tests and weekly reviews.",
    cta: { label: "Explore BCS courses", to: "/courses?category=bcs" } },
  { tab: "Admission", word: "admission.", photo: 7972537,
    sub: "Unit-wise admission prep for Dhaka University, GST, BUET and Medical.",
    cta: { label: "See admission courses", to: "/courses?group=admission" } },
  { tab: "IELTS", word: "IELTS.", photo: 7973203,
    sub: "Practise all four skills with full mock tests and clear feedback.",
    cta: { label: "Join an IELTS course", to: "/courses?category=ielts" } },
];

// The moving photo wall: three columns of category slugs (names, ranges and photos come from categories.js / photos.js).
export const heroWall = [
  ["bcs", "ssc", "admission-medical", "english", "primary"],
  ["ielts", "hsc", "admission-university", "bank", "skills"],
  ["admission-engineering", "university", "junior", "govt-job", "madrasa"],
];
