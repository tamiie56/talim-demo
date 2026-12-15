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
  // "Talim in numbers" leaderboards. `photo` is optional (a Pexels photo id or a full image link, see data/photos.js); without it the initial is shown.
  topStudents: [
    { name: "Sadia I.", rank: 1, hours: 42, photo: "https://randomuser.me/api/portraits/women/44.jpg" },
    { name: "Mahmudul H.", rank: 2, photo: "https://randomuser.me/api/portraits/men/32.jpg" },
    { name: "Anika T.", rank: 3, photo: "https://randomuser.me/api/portraits/women/68.jpg" },
    { name: "Rakib H.", rank: 4, photo: "https://randomuser.me/api/portraits/men/75.jpg" },
    { name: "Tanvir A.", tag: "Top learner", photo: "https://randomuser.me/api/portraits/men/22.jpg" },
  ],
  topTutors: [
    { name: "Dr. Asif Rahman", subject: "Physics", rating: 4.9, photo: "https://randomuser.me/api/portraits/men/46.jpg" },
    { name: "Nusrat Jahan", subject: "English", rating: 5.0, photo: "https://randomuser.me/api/portraits/women/65.jpg" },
    { name: "Tanvir Ahmed", subject: "Math", rating: 4.9, photo: "https://randomuser.me/api/portraits/men/52.jpg" },
    { name: "Farhana Yasmin", subject: "ICT", rating: 4.8, photo: "https://randomuser.me/api/portraits/women/90.jpg" },
  ],
  // the small avatar stack under "Active students" (different faces from the leaderboards)
  crowd: [
    "https://randomuser.me/api/portraits/women/12.jpg",
    "https://randomuser.me/api/portraits/men/18.jpg",
    "https://randomuser.me/api/portraits/women/33.jpg",
    "https://randomuser.me/api/portraits/men/41.jpg",
  ],
  stats: "Join 2,00,000+ students from all 64 districts.",
  // credit in the footer bar; set a url to turn the name into a link
  developer: { name: "Reganto IT Solution", url: "https://regantoitsolution.com/" },
  legal: [
    { label: "Privacy Policy", to: "/privacy" },
    { label: "Terms & Condition", to: "/terms" },
  ],
};
