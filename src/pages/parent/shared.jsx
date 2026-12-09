export const weekTotal = (c) => c.week.reduce((a, d) => a + d.min, 0);
export const activeDays = (c) => c.week.filter((d) => d.min > 0).length;
export const avgProgress = (c) => (c.enrolled.length ? Math.round(c.enrolled.reduce((a, e) => a + e.progress, 0) / c.enrolled.length) : 0);

// small coloured initial for a child
export function Avatar({ name, size = 44 }) {
  return <span className="pp-av" style={{ width: size, height: size, fontSize: size * 0.42 }}>{name[0]}</span>;
}

// a short sentence about how the child did this week (t and dur come from useI18n)
export function summary(c, t, dur) {
  const days = activeDays(c);
  const total = weekTotal(c);
  if (c.enrolled.length === 0) return t("No course yet. Buy a course to get started.");
  if (days <= 3) return t("Studied only {n} of 7 days this week.", { n: days });
  if (total >= c.goalMin * 7) return t("On track: reached the daily goal on most days.");
  return t("Studied {n} of 7 days, {time} in total.", { n: days, time: dur(total) });
}
