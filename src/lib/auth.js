import { api } from "./api.js";
import { startSession } from "./session.js";

// Sign-up and login for real student and parent accounts. The server (server/api.js) checks everything again;
// the checks here only give quick feedback. Passwords are hashed on the server and never stored in the browser.
const BN_DIGITS = "০১২৩৪৫৬৭৮৯";
const latin = (s) => String(s || "").replace(/[০-৯]/g, (d) => BN_DIGITS.indexOf(d));

// email or Bangladeshi mobile number -> { type, value }, or null when it is neither
export function parseIdent(raw) {
  const v = latin(raw).trim();
  if (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) return { type: "email", value: v.toLowerCase() };
  const m = v.replace(/[\s-]/g, "").match(/^(?:\+?88)?(01[3-9]\d{8})$/);
  if (m) return { type: "phone", value: m[1] };
  return null;
}

export async function signUp({ role, name, ident, password, classSlug, school, subject, stream }) {
  if (role !== "student" && role !== "parent" && role !== "teacher") return { error: "Choose student, parent or teacher." };
  if (String(name || "").trim().length < 2) return { error: "Enter your full name." };
  if (!parseIdent(ident)) return { error: "Enter a valid email or Bangladeshi mobile number." };
  if (String(password || "").length < 6) return { error: "Password must be at least 6 characters." };
  if (role === "teacher" && String(subject || "").trim().length < 2) return { error: "Enter the subject you teach." };
  const res = await api("/signup", { body: { role, name, ident, password, classSlug, school, subject, stream } });
  if (res.error) return { error: res.error };
  startSession(res.user);
  return { user: res.user };
}

export async function logIn({ ident, password, role }) {
  if (!parseIdent(ident) || !password) return { error: "Wrong email/phone or password." };
  const res = await api("/login", { body: { ident, password, role } });
  if (res.error) return { error: res.error };
  startSession(res.user);
  return { user: res.user };
}
