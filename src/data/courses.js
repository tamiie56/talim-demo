// [category, title, teacher, price(৳, 0=free), oldPrice, lessons, hours, students, rating]
const rows = [
  ["primary", "Class 5 Bangla, English & Math (PSC Prep)", "Nasrin Akter", 800, 1200, 60, 40, 5400, 4.7],
  ["primary", "Class 1–3 Fun Basics", "Shirin Sultana", 0, 0, 40, 18, 9800, 4.8],
  ["junior", "Class 8 Science Complete Course", "Mahbub Alam", 1200, 1800, 72, 48, 6100, 4.6],
  ["junior", "Class 6–7 Math Foundations", "Tania Rahman", 900, 1400, 55, 36, 4300, 4.5],
  ["ssc", "SSC Physics (Class 9–10)", "Rafiq Ahmed", 1500, 2200, 80, 56, 12000, 4.8],
  ["ssc", "SSC General Math Mastery", "Kamal Hossain", 1400, 2000, 76, 52, 10400, 4.7],
  ["ssc", "SSC ICT Quick Course", "Sabbir Khan", 0, 0, 30, 14, 15200, 4.6],
  ["hsc", "HSC Physics 1st Paper", "Rafiq Ahmed", 2000, 3000, 90, 70, 18500, 4.9],
  ["hsc", "HSC Chemistry 2nd Paper", "Farzana Islam", 1800, 2700, 84, 64, 14200, 4.8],
  ["hsc", "HSC Higher Math 1st Paper", "Kamal Hossain", 2000, 3000, 88, 68, 13300, 4.7],
  ["hsc", "HSC ICT Full Course", "Sabbir Khan", 0, 0, 36, 18, 21000, 4.6],
  ["madrasa", "Dakhil Arabic & Islamic Studies", "Md. Abdullah", 900, 1300, 50, 34, 2700, 4.6],
  ["madrasa", "Alim Hadith & Fiqh", "Md. Abdullah", 1100, 1600, 58, 40, 2100, 4.7],
  ["technical", "Diploma in Engineering: Basic Electricity", "Eng. Rashed Karim", 1300, 1900, 64, 44, 3200, 4.5],
  ["admission-medical", "Medical Admission Crash Course", "Dr. Samira Haque", 4500, 6500, 140, 120, 8900, 4.9],
  ["admission-engineering", "BUET Admission: Math & Physics", "Eng. Tanvir Hasan", 4000, 6000, 120, 100, 5600, 4.8],
  ["admission-university", "DU Admission (Ka Unit)", "Nusrat Jahan", 3000, 4500, 110, 90, 7400, 4.7],
  ["admission-university", "GST Admission Complete Prep", "Imran Chowdhury", 3200, 4800, 120, 96, 6800, 4.7],
  ["university", "CSE: Data Structures & Algorithms", "Dr. Zahid Hasan", 2500, 3500, 70, 55, 3900, 4.8],
  ["university", "Honours 1st Year Accounting", "Mizanur Rahman", 1600, 2400, 48, 32, 2800, 4.5],
  ["university", "BBA Marketing Fundamentals", "Lamia Chowdhury", 1800, 2600, 44, 30, 2400, 4.6],
  ["bcs", "BCS Preliminary Complete Course", "Mohammad Rahim", 3500, 5000, 150, 130, 16800, 4.9],
  ["bcs", "BCS Written: Bangla & English", "Salma Begum", 2800, 4000, 90, 75, 7200, 4.7],
  ["bcs", "BCS Mental Ability & Math", "Kamal Hossain", 2200, 3200, 70, 50, 8100, 4.6],
  ["bank", "Bank Job: Math & English Package", "Arif Billah", 2400, 3400, 100, 80, 5300, 4.6],
  ["govt-job", "Primary Teacher Recruitment Prep", "Shirin Sultana", 1800, 2600, 80, 60, 9200, 4.7],
  ["govt-job", "NTRC Teacher Registration Prep", "Mohammad Rahim", 2000, 3000, 90, 66, 6400, 4.6],
  ["ielts", "IELTS Academic: Target 7+", "Ayesha Siddika", 5000, 7000, 60, 48, 3100, 4.8],
  ["ielts", "GRE Quant Basics", "Dr. Zahid Hasan", 3500, 5000, 45, 36, 1200, 4.6],
  ["english", "Spoken English from Zero", "Ayesha Siddika", 1500, 2200, 50, 30, 19500, 4.8],
  ["skills", "Web Development with React", "Eng. Tanvir Hasan", 3500, 5000, 110, 90, 6700, 4.8],
  ["skills", "Freelancing with Graphic Design", "Rubel Mia", 2500, 3600, 70, 52, 8800, 4.7],
  ["skills", "Kids Coding with Scratch", "Lamia Chowdhury", 1000, 1500, 28, 14, 3600, 4.7],
];

export const courses = rows.map(([category, title, teacher, price, oldPrice, lessons, hours, students, rating], i) => ({
  id: String(i + 1), category, title, teacher, price, oldPrice, lessons, hours, students, rating,
}));

export const formatPrice = (p) => (p === 0 ? "Free" : `৳${p.toLocaleString("en-IN")}`);
