import { getCategory } from "../../data/categories.js";

export const minutes = (m) => `${Math.floor(m / 60)}h ${m % 60}m`;
export const weekTotal = (c) => c.week.reduce((a, d) => a + d.min, 0);
export const activeDays = (c) => c.week.filter((d) => d.min > 0).length;
export const className = (c) => getCategory(c.classSlug)?.en || "";
export const classRange = (c) => getCategory(c.classSlug)?.range || "";
export const avgProgress = (c) => (c.enrolled.length ? Math.round(c.enrolled.reduce((a, e) => a + e.progress, 0) / c.enrolled.length) : 0);
export const fmtDate = (iso) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

// small coloured initial for a child
export function Avatar({ name, size = 44 }) {
  return <span className="pp-av" style={{ width: size, height: size, fontSize: size * 0.42 }}>{name[0]}</span>;
}

// a short sentence about how the child did this week
export function summary(c) {
  const days = activeDays(c);
  const total = weekTotal(c);
  if (c.enrolled.length === 0) return "No course yet. Buy a course to get started.";
  if (days <= 3) return `Studied only ${days} of 7 days this week.`;
  if (total >= c.goalMin * 7) return `On track: reached the daily goal on most days.`;
  return `Studied ${days} of 7 days, ${minutes(total)} in total.`;
}
