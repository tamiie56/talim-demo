export const groups = [
  { id: "school", label: "School" },
  { id: "admission", label: "Admission" },
  { id: "university", label: "University" },
  { id: "job", label: "Job prep" },
  { id: "skills", label: "Skills" },
];

// To add a category: add one object here. Cards, filters and footer update automatically.
export const categories = [
  { slug: "primary", icon: "🧸", bn: "প্রাথমিক", en: "Primary", group: "school", range: "Class 1–5", desc: "Bangla, English, Math and PSC scholarship prep.", tone: "mint" },
  { slug: "junior", icon: "🔬", bn: "জুনিয়র", en: "Junior School", group: "school", range: "Class 6–8", desc: "Science, Math and junior scholarship preparation.", tone: "blue" },
  { slug: "ssc", icon: "📐", bn: "মাধ্যমিক (SSC)", en: "Secondary", group: "school", range: "Class 9–10", desc: "Full SSC syllabus with board-style model tests.", tone: "yellow" },
  { slug: "hsc", icon: "⚛️", bn: "উচ্চ মাধ্যমিক (HSC)", en: "College", group: "school", range: "Class 11–12", desc: "Science, Business and Humanities, chapter by chapter.", tone: "coral" },
  { slug: "madrasa", icon: "🕌", bn: "মাদ্রাসা", en: "Madrasa", group: "school", range: "Dakhil · Alim", desc: "Arabic, Hadith, Fiqh and general subjects.", tone: "purple" },
  { slug: "technical", icon: "⚙️", bn: "কারিগরি / ডিপ্লোমা", en: "Technical & Diploma", group: "school", range: "Polytechnic", desc: "Diploma in Engineering and vocational subjects.", tone: "mint" },
  { slug: "admission-medical", icon: "🩺", bn: "মেডিকেল ভর্তি", en: "Medical Admission", group: "admission", range: "MBBS · BDS", desc: "Biology, Chemistry, Physics and mock tests.", tone: "coral" },
  { slug: "admission-engineering", icon: "🏗️", bn: "ইঞ্জিনিয়ারিং ভর্তি", en: "Engineering Admission", group: "admission", range: "BUET · CKRUET", desc: "Math and Physics problem solving at admission level.", tone: "blue" },
  { slug: "admission-university", icon: "🎓", bn: "বিশ্ববিদ্যালয় ভর্তি", en: "University Admission", group: "admission", range: "DU · GST · JU", desc: "Unit-wise prep for public university admission.", tone: "yellow" },
  { slug: "university", icon: "📚", bn: "অনার্স / ডিগ্রি", en: "University", group: "university", range: "Honours · BSc · BBA", desc: "Semester-wise courses for university students.", tone: "purple" },
  { slug: "bcs", icon: "🏛️", bn: "বিসিএস", en: "BCS", group: "job", range: "Preliminary · Written", desc: "Bangla, English, Math, GK and mental ability.", tone: "blue" },
  { slug: "bank", icon: "🏦", bn: "ব্যাংক জব", en: "Bank Jobs", group: "job", range: "Officer · Cash", desc: "Math, English and bank exam model tests.", tone: "yellow" },
  { slug: "govt-job", icon: "👩‍🏫", bn: "সরকারি চাকরি", en: "Govt Jobs & Teaching", group: "job", range: "Primary · NTRC", desc: "Primary teacher recruitment, NTRC and other govt exams.", tone: "mint" },
  { slug: "ielts", icon: "✈️", bn: "IELTS ও বিদেশে পড়াশোনা", en: "IELTS & Study Abroad", group: "skills", range: "IELTS · GRE", desc: "Language tests and application guidance.", tone: "coral" },
  { slug: "english", icon: "🗣️", bn: "স্পোকেন ইংলিশ", en: "Spoken English", group: "skills", range: "Beginner–Advanced", desc: "Speak with confidence in daily life and at work.", tone: "purple" },
  { slug: "skills", icon: "💻", bn: "আইটি ও ফ্রিল্যান্সিং", en: "IT & Freelancing", group: "skills", range: "Web · Design · Kids", desc: "Coding, design and freelancing skills.", tone: "blue" },
];

export const getCategory = (slug) => categories.find((c) => c.slug === slug);
