// English text is the key. lang-xx.js holds { English: translation }. Anything missing falls back to English.
export const LANGS = { en: "English", es: "Español", pt: "Português", tl: "Tagalog" };
export let lang = "en";
let dict = {};
export const missing = new Set();
const KEY = "bioinformatics-lesson-lang";
export const savedLang = () => { try { const l = localStorage.getItem(KEY); return LANGS[l] ? l : "en"; } catch { return "en"; } };
export async function setLang(next) {
  dict = next === "en" ? {} : (await import(`./lang-${next}.js`)).default;
  lang = next;
  document.documentElement.lang = next;
  try { localStorage.setItem(KEY, next); } catch {}
}
export function t(text, values = {}) {
  if (lang !== "en" && dict[text] === undefined) missing.add(text);
  return (dict[text] ?? text).replace(/\{(\w+)\}/g, (all, k) => values[k] ?? all);
}
export const tn = (n, one, many, values) => t(n === 1 ? one : many, { n, ...values });

// Fixed text in index.html: each block is translated whole, tags included.
const blocks = [];
export function translatePage() {
  if (!blocks.length) for (const el of document.querySelectorAll("main h1,main h2,main h3,main p,main .eq,main .chain b,main .chain span,main #reset,footer p")) if (el.innerHTML.trim() && !el.closest(".lab,#pin,#ui-align,.quiz,.iso") && !el.id.match(/score/) && !el.querySelector("button")) blocks.push([el, el.innerHTML.trim()]);
  for (const [el, text] of blocks) el.innerHTML = t(text);
}
