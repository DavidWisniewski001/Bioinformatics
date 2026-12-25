import { ISO_CSS } from "./iso-kit.js";
import { LABS as ALGORITHMS } from "./labs.js";
import { PYLABS } from "./pylabs.js";
import { PLANTLABS } from "./plantlabs.js";
import { GRAPHLABS } from "./graphlabs.js";
import { QUIZ } from "./quiz.js";
import { LANGS, savedLang, setLang, lang, t, translatePage } from "./i18n.js";

const LABS = { ...ALGORITHMS, ...PYLABS, ...PLANTLABS, ...GRAPHLABS };

// The machines take their colours from the section they stand in.
document.head.append(Object.assign(document.createElement("style"), { textContent: ISO_CSS + `
.iso,.iso[data-theme]{--anatomy-paper:var(--bg);--m:light-dark(#fff,#fff);--k:light-dark(#4b2f6b,#000);
--anatomy-top:light-dark(color-mix(in oklab,var(--bg) 18%,#fff),color-mix(in oklab,var(--bg) 78%,#fff));
--anatomy-shade-3:light-dark(color-mix(in oklab,var(--bg) 45%,#fff),color-mix(in oklab,var(--bg) 88%,#fff));
--anatomy-shade-2:light-dark(color-mix(in oklab,var(--bg) 62%,#f4eefa),color-mix(in oklab,var(--bg) 94%,#fff));
--anatomy-shade-1:light-dark(color-mix(in oklab,color-mix(in oklab,var(--bg) 60%,#fff),#4b2f6b 13%),color-mix(in oklab,var(--bg) 94%,#000));
--anatomy-shade-0:light-dark(color-mix(in oklab,color-mix(in oklab,var(--bg) 60%,#fff),#4b2f6b 23%),color-mix(in oklab,var(--bg) 82%,#000));
--anatomy-face:var(--anatomy-top);--anatomy-hi:var(--ink);--anatomy-mid:color-mix(in oklab,var(--ink) 62%,var(--bg));--anatomy-lo:color-mix(in oklab,var(--ink) 40%,var(--bg));--anatomy-faint:color-mix(in oklab,var(--ink) 20%,var(--bg));
--anatomy-lit:var(--ink);--lit:light-dark(#d81b60,#ff7fa8);--anatomy-lit-top:var(--lit);--anatomy-lit-shade:color-mix(in oklab,var(--lit),#26123f 32%);--anatomy-dot:var(--ink);--anatomy-halo:#26123f;--anatomy-halo-opacity:.34;--anatomy-weight:.8px}
.violet .iso{--anatomy-top:#cdb8f0;--anatomy-shade-3:#b49bdf;--anatomy-shade-2:#a088cf;--anatomy-shade-1:#8169b3;--anatomy-shade-0:#674f98;--anatomy-hi:#1d0a3f;--anatomy-mid:#35195f;--anatomy-lo:#54388a;--anatomy-faint:#7d63b0;--anatomy-lit:#1d0a3f;--lit:#ff8fb0;--anatomy-lit-shade:#d95f88;--anatomy-dot:#1d0a3f;--anatomy-halo:#0c0320;--anatomy-halo-opacity:.6;--A:#0b6a30;--C:#1746b0;--G:#7d4600;--T:#b01414}
.violet .iso .window{fill:#fff}
.pin{cursor:pointer}.pin.sel>.iso-solid>.iso-top,.pin.sel>.iso-solid[data-lit]>.iso-top{fill:var(--ink)}.pin.feed>.iso-solid:last-child>.iso-top{fill:var(--G)}
.cord{fill:none;stroke:var(--lit);stroke-width:4;stroke-linecap:round}.ball circle{fill:var(--ink)}.ball .shine{fill:#fff;opacity:.5}
.base{font-family:"JetBrains Mono",Consolas,monospace;font-weight:700}.key{cursor:pointer}.hole{fill:light-dark(#5c4570,#14060d)}.band{fill:light-dark(#d81b60,#ff7fa8)}.band.ladder{fill:light-dark(#4a1d8c,#d9c2ff)}.dye{fill:#2f7bd9;opacity:.35}.buffer{fill:light-dark(#dfeaf8,#3b2a4a)}.wire{stroke-width:2.4!important}.wire.pos{stroke:#d81b60!important}.wire.neg{stroke:#26123f!important}.neg .iso-solid[data-lit]>.iso-top{fill:#3a2a50}.neg .iso-solid[data-lit]>.iso-shade{fill:#26123f}.window{fill:light-dark(#fff,#1a0c14)}
.beam{fill:light-dark(#ffd84d,#ffe27a);fill-opacity:.26;stroke:none;pointer-events:none}.pane{fill:light-dark(#ffe58a,#c79a1e)}.violet .pane{fill:#ffe58a}.shut{fill:light-dark(#7d6b98,#160d24)}.clash{stroke:var(--lit);stroke-width:5;stroke-linecap:round;fill:none}.spot{cursor:pointer}.odd{fill:light-dark(#ffd1df,#7a1f3f);stroke:var(--lit);stroke-width:1.2}.violet .odd{fill:#ffe0ea}.strands .fwd>.iso-solid>.iso-top{fill:light-dark(#bfe8cb,#2c6b42)}.strands .rev>.iso-solid>.iso-top{fill:light-dark(#bcd3ff,#2f4f94)}
.tooth.bad>.iso-solid>.iso-shade{fill:var(--ink)}` }));

