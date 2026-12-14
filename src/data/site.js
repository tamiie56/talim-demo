export const site = {
  name: "Talim",
  tagline: "Learn, play, move ahead",
  nav: [
    { label: "Home", to: "/" },
    { label: "All courses", to: "/courses" },
    { label: "BCS & Jobs", to: "/courses?group=job" },
    { label: "Admission", to: "/courses?group=admission" },
  ],
  marquee: ["BCS", "SSC", "HSC", "Medical", "BUET", "Dhaka University", "GST", "IELTS", "Bank Jobs", "Primary Scholarship", "NTRC", "Spoken English"],
  numbers: [
    { value: 200000, suffix: "+", label: "Active students" },
    { value: 500, suffix: "+", label: "Video courses", icon: "play" },
    { value: 64, suffix: "", label: "Districts reached", icon: "pin" },
    { value: 4.8, suffix: "/5", label: "Average rating", decimals: 1, icon: "star" },
  ],
  // "Talim in numbers" leaderboards. `photo` is optional (a Pexels photo id, see data/photos.js); without it the initial is shown.
  topStudents: [
    { name: "Sadia I.", rank: 1, hours: 42 },
    { name: "Mahmudul H.", rank: 2 },
    { name: "Anika T.", rank: 3 },
    { name: "Rakib H.", rank: 4 },
    { name: "Tanvir A.", tag: "Top learner" },
  ],
  topTutors: [
    { name: "Dr. Asif Rahman", subject: "Physics", rating: 4.9 },
    { name: "Nusrat Jahan", subject: "English", rating: 5.0 },
    { name: "Tanvir Ahmed", subject: "Math", rating: 4.9 },
    { name: "Farhana Yasmin", subject: "ICT", rating: 4.8 },
  ],
  stats: "Join 2,00,000+ students from all 64 districts.",
  // credit in the footer bar; set a url to turn the name into a link
  developer: { name: "Reganto IT Solution", url: "https://regantoitsolution.com/" },
  legal: [
    { label: "Privacy Policy", to: "/privacy" },
    { label: "Terms & Condition", to: "/terms" },
  ],
};
