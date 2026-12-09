import { getDb, mutate, uid } from "./db.js";
import { startSession } from "./session.js";

// Sign-up and login for real student and parent accounts.
// Passwords are salted and hashed (PBKDF2) before they are stored, but this is still a browser-only demo store:
// a real server must do this work before the site goes live. Replace signUp / logIn with API calls then.
const CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no 0/O/1/I so the ID is easy to read out
const BN_DIGITS = "০১২৩৪৫৬৭৮৯";
const latin = (s) => String(s || "").replace(/[০-৯]/g, (d) => BN_DIGITS.indexOf(d));

// email or Bangladeshi mobile number -> { type, value } (value is what we store and compare)
export function parseIdent(raw) {
  const v = latin(raw).trim();
  if (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) return { type: "email", value: v.toLowerCase() };
  const m = v.replace(/[\s-]/g, "").match(/^(?:\+?88)?(01[3-9]\d{8})$/);
  if (m) return { type: "phone", value: m[1] };
  return null;
}

const toHex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
async function hashPw(password, salt) {
  const enc = new TextEncoder();
  if (globalThis.crypto?.subtle) {
    const key = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveBits"]);
    const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", salt: enc.encode(salt), iterations: 100000, hash: "SHA-256" }, key, 256);
    return toHex(bits);
  }
  // page opened over plain http (crypto.subtle needs https or localhost): weaker fallback so the demo still works
  let h = 5381;
  for (const ch of `${salt}:${password}`) h = ((h * 33) ^ ch.charCodeAt(0)) >>> 0;
  return `f${h.toString(16)}`;
}

const newCode = (users) => {
  for (;;) {
    let c = "";
    for (let i = 0; i < 6; i++) c += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
    c = `TL-${c}`;
    if (!users.some((u) => u.code === c)) return c;
  }
};

export async function signUp({ role, name, ident, password, classSlug, school }) {
  if (role !== "student" && role !== "parent") return { error: "Choose student or parent." };
  const fullName = String(name || "").trim().replace(/\s+/g, " ");
  if (fullName.length < 2) return { error: "Enter your full name." };
  const id = parseIdent(ident);
  if (!id) return { error: "Enter a valid email or Bangladeshi mobile number." };
  if (String(password || "").length < 6) return { error: "Password must be at least 6 characters." };
  if (getDb().users.some((u) => u.ident === id.value)) return { error: "An account with this email or phone already exists. Try logging in." };

  const salt = uid("s");
  const hash = await hashPw(password, salt);
  let created = null;
  mutate((db) => {
    if (db.users.some((u) => u.ident === id.value)) return db; // taken while we were hashing (another tab)
    created = {
      id: uid("u"), role, name: fullName, ident: id.value, identType: id.type, salt, hash,
      phone: id.type === "phone" ? id.value : "", createdAt: new Date().toISOString(), lastActiveAt: new Date().toISOString(),
      ...(role === "student" ? { classSlug: classSlug || "ssc", school: String(school || "").trim(), code: newCode(db.users) } : {}),
    };
    return { ...db, users: [...db.users, created] };
  });
  if (!created) return { error: "An account with this email or phone already exists. Try logging in." };
  startSession(created);
  return { user: created };
}

export async function logIn({ ident, password, role }) {
  const wrong = { error: "Wrong email/phone or password." };
  const id = parseIdent(ident);
  if (!id || !password) return wrong;
  const user = getDb().users.find((u) => u.ident === id.value);
  if (!user) return wrong;
  if ((await hashPw(password, user.salt)) !== user.hash) return wrong;
  if (role && user.role !== role) return { error: user.role === "parent" ? "This is a parent account. Choose Parent above and try again." : "This is a student account. Choose Student above and try again." };
  mutate((db) => ({ ...db, users: db.users.map((u) => (u.id === user.id ? { ...u, lastActiveAt: new Date().toISOString() } : u)) }));
  startSession(user);
  return { user };
}