const NAMES = { align: "Alignment", fold: "RNA folding", assembly: "Assembly line", hmm: "Hidden states", shift: "Shifts", seeds: "Seeds", genetree: "Gene trees", clusters: "Gene clusters", nearmiss: "Near clusters", tiling: "Tiling", primers: "Primers", motif: "Hidden words", chip: "DNA chips", impute: "Missing values", meta: "Meta-analysis", phase: "Haplotypes", risk: "Risk pairs", carbon: "Molecule shape", molsearch: "Molecule search", partners: "Partners", slice: "Slices", sets: "Sets", codons: "Codons", charge: "Charge", window: "Windows", regex: "Patterns", digest: "Gel", melt: "Melting", index: "Index", place: "Read placing", pileup: "Read pile", skim: "Skim genotypes", kmers: "Repeats", jump: "Jumping genes", splice: "Spliced reads", express: "Expression", terms: "Ontology" };
const KEY = "bioinformatics-lesson-1";
let answers = {};
try { answers = JSON.parse(localStorage.getItem(KEY)) || {}; } catch {}
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(answers)); } catch {} };
const nav = document.getElementById("nav"), total = Object.values(QUIZ).flat().length;
nav.innerHTML = Object.entries(NAMES).map(([id, n]) => `<a href="#${id}">${n}</a>`).join("");
const pick = document.getElementById("lang");
pick.innerHTML = Object.entries(LANGS).map(([id, n]) => `<option value="${id}">${n}</option>`).join("");

function questions(id) {
  const box = document.querySelector(`#${id} .quiz`);
  box.innerHTML = QUIZ[id].map(([q, options, right, why], n) => {
    const a = answers[`${id}${n}`], done = a !== undefined;
    return `<div><p>${t(q)}</p><div class="opts">${options.map((o, i) => `<button type="button" data-q="${n}" data-o="${i}" class="${done && i === a ? (i === right ? "yes" : "no") : ""}">${t(o)}</button>`).join("")}</div>${done ? `<p class="why" role="status"><b class="${a === right ? "good" : "miss"}">${a === right ? t("Right.") : t("Not quite.")}</b> ${a === right ? t(why) : t("Try another answer.")}</p>` : ""}</div>`;
  }).join("");
  box.querySelectorAll("button").forEach((b) => (b.onclick = () => { answers[`${id}${b.dataset.q}`] = +b.dataset.o; keep(); questions(id); score(); box.querySelector(`[data-q="${b.dataset.q}"][data-o="${b.dataset.o}"]`).focus({ preventScroll: true }); }));
}
function score() {
  const ok = (id, n) => answers[`${id}${n}`] === QUIZ[id][n][2];
  let sum = 0;
  for (const id in QUIZ) { const good = QUIZ[id].filter((_, n) => ok(id, n)).length; sum += good; nav.querySelector(`[href="#${id}"]`).classList.toggle("done", good === QUIZ[id].length); }
  document.getElementById("score").textContent = t("{n} of {m} questions right", { n: sum, m: total });
}
document.getElementById("reset").onclick = () => { answers = {}; keep(); Object.keys(QUIZ).forEach(questions); score(); };

async function show(next, mem) {
  try { await setLang(next); } catch { await setLang("en"); }
  pick.value = lang;
  translatePage();
  [...nav.children].forEach((a) => (a.textContent = t(NAMES[a.hash.slice(1)])));
  for (const id in LABS) { mem[id] ??= {}; LABS[id](mem[id]); }
  Object.keys(QUIZ).forEach(questions); score();
}
function start(saved) {
  const mem = saved?.labs || {};
  show(savedLang(), mem);
  // Everything typed or dragged stays when the language changes.
  pick.onchange = () => { const near = [...document.querySelectorAll("section[id]")].find((s) => s.getBoundingClientRect().bottom > 80), top = near?.getBoundingClientRect().top; show(pick.value, mem).then(() => near && scrollBy({ top: near.getBoundingClientRect().top - top, behavior: "instant" })); };
  window.claude?.hot?.snapshot?.(() => ({ labs: mem }));
}
if (window.claude?.hot?.ready) window.claude.hot.ready(start); else start(window.claude?.hot?.data);

const links = [...nav.children], watch = new IntersectionObserver((entries) => {
  for (const e of entries) if (e.isIntersecting) for (const a of links) { const on = a.hash === "#" + e.target.id; if (on && !a.classList.contains("on")) nav.scrollTo({ left: a.offsetLeft - nav.clientWidth / 2 + a.clientWidth / 2 }); a.classList.toggle("on", on); if (on) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current"); }
}, { rootMargin: "-45% 0px -50% 0px" });
document.querySelectorAll(".lesson").forEach((s) => watch.observe(s));
