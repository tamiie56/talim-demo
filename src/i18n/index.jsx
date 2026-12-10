import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { bn } from "./bn.js";
import { getCategory as lookup } from "../data/categories.js";

// Bangla / English switch for the whole site.
//   const { t, num, price, dur, date, cn, cr } = useI18n();
//   t("My courses")                      -> "আমার কোর্স" in Bangla, unchanged in English
//   t("{n} courses", { n: 12 })          -> placeholders are filled in, digits follow the language
// English text is the key. A string with no Bangla entry in ./bn.js simply shows in English,
// so a missing translation never breaks a page. To add a language string: add it to bn.js.
const KEY = "talim:lang";
const DIGITS = "০১২৩৪৫৬৭৮৯";
// Latin digits -> Bangla digits (digits touching Latin letters, like 2ab or 4x, are maths and stay as they are)
const digitize = (s) => String(s).replace(/(?<![A-Za-z²])\d+(?:[.,]\d+)*(?![A-Za-z])/g, (m) => m.replace(/\d/g, (d) => DIGITS[d]));

const initial = () => {
  try { return localStorage.getItem(KEY) === "bn" ? "bn" : "en"; } catch (e) { return "en"; }
};

const Ctx = createContext(null);

export function LangProvider({ children }) {
  const [lang, setLangState] = useState(initial);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.title = lang === "bn" ? "তালিম – শিখুন, খেলুন, এগিয়ে যান" : "Talim – Learn, play, move ahead";
  }, [lang]);

  const setLang = useCallback((l) => {
    setLangState(l);
    try { localStorage.setItem(KEY, l); } catch (e) { /* storage blocked: lasts until refresh */ }
  }, []);

  const value = useMemo(() => {
    const isBn = lang === "bn";
    const locale = isBn ? "bn-BD" : "en-IN";
    const t = (s, vars) => {
      let out = isBn ? (bn[s] ?? s) : s;
      if (vars) out = out.replace(/\{(\w+)\}/g, (_, k) => (vars[k] ?? ""));
      return isBn ? digitize(out) : out;
    };
    const num = (x, decimals = 0) => new Intl.NumberFormat(locale, { minimumFractionDigits: decimals, maximumFractionDigits: decimals }).format(x);
    return {
      lang, setLang, t, num, isBn,
      digitize: (s) => (isBn ? digitize(s) : String(s)),
      price: (p) => (p === 0 ? t("Free") : `৳${num(p)}`),
      dur: (m) => t("{h}h {m}m", { h: Math.floor(m / 60), m: m % 60 }),
      datetime: (iso) => new Date(iso).toLocaleString(isBn ? "bn-BD" : "en-GB", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }),
      date: (iso) => new Date(iso).toLocaleDateString(isBn ? "bn-BD" : "en-GB", { day: "numeric", month: "short", year: "numeric" }),
      // class / category name and range, by slug (looked up lazily to avoid an import cycle)
      cn: (slug) => { const c = lookup(slug); return c ? (isBn ? c.bn : c.en) : ""; },
      cr: (slug) => { const c = lookup(slug); return c ? t(c.range) : ""; },
    };
  }, [lang, setLang]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}


export const useI18n = () => useContext(Ctx);
