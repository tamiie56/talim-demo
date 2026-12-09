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
    { value: 500, suffix: "+", label: "Video courses" },
    { value: 64, suffix: "", label: "Districts reached" },
    { value: 4.8, suffix: "/5", label: "Average rating", decimals: 1 },
  ],
  stats: "Join 2,00,000+ students from all 64 districts.",
  // credit in the footer bar; set a url to turn the name into a link
  developer: { name: "Reganto IT Solution", url: "" },
  legal: [
    { label: "Privacy Policy", to: "/privacy" },
    { label: "Terms & Condition", to: "/terms" },
    { label: "Refund Policy", to: "/refund" },
  ],
};
