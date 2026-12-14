// Student panel themes. The panel looks different for every class and, in Class 9-10 and 11-12, for every group.
//   Class 1-5   : "cartoon"  soft, bouncy, sticker-style, mascot            (little kids like colour, animals, stickers)
//   Class 6-8   : "arcade"   game-card look, levels and XP                  (this age likes games, gadgets, football)
//   Class 9-10  : "teen"     modern app look, one colour per group          (Science / Commerce / Arts)
//   Class 11-12 : "focus"    calm, crisp, exam-season look, per group       (Science / Commerce / Arts)
//   everything else: "pro"   one identity per course (Medical, BCS, Bank, IELTS ...)
// To change a theme edit one entry below. The look of each family is in src/student-themes.css.
//   brand = main colour (tints are worked out from it), hero = welcome banner colour, accent = highlight on the banner,
//   pattern = banner pattern (see data-pat in the css), emoji = mascot, font = optional heading font (Google Fonts name)

export const STREAMS = [
  { id: "science", label: "Science" },
  { id: "commerce", label: "Commerce" },
  { id: "arts", label: "Arts" },
];
export const hasStreams = (slug) => slug === "ssc" || slug === "hsc";
// where the group is kept: demo accounts keep `stream`, real accounts keep it inside `prefs`
export const streamOf = (u) => {
  const s = u?.stream || u?.prefs?.stream;
  return STREAMS.some((x) => x.id === s) ? s : "";
};

const FONT = (family, wght) => `https://fonts.googleapis.com/css2?family=${family}:wght@${wght}&display=swap`;
const FONTS = {
  "Baloo Da 2": FONT("Baloo+Da+2", "500;600;700;800"), // also has Bangla letters
  Rubik: FONT("Rubik", "500;600;700;800"),
  Outfit: FONT("Outfit", "500;600;700;800"),
  Manrope: FONT("Manrope", "500;600;700;800"),
  Fraunces: "https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,600;9..144,700&display=swap",
};

const THEMES = {
  // ---- Class 1-5
  primary: { family: "cartoon", brand: "#3d6bf5", hero: "#3d6bf5", accent: "#ffd43b", pattern: "sparkle", emoji: "🦁", font: "Baloo Da 2", hello: "Hello, superstar!" },

  // ---- Class 6-8
  junior: { family: "arcade", brand: "#6d4aff", hero: "#17143d", accent: "#c6ff3d", pattern: "pixel", emoji: "🚀", font: "Rubik", hello: "Ready for today's quest?" },

  // ---- Class 9-10
  ssc: { family: "teen", brand: "#7b68c2", hero: "#2a2347", accent: "#c9bdf0", pattern: "dots", emoji: "📘", font: "Outfit" },
  "ssc:science": { family: "teen", brand: "#0e9aa7", hero: "#0b3b43", accent: "#7ee8f0", pattern: "grid", emoji: "🔬", font: "Outfit" },
  "ssc:commerce": { family: "teen", brand: "#1f9d6b", hero: "#0f3d2e", accent: "#f2c14e", pattern: "bars", emoji: "📈", font: "Outfit" },
  "ssc:arts": { family: "teen", brand: "#a8428f", hero: "#3b1740", accent: "#ffb866", pattern: "wave", emoji: "🎨", font: "Outfit" },

  // ---- Class 11-12
  hsc: { family: "focus", brand: "#7b68c2", hero: "#211c3a", accent: "#c9bdf0", pattern: "lines", emoji: "📗", font: "Manrope" },
  "hsc:science": { family: "focus", brand: "#4c4fd0", hero: "#13154a", accent: "#9fb4ff", pattern: "grid", emoji: "⚛️", font: "Manrope" },
  "hsc:commerce": { family: "focus", brand: "#9a6200", hero: "#1f1a10", accent: "#f2b134", pattern: "bars", emoji: "💹", font: "Manrope" },
  "hsc:arts": { family: "focus", brand: "#8b3a3a", hero: "#2b1a1a", accent: "#e8b86b", pattern: "lines", emoji: "📜", font: "Fraunces" },

  // ---- one identity per course / department
  madrasa: { family: "pro", brand: "#157347", hero: "#0e3b27", accent: "#e2c15a", pattern: "star", emoji: "🕌" },
  technical: { family: "pro", brand: "#343a40", hero: "#25282d", accent: "#fcc419", pattern: "grid", emoji: "⚙️" },
  "admission-medical": { family: "pro", brand: "#d6336c", hero: "#3a1220", accent: "#ffa8c4", pattern: "cross", emoji: "🩺" },
  "admission-engineering": { family: "pro", brand: "#1c7ed6", hero: "#0b1f3a", accent: "#74c0fc", pattern: "grid", emoji: "🏗️" },
  "admission-university": { family: "pro", brand: "#7048e8", hero: "#1b1646", accent: "#ffcf4a", pattern: "dots", emoji: "🎓" },
  university: { family: "pro", brand: "#34506e", hero: "#1a2433", accent: "#a5c0e0", pattern: "lines", emoji: "📚", font: "Fraunces" },
  bcs: { family: "pro", brand: "#b4232a", hero: "#0b3d2e", accent: "#ff9aa0", pattern: "lines", emoji: "🏛️" },
  bank: { family: "pro", brand: "#0b5d7a", hero: "#06303f", accent: "#e0b341", pattern: "bars", emoji: "🏦" },
  "govt-job": { family: "pro", brand: "#5c7c2a", hero: "#25330f", accent: "#d9e8a0", pattern: "dots", emoji: "👩‍🏫" },
  ielts: { family: "pro", brand: "#1d3f8f", hero: "#0c1f4d", accent: "#ff8787", pattern: "wave", emoji: "✈️" },
  english: { family: "pro", brand: "#f76707", hero: "#3d1a05", accent: "#ffd8a8", pattern: "wave", emoji: "🗣️" },
  skills: { family: "pro", brand: "#0ca678", hero: "#0f1720", accent: "#63e6be", pattern: "code", emoji: "💻" },
};

const FALLBACK = { family: "pro", brand: "#7b68c2", hero: "#17181c", accent: "#c9bdf0", pattern: "dots", emoji: "🎓" };
const stack = (name) => `"${name}", "Noto Sans Bengali", "Hind Siliguri", system-ui, sans-serif`;

// theme for a student { classSlug, stream?, prefs? }
export function themeFor(user) {
  const slug = user?.classSlug;
  const stream = hasStreams(slug) ? streamOf(user) : "";
  const id = stream && THEMES[`${slug}:${stream}`] ? `${slug}:${stream}` : THEMES[slug] ? slug : "default";
  const t = THEMES[id] || FALLBACK;
  return {
    ...t,
    id,
    fontHref: t.font ? FONTS[t.font] : undefined,
    vars: { "--brand": t.brand, "--sp-hero": t.hero, "--sp-accent": t.accent, "--font-display": t.font ? stack(t.font) : undefined },
  };
}
